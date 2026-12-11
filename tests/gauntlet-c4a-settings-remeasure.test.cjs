'use strict';
// The real Save path, with the chat left in place under the settings page (Hermes' settings window lies over a mounted chat): Wrap code on and off,
// then Code size on a Readmorph theme (a look switch whose html style stays the same) and on a Hermes theme (only the plugin's type sheet changes).
// After each Save the shared code width and each card's fits/fade marks must be what a fresh measurement gives; gauntlet-kabul-3 left them stale.
// Skipped when the Chrome/Playwright runtime of tests/bench is missing.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
let lib,skip=false;
try{lib=require('./bench/lib.cjs');}catch(e){skip='needs the bench runtime: '+String(e.message).split('\n')[0];}

test('a Save of wrap or code size measures the code cards again',{skip,timeout:180000},async()=>{
  let baseBundle;try{baseBundle=execFileSync('git',['show','gauntlet-kabul-3:desktop/plugin.js'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{}
  const A0=lib.assets(),now=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8'}),browser=await lib.launch();
  const run=async bundle=>{
    const pg=await lib.openPage(browser,{...A0,files:{...A0.files,'/plugin.js':bundle}}),p=pg.p,out=[];
    // Per reply: the width set and a fresh one (width taken off), each card's marks and the marks its scroller calls for now.
    const state=()=>p.evaluate(()=>['v','w'].map(id=>{const md=document.querySelector(`[data-message-id="${id}"] .aui-md`),cards=[...md.querySelectorAll('[data-slot="code-card"]')],set=md.style.getPropertyValue('--rt-code-width');
      const marks=cards.map(c=>(c.querySelector('button[aria-expanded="false"]').hasAttribute('data-cs-code-fits')?'fits':'-')+(c.querySelector('[class*="overflow-y-auto"]').hasAttribute('data-cs-code-fade')?'/fade':'/-')).join(' ');
      const fresh=cards.map(c=>{const s=c.querySelector('[class*="overflow-y-auto"]');return s.scrollHeight<=s.clientHeight+1?'fits/-':'-/fade';}).join(' ');
      md.style.removeProperty('--rt-code-width');const want=Math.ceil(Math.max(...cards.map(c=>c.getBoundingClientRect().width)))+'px';md.style.setProperty('--rt-code-width',set);
      return {set,want,marks,fresh};}));
    try{
      await p.evaluate(()=>bench.load(true));
      await p.waitForFunction(()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'));
      await p.evaluate(async()=>{qa.openChat('A',1);
        const card=t=>`<div data-slot="code-card"><div data-slot="code-card-header"><span>js</span></div><div data-slot="code-card-body"><div class="max-h-[7.5rem] overflow-y-auto"><pre><code>${t}</code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>`;
        // v: eight long lines, which fit closed until they wrap; w: short lines, narrower than the column, so the code size moves the shared width.
        const long=Array.from({length:8},(_,i)=>`const line_${i} = compute(${'abcdefgh_'.repeat(14)});`).join('\n'),mid=Array.from({length:6},(_,i)=>`const line_${i} = compute(${i}, 'medium');`).join('\n');
        for(const [id,text] of [['v',long],['w',mid]]){const t=document.createElement('template');
          t.innerHTML=`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="${id}"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">${card(text)}${card('short')}</div></div></div>`;bench.content().append(t.content);}
        await bench.frames(3);});
      out.push(['before',await state()]);
      await p.evaluate(()=>{qa.settingsPage();document.querySelector('#fixture-A').parentElement.hidden=false;});
      await p.locator('.rt-panel:not([inert])').waitFor();
      const save=async name=>{await p.getByRole('button',{name:'Save',exact:true}).click();await p.evaluate(()=>bench.frames(3));out.push([name,await state()]);};
      await p.getByRole('tab',{name:'Layout'}).click();
      await p.locator('#layout-code-tables > summary, #layout-code > summary').click();const wrap=p.getByRole('switch',{name:'Wrap code'});
      await wrap.click();await save('wrap on');await wrap.click();await save('wrap off');
      for(const [theme,size] of [['Calm',120],['Hermes original',120],['Hermes original',80]]){
        await p.getByRole('tab',{name:'Themes'}).click();await p.getByRole('button',{name:theme,exact:true}).click();
        await p.getByRole('tab',{name:'Typography'}).click();
        const field=p.locator('.rt-panel input[aria-label="Code size value"]');
        if(!await field.isVisible())await p.locator('.rt-panel summary',{hasText:/^Code$/}).click();
        await field.fill(String(size));await field.press('Enter');await save(`${theme}, code size ${size}`);
      }
      if(pg.issues.length)throw Error('page issues: '+pg.issues.slice(0,3).join(' | '));
      return out;
    }finally{await pg.close();}
  };
  try{
    const out=await run(now);
    for(const [name,replies] of out)replies.forEach((r,i)=>{A.equal(r.set,r.want,`${name}, reply ${i}: width is not a fresh measurement`);A.equal(r.marks,r.fresh,`${name}, reply ${i}: fits/fade marks are stale`);});
    // Non-vacuous: wrap changed a card's marks, the code size moved the width.
    A.ok(out.some(([,r])=>r[0].fresh!==out[0][1][0].fresh),'wrap never changed what fits');
    A.ok(new Set(out.map(([,r])=>r[1].want)).size>=3,'the code size never moved the width');
    if(baseBundle){const base=await run(baseBundle);A.ok(base.some(([,r])=>r.some(x=>x.set!==x.want||x.marks!==x.fresh)),'the base was never stale; the steps test nothing');}
  }finally{await browser.close();}
});
