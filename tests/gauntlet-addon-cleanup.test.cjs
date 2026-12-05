'use strict';
// Each DOM addon on its own: attach to a realistic chat, let it work, dispose; then nothing of it may remain or run.
// The page is compared with a twin that got the same host changes but never had the addon.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,newReply,settle,html,emptyAttrs,RESIDUE,same,has}=require('./gauntlet-harness.cjs');

const STYLE='--rt-chart-colors:#111111 #222222 #333333 #444444 #555555';
const cases={
  layout:{listens:true,attach:(d,{duzen})=>duzen.attach(d,()=>{}),
    // The copy tool of a plain bubble, then a press on the pasted-text bubble (it polls for the edit box with frames).
    use:async({d,w,p})=>{w.hermesDesktop={readFileText:async()=>({text:'x'})};
      d.querySelector('[data-rt-bubble-tool=copy]').click();await settle();A.equal(p.timers.size,1,'the copied mark waits on a timer');
      d.querySelector('#u-paste button').click();A.ok(p.frames.size>=1,'the edit fill waits on a frame');},
    marks:[/data-rt-bubble-tools/,/--rt-clamp-width/,/--rt-code-width/,/data-cs-code-fits|data-cs-code-fade/,/data-cs-auto-prompt/,/data-cs-broken-image/]},
  'table-code':{listens:true,attach:(d,{tabloKod})=>tabloKod.attach(d),
    use:async({d,p})=>{d.querySelector('[data-rt-tool=copy]').click();await settle();A.equal(p.timers.size,1,'the copied mark waits on a timer');},
    marks:[/data-rt-table-tools/,/--rt-cols/,/data-rt-pin/]},
  'color-extras':{listens:false,attach:(d,{renkEkleri})=>renkEkleri.attach(d),use:async()=>{},
    marks:[/data-rt-json="1"/,/rt-j-key/,/rt-bold-label/,/rt-bold-head/,/--pele-bg%3A%20%23111111/]},
};
// Host-side changes: a streamed reply, an edited one, a deleted one, a card opened, a broken thumbnail, a scale change.
const host=async({d,w,p})=>{
  const thread=d.querySelector('[data-slot=aui_thread-content]');
  thread.insertAdjacentHTML('beforeend',newReply(2));await p.run();
  thread.insertAdjacentHTML('beforeend',newReply(3));thread.querySelector('[data-message-id=n2]').remove();await p.run();
  d.querySelector('#json').textContent='{"streamed":[1,2,3]}';d.querySelector('#label strong').textContent='Done:';
  d.querySelector('#card-js button').setAttribute('aria-expanded','true');d.querySelector('#u-plain .sticky-human-clamp').setAttribute('data-clamped','false');
  d.documentElement.style.setProperty('--chat-text-scale','1.1');
  d.querySelector('#thumb').dispatchEvent(new w.Event('error'));await p.run();
};
async function run(name){
  const c=cases[name],pg=page(undefined,{style:STYLE}),twin=page(undefined,{style:STYLE}),mods=load(pg.w).addons;
  const stop=c.attach(pg.d,mods);await pg.p.run();
  await host(pg);await host(twin);await pg.p.run();
  await c.use(pg);
  // Last, with no frame run after it: a new reply whose sweep is still queued when the addon is disposed.
  for(const x of [pg,twin])x.d.querySelector('[data-slot=aui_thread-content]').insertAdjacentHTML('beforeend',newReply(5));
  await settle();
  return {...pg,twin,stop,c,mods};
}

for(const name of Object.keys(cases)){
  test(`${name}: attach, work, dispose leaves no observer, listener, timer, frame, marker or variable`,async()=>{
    const {d,p,twin,stop,c}=await run(name);
    // Non-vacuous: the addon really was at work.
    const live=html(d);for(const m of c.marks)has(live,m);
    const during=p.counts();A.ok(during.observers>0&&during.frames>0,JSON.stringify(during));A.equal(p.listenerTypes().length>0,c.listens,'document or window listeners: '+p.listenerTypes());
    stop();await settle();
    A.deepEqual(p.counts(),p.zero);A.deepEqual(p.listenerTypes(),[]);
    has(html(d).replace(/--rt-chart-colors:[^;"]*;?/,''),RESIDUE,false); // the chart palette is the host's, not ours
    same(emptyAttrs(html(d)),emptyAttrs(html(twin.d)));
  });
  // Finding: a removed property or class leaves an empty attribute behind. Harmless to the eye, but the page is not the one it was.
  test(`${name}: dispose gives the DOM back exactly, with no empty style="" or class=""`,{todo:'finding: the addon leaves an empty style/class attribute on the elements it touched'},async()=>{
    const {d,twin,stop}=await run(name);stop();await settle();
    same(html(d),html(twin.d));
  });
  test(`${name}: after dispose a new message, resize, click and selectionchange run and change nothing`,async()=>{
    const {d,w,p,twin,stop}=await run(name);
    stop();await settle();const mark=p.fired.length,copied=p.clipboard.length;
    // Same fresh content on both pages. The addon-less twin shows what the DOM does without any plugin.
    const poke=async({d,w,p},extra)=>{
      d.body.insertAdjacentHTML('beforeend',`<div id="after"><section data-chat-surface><div data-slot="aui_thread-content">${newReply(4)}
        <span data-rt-table-tools><button data-rt-tool="copy">c</button></span>
        <div data-context-menu-skip><div class="composer-human-message">m</div><div data-rt-bubble-tools><button data-rt-bubble-tool="copy">c</button></div></div>
        <span class="group/image"><button><img id="late" src="x.png"></button></span></div></section></div>`);
      await p.run();
      d.querySelector('#after .aui-md-table').prepend(...d.querySelectorAll('#after [data-rt-table-tools]'));
      w.dispatchEvent(new w.Event('resize'));p.resize();d.dispatchEvent(new w.Event('selectionchange'));
      const clicks=[...d.querySelectorAll('#after [data-rt-tool], #after [data-rt-bubble-tool], #after .composer-human-message, #after pre')].map(el=>{
        const e=new w.MouseEvent('click',{bubbles:true,cancelable:true});el.dispatchEvent(e);return e.defaultPrevented;});
      d.querySelector('#late').dispatchEvent(new w.Event('error'));
      d.querySelector('#after [aria-expanded]').setAttribute('aria-expanded','true');
      d.querySelector('#after code').textContent='{"late":true}';d.documentElement.style.setProperty('--chat-text-scale','1.3');
      d.documentElement.setAttribute('data-hermes-theme','Other');
      await p.run();return clicks;
    };
    const mine=await poke({d,w,p}),theirs=await poke(twin);
    A.deepEqual(p.fired.slice(mark),[],'no observer, timer or frame callback ran after dispose');
    A.deepEqual(p.counts(),p.zero);A.equal(p.clipboard.length,copied,'nothing was copied');
    A.deepEqual(mine,theirs,'no click was taken over (preventDefault)');
    same(d.querySelector('#after').outerHTML,twin.d.querySelector('#after').outerHTML,'new message');
  });
  test(`${name}: calling the stop function twice does not throw and changes nothing`,async()=>{
    const {d,p,stop}=await run(name);
    stop();await settle();const once=html(d),counts=p.counts();
    A.doesNotThrow(stop);await settle();
    same(html(d),once);A.deepEqual(p.counts(),counts);
  });
}
