// Simulate a tool status changing beside the markdown inside a reply.
const {assets,launch,openPage,longChat,pct}=require('./lib.cjs');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
(async()=>{
  const b=await launch(),a=assets();
  const base=execFileSync('git',['show','8a4cf87:desktop/plugin.js'],{encoding:'utf8',maxBuffer:8<<20});
  try{
    for(const n of process.argv.slice(2).map(Number)){
      const chat=longChat(n);
      for(const [version,bundle] of [['v622',base],['candidate',a.bundle]]){
        const {p,metrics,close,issues,cdp}=await openPage(b,{...a,files:{...a.files,'/plugin.js':bundle}});
        await p.evaluate(async html=>{
          document.documentElement.dataset.shell='portal';qa.openChat('A');bench.mountLong(html);
          const status=document.createElement('span');status.id='activity';status.textContent='Running 0';
          bench.content().lastElementChild.append(status);await bench.load(true);
          status.scrollIntoView();await bench.frames(8);bench.arm();
        },chat.html);
        await cdp.send('Performance.disable');await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
        const before=await metrics();
        const result=await p.evaluate(async()=>{
          const status=document.querySelector('#activity'),times=[],start=bench.lt.length;
          for(let i=1;i<=24;i++)times.push((await bench.step(()=>status.textContent='Running '+i)).total);
          await bench.frames(3);
          return {times,long:bench.lt.slice(start).filter(t=>t>50).length,text:status.textContent};
        });
        const after=await metrics();
        assert.equal(result.text,'Running 24');assert.deepEqual(issues,[]);
        const ms=k=>Math.round(1000*(after[k]-before[k]));
        console.log(JSON.stringify({n,version,task:ms('TaskDuration'),js:ms('ScriptDuration'),p95:pct(result.times,.95),long:result.long}));
        await close();
      }
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
