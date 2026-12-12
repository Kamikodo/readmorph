'use strict';
// node tests/v620-stream.cjs [pairs=3] [steps=160]
// Offline fixture, one isolated page per sample. "off" never imports Readmorph.
// CDP threadTicks measures renderer main-thread work, not whole-process CPU or RSS.
const assert=require('node:assert/strict');
const {assets,launch,openPage,longChat,streamInPage,pct,median,sha}=require('./bench/lib.cjs');
const pairs=Number(process.argv[2]??3),steps=Number(process.argv[3]??160);
assert.ok(Number.isInteger(pairs)&&pairs>0&&Number.isInteger(steps)&&steps>0&&steps%4===0);
const round=n=>Math.round(n*100)/100;
async function sample(browser,A,chat,on){
  const pg=await openPage(browser,A),{p,cdp,metrics}=pg;
  const heap=async()=>{
    await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Runtime.getHeapUsage')).usedSize/1048576;
  };
  try{
    await cdp.send('Performance.disable');
    await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
    await p.evaluate(async({html,on})=>{
      document.documentElement.dataset.shell='portal';
      qa.openChat('A');bench.mountLong(html);
      if(on){
        await bench.load(true);
        for(let n=0;n<120&&!document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-');n++)await bench.frames(1);
      }
      await bench.frames(4);bench.arm();
      bench.content().lastElementChild.scrollIntoView({block:'center'});
      await bench.frames();
    },{html:chat.html,on});
    const theme=await p.evaluate(()=>document.documentElement.dataset.hermesTheme);
    assert.equal(theme.startsWith('okuma-temasi-'),on);
    const initial=await heap(),before=await metrics();
    const {res,longtasks}=await p.evaluate(streamInPage,{steps});
    const after=await metrics(),end=await heap();
    assert.equal(res.length,steps);
    assert.equal(await p.locator('#fixture-A [data-message-id="stream"] tbody tr').count(),steps/4);
    await p.evaluate(async()=>{qa.dispose();await bench.frames(3)});
    // Sample before the residue scanner wraps all chat nodes in JS objects.
    const disposed=await heap();
    const residue=await p.evaluate(()=>{
      const {attrs,classes,inlineVars,styleIds}=bench.residue();
      return {attrs,classes,inlineVars,styleIds};
    });
    assert.deepEqual(pg.issues,[]);
    assert.deepEqual(residue,{attrs:0,classes:0,inlineVars:0,styleIds:[]});
    const delta=k=>round(1000*(after[k]-before[k]));
    return {taskMs:delta('TaskDuration'),scriptMs:delta('ScriptDuration'),
      layoutMs:delta('LayoutDuration'),styleMs:delta('RecalcStyleDuration'),stepP95Ms:round(pct(res.map(r=>r.total),.95)),
      longtasks,initialMiB:round(initial),endMiB:round(end),growthMiB:round(end-initial),disposedMiB:round(disposed)};
  }finally{await pg.close()}
}
(async()=>{
  const A=assets(),chat=longChat(),browser=await launch(),runs={off:[],on:[]};
  try{
    console.log(JSON.stringify({sha256:sha(A.bundle),chrome:browser.version(),pairs,steps,messages:chat.messages,code:chat.code,tables:chat.tables}));
    for(let i=0;i<pairs;i++)for(const mode of i%2?['on','off']:['off','on']){
      const values=await sample(browser,A,chat,mode==='on');
      runs[mode].push(values);console.log(JSON.stringify({pair:i+1,mode,...values}));
    }
    const summary=mode=>Object.fromEntries(Object.keys(runs[mode][0]).map(k=>[k,round(median(runs[mode].map(r=>r[k])))]));
    console.log(JSON.stringify({medians:{off:summary('off'),on:summary('on')}}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
