'use strict';
// The shared code-card width of a reply (--rt-code-width) while its cards stream: after every frame it must equal a fresh measurement
// (width taken off, widest card read), and an append that leaves the widest card as wide as before must not touch the reply's style.
// Skipped when the Chrome/Playwright runtime of tests/bench is missing.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
let lib,skip=false;
try{lib=require('./bench/lib.cjs');}catch(e){skip='needs the bench runtime: '+String(e.message).split('\n')[0];}

test('shared code width follows growing, shrinking, added and removed cards frame by frame',{skip,timeout:120000},async()=>{
  const A0=lib.assets(),now=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8'}),browser=await lib.launch();
  const pg=await lib.openPage(browser,{...A0,files:{...A0.files,'/plugin.js':now}});
  try{
    await pg.p.evaluate(()=>bench.load(true));
    await pg.p.waitForFunction(()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'));
    await pg.p.evaluate(()=>qa.openChat('A',1));
    const out=await pg.p.evaluate(async()=>{
      const card=t=>`<div data-slot="code-card"><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code>${t}</code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>`;
      const msg=document.createElement('div');
      msg.innerHTML=`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="w"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">${card('const a_rather_long_first_line = 1;')}${card('b')}</div></div></div>`;
      bench.content().append(msg.firstChild);await bench.frames(3);
      const md=document.querySelector('[data-message-id="w"] .aui-md'),code=i=>md.querySelectorAll('[data-slot="code-card"] code')[i];
      let writes=0;const mo=new MutationObserver(r=>{writes+=r.length});mo.observe(md,{attributes:true,attributeFilter:['style']});
      const fresh=()=>{const cards=[...md.querySelectorAll('[data-slot="code-card"]')],set=md.style.getPropertyValue('--rt-code-width');if(cards.length<2)return {set,want:''};
        md.style.removeProperty('--rt-code-width');const want=Math.ceil(Math.max(...cards.map(c=>c.getBoundingClientRect().width)))+'px';md.style.setProperty('--rt-code-width',set);mo.takeRecords();return {set,want};};
      const steps=[
        ['narrow card grows, still narrower',()=>code(1).append('cd'),true],
        ['widest card: text appended on a new short line',()=>code(0).append('\nx'),true],
        ['narrow card becomes the widest',()=>code(1).append('_and_now_this_line_is_much_wider_than_the_first_one')],
        ['new widest grows again',()=>code(1).append('_more')],
        ['widest card replaced by a short text (shrinks)',()=>{code(1).textContent='e'}],
        ['first card replaced by a shorter one',()=>{code(0).textContent='short'}],
        ['a third, wider card is added',()=>md.insertAdjacentHTML('beforeend',card('q'.repeat(70)))],
        ['the widest card is removed',()=>md.lastElementChild.remove()],
        ['one card left',()=>md.lastElementChild.remove()],
        ['a second card again',()=>md.insertAdjacentHTML('beforeend',card('second card text'))],
      ],res=[];
      for(const [name,fn,quiet] of steps){writes=0;await bench.step(fn);await bench.frames(1);const w=writes;res.push({name,quiet:!!quiet,writes:w,...fresh()});}
      return res;
    });
    for(const s of out){A.equal(s.set,s.want,s.name);if(s.quiet)A.equal(s.writes,0,s.name+': style written although the width stayed');}
    A.ok(out.some(s=>s.set&&s.set!==out[0].set),'the width never changed; the steps test nothing');
    if(pg.issues.length)throw Error('page issues: '+pg.issues.slice(0,3).join(' | '));
  }finally{await pg.close();await browser.close();}
});

// After a stream: wrap on/off, code size, padding, a look change, a narrower and a wider window and a header that grows and shrinks, each followed
// by another streamed line. Every frame must be what a fresh measurement gives. The setting rules go into the plugin's own layout sheet, rewritten
// whole as a Save rewrites it. gauntlet-kabul-2 started no sweep for such a sheet change, so the frame right after one (marked `sheet`) was stale
// there (fixed in cycle 4); every other frame must still equal the base.
test('shared code width after settings, look, window and header changes matches a fresh measurement and the base',{skip,timeout:180000},async()=>{
  let baseBundle;try{baseBundle=execFileSync('git',['show','gauntlet-kabul-2:desktop/plugin.js'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{return;}
  const A0=lib.assets(),now=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8'}),browser=await lib.launch();
  const run=async bundle=>{
    const pg=await lib.openPage(browser,{...A0,files:{...A0.files,'/plugin.js':bundle}}),res=[];
    try{
      await pg.p.evaluate(()=>bench.load(true));
      await pg.p.waitForFunction(()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'));
      await pg.p.evaluate(()=>qa.openChat('A',1));
      const check=async(name,sheet=false)=>{await pg.p.evaluate(()=>bench.frames(3));res.push({name,sheet,...await pg.p.evaluate(()=>{
        const md=document.querySelector('[data-message-id="w"] .aui-md'),cards=[...md.querySelectorAll('[data-slot="code-card"]')],set=md.style.getPropertyValue('--rt-code-width');
        md.style.removeProperty('--rt-code-width');const want=Math.ceil(Math.max(...cards.map(c=>c.getBoundingClientRect().width)))+'px';md.style.setProperty('--rt-code-width',set);return {set,want};})});};
      await pg.p.evaluate(async()=>{
        const card=h=>`<div data-slot="code-card"><div data-slot="code-card-header"><span>${h}</span></div><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code></code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>`;
        const msg=document.createElement('div');
        msg.innerHTML=`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="w"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">${card('js')}${card('json')}</div></div></div>`;
        bench.content().append(msg.firstChild);await bench.frames(2);const codes=[...document.querySelectorAll('[data-message-id="w"] code')];
        for(let i=0;i<30;i++)await bench.step(()=>codes[i%2].append(`const value_${i} = compute(${'x'.repeat(i)});\n`));});
      await check('stream end');
      const step=async(i,t)=>{await pg.p.evaluate(([i,t])=>bench.step(()=>document.querySelectorAll('[data-message-id="w"] code')[i].append(t)),[i,t]);await check(`+ streamed into card ${i} (${t})`);};
      const sheet=(id,css)=>pg.p.evaluate(([id,css])=>{const own=document.getElementById('okuma-temasi-duzen');window.layoutBase??=own.textContent;
        window.extra={...window.extra,[id]:css};own.textContent=window.layoutBase+Object.values(window.extra).join('\n');},[id,css]);
      const head=t=>pg.p.evaluate(t=>{document.querySelector('[data-message-id="w"] [data-slot="code-card-header"] span').textContent=t;},t);
      const wrap="[data-chat-surface] [data-slot='code-card'] :is(pre, pre code){white-space:pre-wrap!important;overflow-wrap:anywhere!important}";
      await sheet('t-wrap',wrap);await check('a wrap on',true);await step(0,'a');
      await sheet('t-wrap','');await check('a wrap off',true);await step(1,'b');
      await sheet('t-size',"[data-chat-surface] [data-slot='code-card'] pre{font-size:18px!important}");await check('b code size up',true);await step(0,'c');
      await sheet('t-size',"[data-chat-surface] [data-slot='code-card'] pre{font-size:9px!important}");await check('b code size down',true);await step(1,'d');await step(0,'e');
      await sheet('t-size','');await check('b code size back',true);await step(0,'f');
      // border-box as Hermes' Tailwind preflight gives every element (the bench host has no Tailwind): a content-box card adds its padding on top of the kept min-width.
      await sheet('t-pad',"[data-chat-surface] [data-slot='code-card']{padding-inline:3rem!important;box-sizing:border-box}");await check('padding up',true);await step(0,'g');
      await sheet('t-pad','');await check('padding back',true);await step(0,'h');
      await pg.p.evaluate(()=>qa.sdk.requestTheme('okuma-temasi-grafit'));await pg.p.waitForTimeout(300);await check('c look change');await step(1,'i');
      await pg.p.setViewportSize({width:560,height:800});await pg.p.waitForTimeout(200);await check('d narrow window');
      await sheet('t-wrap',wrap);await check('a wrap on, narrow',true);await step(0,'j');await sheet('t-wrap','');await check('a wrap off, narrow',true);await step(0,'k');
      await pg.p.setViewportSize({width:1440,height:900});await pg.p.waitForTimeout(200);await check('d wide window');await step(1,'l');
      await head('javascript '+'with a long language label wider than the code '.repeat(3));await check('e header long');await step(0,'m');
      await head('js');await check('e header short');await step(0,'n');
      if(pg.issues.length)throw Error('page issues: '+pg.issues.slice(0,3).join(' | '));
      return res;
    }finally{await pg.close();}
  };
  try{
    const base=await run(baseBundle),out=await run(now);
    A.equal(out.length,base.length);
    out.forEach((s,i)=>{A.equal(s.set,s.want,s.name+': not a fresh measurement');if(!s.sheet)A.equal(s.set,base[i].set,s.name+': differs from gauntlet-kabul-2');});
    // Non-vacuous: the changes moved the width, and the base itself was stale right after a sheet change.
    A.ok(new Set(out.map(s=>s.want)).size>=4,'the width barely moved; the scenarios test nothing');
    A.ok(base.some(s=>s.sheet&&s.set!==s.want),'the base was never stale after a sheet change; the sheet frames test nothing');
  }finally{await browser.close();}
});
