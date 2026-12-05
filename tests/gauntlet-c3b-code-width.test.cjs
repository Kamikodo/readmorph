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
