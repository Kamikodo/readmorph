'use strict';
// The Layout scanner does no work for an option that is off, and a streaming reply is swept at most once per gap.
// layout.js: Small images (auto-prompt marks), Rounded and roomy (code fade), Message bubble (bubble tools, clamp width).
// table-code.js: Copy tables (the copy button), Scroll wide tables (the pin and the hand-sized column widths).
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,settle,html}=require('./gauntlet-harness.cjs');

const STYLE='--rt-chart-colors:#111111 #222222 #333333 #444444 #555555';
const marks={smallImages:/data-cs-auto-prompt/,roundedRoomy:/data-cs-code-fits|data-cs-code-fade/,messageBubble:/data-rt-bubble-tools/,clamp:/--rt-clamp-width/,
  codeWidth:/--rt-code-width/,tableCopy:/data-rt-table-tools/,wideTables:/--rt-cols/,pin:/data-rt-pin/};
// Count the reads that make a browser lay the page out, as the harness fakes them.
function counting(w){
  const n={reads:0},proto=w.HTMLElement.prototype;
  for(const k of ['clientWidth','offsetWidth','scrollHeight','clientHeight']){const get=Object.getOwnPropertyDescriptor(proto,k).get;Object.defineProperty(proto,k,{configurable:true,get(){n.reads++;return get.call(this);}});}
  const rect=w.Element.prototype.getBoundingClientRect;w.Element.prototype.getBoundingClientRect=function(){n.reads++;return rect.call(this);};
  const rects=w.Range.prototype.getClientRects;w.Range.prototype.getClientRects=function(){n.reads++;return rects.call(this);};
  const cs=w.getComputedStyle;w.getComputedStyle=function(...a){n.reads++;return cs.apply(this,a);};
  return n;
}

test('layout: every part runs without options; each part is skipped while its option is off',async()=>{
  const all=page(undefined,{style:STYLE}),stopAll=load(all.w).addons.duzen.attach(all.d,()=>{});await all.p.run();
  for(const k of ['smallImages','roundedRoomy','messageBubble','clamp','codeWidth'])A.match(html(all.d),marks[k],k);
  stopAll();
  for(const off of ['smallImages','roundedRoomy','messageBubble']){
    const pg=page(undefined,{style:STYLE}),flags={smallImages:true,roundedRoomy:true,messageBubble:true,[off]:false};
    const stop=load(pg.w).addons.duzen.attach(pg.d,()=>{},()=>flags);await pg.p.run();const out=html(pg.d);
    A.doesNotMatch(out,marks[off],off+' off');if(off==='messageBubble')A.doesNotMatch(out,marks.clamp,'clamp follows Message bubble');
    for(const k of ['smallImages','roundedRoomy','messageBubble'])if(k!==off)A.match(out,marks[k],k+' still on with '+off+' off');
    // The shared code width is not an option of its own: Typography's line width uses it too.
    A.match(out,marks.codeWidth);
    stop();
  }
});

test('layout: with the three options off a reply with one code card costs no measuring read; the options are read live',async()=>{
  const pg=page(undefined,{style:STYLE}),flags={smallImages:false,roundedRoomy:false,messageBubble:false},n=counting(pg.w);
  // One code card only: the shared width needs two.
  pg.d.querySelector('#card-py').remove();
  const stop=load(pg.w).addons.duzen.attach(pg.d,()=>{},()=>flags);await pg.p.run();
  A.equal(n.reads,0,'attach and the first sweep');
  pg.d.querySelector('#json').append(' more');pg.d.querySelector('#label').append(' text');await pg.p.run();A.equal(n.reads,0,'a streamed change');
  // (A broken thumbnail is still hidden: that is one check when the image fails to load, not a scan.)
  A.doesNotMatch(html(pg.d),/data-cs-auto|data-cs-code|data-rt-bubble-tools|--rt-clamp/);
  // Turned on, the next full sweep does the work (apply.js restarts the helpers on a Layout save; here the flags are just read again).
  flags.messageBubble=true;pg.w.dispatchEvent(new pg.w.Event('resize'));await pg.p.run();A.match(html(pg.d),marks.messageBubble);A.ok(n.reads>0);
  stop();
});

