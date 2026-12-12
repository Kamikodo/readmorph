'use strict';
// Same page, same chat geometry, alternating builds in a single renderer.
const {assets,launch,openPage,longChat,streamInPage,pct,sha,root}=require('./lib.cjs');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const lineIcons=process.argv.includes('--line-icons');
const base=execFileSync('git',['show',lineIcons?'234442f:desktop/plugin.js':'d739daa:desktop/plugin.js'],{cwd:root,encoding:'utf8',maxBuffer:8<<20});
const mixed=process.argv.includes('--activity');
const A=assets();
A.files['/base.js']=base;
const round=x=>Math.round(x*100)/100;
(async()=>{
  const b=await launch();
  try{
    const {p,cdp,issues,metrics}=await openPage(b,A);
    let prefix='';
    longChat(400,body=>{prefix+=body;});
    await p.evaluate(async({history,prefix,mixed,lineIcons})=>{
      document.documentElement.dataset.shell='portal';
      qa.openChat('A');
      bench.modules={before:(await import('/base.js')).default,after:(await import('/plugin.js')).default};
      if(lineIcons){
        qa.ctx.storage.remove('kayitlar');
        const seed=bench.makeCtx();bench.modules.before.register(seed);
        for(let i=0;i<120&&!localStorage.getItem('readmorph.appearance.v1.uygulanan');i++)await bench.frames(1);
        const key='readmorph.appearance.v1.uygulanan';
        const record=JSON.parse(localStorage.getItem(key)).value;seed.dispose();
        record.draft.unified={...record.draft.unified,sbNavIcons:true};
        localStorage.setItem(key,JSON.stringify({version:1,value:record}));
        const bar=document.createElement('div');
        bar.innerHTML='<svg data-icon-set="pixel" data-pixel-icon="search" viewBox="0 0 24 24" width="16" height="16"><path d="M1 1h2v2z"/></svg>';
        document.body.prepend(bar);
        bench.glyph=bar.firstElementChild.firstElementChild;
      }
      bench.history=history+'<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="stream"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">'+prefix+'</div>'+(mixed?'<span class="aui-wait-label">Running</span>':'')+'</div></div>';
    },{history:longChat(1000).html,prefix,mixed,lineIcons});
    await cdp.send('Performance.disable');
    await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
    let expected;
    console.log(JSON.stringify({mixed,base:sha(base),current:sha(A.bundle),chrome:b.version()}));
    for(let pair=0;pair<=4;pair++)for(const key of pair%2?['after','before']:['before','after']){
      await p.evaluate(async key=>{
        bench.mountLong(bench.history);
        qa.ctx.storage.remove('kayitlar');
        bench.cur=bench.makeCtx();bench.modules[key].register(bench.cur);
        if(bench.glyph)qa.sdk.requestTheme("okuma-temasi-a");
        await bench.frames(5);bench.content().lastElementChild.scrollIntoView({block:'end'});bench.arm();
      },key);
      await p.waitForTimeout(600);
      const theme=await p.evaluate(()=>document.documentElement.dataset.hermesTheme);
      assert.ok(theme.startsWith('okuma-temasi-'));
      if(lineIcons)assert.equal(await p.evaluate(()=>getComputedStyle(bench.glyph).stroke!=='none'),key==='after');
      await cdp.send('HeapProfiler.collectGarbage');
      const start=await metrics();
      const {res,longtasks}=await p.evaluate(streamInPage,{steps:120,resume:true,activity:mixed});
      const end=await metrics();
      await p.waitForTimeout(320);
      const markup=await p.evaluate(()=>bench.content().lastElementChild.outerHTML);
      const hash=sha(markup);
      if(!expected)expected=hash;
      assert.equal(hash,expected);
      const delta=k=>round(1000*(end[k]-start[k]));
      if(pair)console.log(JSON.stringify({pair,key,theme,hash,task:delta('TaskDuration'),script:delta('ScriptDuration'),layout:delta('LayoutDuration'),p95:round(pct(res.map(r=>r.total),.95)),longtasks}));
      const residue=await p.evaluate(async()=>{bench.cur.dispose();await bench.frames(3);return bench.residue()});
      assert.equal(residue.attrs+residue.classes+residue.inlineVars+residue.styleIds.length,0);
      assert.deepEqual(issues,[]);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