test('tables: nothing without both options; the button with Copy tables; the pin and column widths with Scroll wide tables',async()=>{
  const make=async flags=>{const pg=page(undefined,{style:STYLE}),n=counting(pg.w),stop=load(pg.w).addons.tabloKod.attach(pg.d,flags&&(()=>flags));await pg.p.run();return {pg,n,stop,out:html(pg.d)};};
  const all=await make(null);for(const k of ['tableCopy','wideTables','pin'])A.match(all.out,marks[k],k);all.stop();
  const none=await make({tableCopy:false,wideTables:false});
  for(const k of ['tableCopy','wideTables','pin'])A.doesNotMatch(none.out,marks[k],k);A.equal(none.n.reads,0);
  // A table that streams in while both are off: still nothing, and no sweep is even queued.
  none.pg.d.querySelector('#wrap tbody').insertAdjacentHTML('beforeend','<tr><td>b</td><td>2</td></tr>');await settle();
  A.equal(none.pg.p.frames.size+none.pg.p.timers.size,0);A.equal(none.n.reads,0);none.stop();
  const copy=await make({tableCopy:true,wideTables:false});A.match(copy.out,marks.tableCopy);A.doesNotMatch(copy.out,marks.wideTables);A.doesNotMatch(copy.out,marks.pin);A.equal(copy.n.reads,0,'the button needs no measuring');copy.stop();
  const wide=await make({tableCopy:false,wideTables:true});A.match(wide.out,marks.wideTables);A.match(wide.out,marks.pin);A.doesNotMatch(wide.out,marks.tableCopy);wide.stop();
});

test('streaming: sweeps of a streaming reply wait for the gap, one follows the last token, and anything else runs on the next frame',async()=>{
  const pg=page(undefined,{style:STYLE}),{p,d,w}=pg;let clock=1000;w.performance.now=()=>clock;
  const stop=load(w).addons.duzen.attach(d,()=>{});await p.run();
  const md=d.querySelector('#reply'),token=()=>{md.querySelector('#card-py code').append('x');},queued=()=>({frames:p.frames.size,timers:p.timers.size,ms:[...p.timers.values()].map(t=>t.ms)});
  // Plain paragraphs no longer trigger a code-width pass. Exercise the same
  // scheduling contract with a token that really changes a card.
  md.querySelector('#label').append(d.createElement('span'));await settle();
  A.deepEqual(queued(),{frames:0,timers:0,ms:[]});
  // After a pause the first token is swept on the next frame.
  clock+=1000;token();await settle();A.deepEqual(queued(),{frames:1,timers:0,ms:[]});await p.run();
  // Tokens right after that sweep wait for what is left of the gap: one timer, however many tokens.
  clock+=40;token();await settle();token();await settle();token();await settle();
  A.deepEqual(queued(),{frames:0,timers:1,ms:[210]});
  // Something that is not a stream (here a new reply) does not wait: the timer goes, a frame is queued, and it sweeps the waiting row too.
  d.querySelector('[data-slot=aui_thread-content]').insertAdjacentHTML('beforeend','<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="z"><div data-slot="aui_assistant-message-content"><div class="aui-md prose"><p>new</p></div></div></div>');
  await settle();A.deepEqual(queued(),{frames:1,timers:0,ms:[]});await p.run();
  // The last token of a stream is always swept: the timer fires, then the frame.
  clock+=10;token();await settle();A.equal(queued().timers,1);await p.run();A.deepEqual(queued(),{frames:0,timers:0,ms:[]});
  // Disposing with a sweep still waiting leaves no timer and no frame.
  clock+=10;token();await settle();A.equal(queued().timers,1);stop();await settle();A.deepEqual(p.counts(),p.zero);
});
