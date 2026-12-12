'use strict';
// node tests/v621-compare.cjs [pairs=3] [steps=80] [sizes=1000,5000,10000]
// Isolated, synthetic, offline. The render thread's TaskDuration uses CPU ticks,
// not process CPU or wall time. Heap is JS only, measured after forced GC.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {assets,launch,openPage,longChat,streamInPage,pct,median,sha,root}=require('./bench/lib.cjs');
const pairs=Number(process.argv[2]??3),steps=Number(process.argv[3]??80);
const sizes=(process.argv[4]??'1000,5000,10000').split(',').map(Number);
for(const n of [pairs,steps,...sizes])assert.ok(Number.isSafeInteger(n)&&n>0);
assert.equal(steps%4,0);
const round=n=>Math.round(n*100)/100;
const phases=['text','code','json','table'];
const summarize=rows=>Object.fromEntries(Object.keys(rows[0]).map(k=>[k,round(median(rows.map(r=>r[k])))]));
// Pass --v623 to compare with the last candidate. Distant action buttons are
// intentionally lazy. Compare message markup separately from scroll623 hit tests.
const v625=process.argv.includes('--v625');
// One already long assistant response, with markdown paragraphs, code cards and tables.
let prefix='';
if(v625)longChat(400,body=>{prefix+=body;});
if(v625)assert.equal((prefix.match(/data-slot="code-card"/g)||[]).length,100);
const lazy=process.argv.includes('--v623');
const baseline=execFileSync('git',['show',v625?'42f86ca:desktop/plugin.js':lazy?'8a4cf87:desktop/plugin.js':'ae4fe63:desktop/plugin.js'],{cwd:root,encoding:'utf8',maxBuffer:8<<20});
assert.equal(sha(baseline),v625?'4d1e378b55da95dccbdd9638e8158dde3cddd7dcb73255465d173c1a4f182594':lazy?'bdde1caecb88c46f012531e66833ff3092ae720424c7907305eaa3af0a1f5aa7':'702536aecd067bdfb1cbafefd9d17c0be2f4c701346c01c322cc485b47d76170');

// Run after timing, outside the GC samples. Compare all chat markup and the
// computed visible geometry and colors of the new reply and a historic sample.
async function render(lazy){
  const chat=bench.content(),last=chat.lastElementChild;
  last.scrollIntoView({block:'end'});
  await bench.frames(4);
  const nodes=[chat,chat.firstElementChild,chat.children[1],last,...last.querySelectorAll('*')];
  const geometry=nodes.map(el=>{
    const r=el.getBoundingClientRect(),s=getComputedStyle(el);
    return [el.tagName,r.x,r.y,r.width,r.height,s.color,s.backgroundColor,s.font,s.whiteSpace,s.display,s.opacity];
  });
  const hash=async str=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str))),b=>b.toString(16).padStart(2,'0')).join('');
  let markup=chat.innerHTML;
  if(lazy)markup=markup.replace(/<span data-rt-bubble-tools=""[^>]*>.*?<\/span>/gs,'');
  return {dom:await hash(markup),render:await hash(JSON.stringify(geometry))};
}

async function sample(browser,A,chat){
  const pg=await openPage(browser,A),{p,cdp,metrics}=pg;
  const heap=async()=>{
    await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Runtime.getHeapUsage')).usedSize/1048576;
  };
  try{
    await cdp.send('Performance.disable');
    await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
    const count=await p.evaluate(async html=>{
      document.documentElement.dataset.shell='portal';
      qa.openChat('A');bench.mountLong(html);
      await bench.load(true);
      for(let n=0;n<120&&!document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-');n++)await bench.frames(1);
      await bench.frames(4);bench.arm();
      bench.content().lastElementChild.scrollIntoView({block:'center'});
      await bench.frames();
      if(!document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'))throw Error('theme did not load');
      return bench.content().childElementCount;
    },chat.html);
    assert.equal(count,chat.messages);
    if(v625){
      await p.evaluate(async html=>{
        const reply=bench.content().lastElementChild.cloneNode(false);
        reply.dataset.messageId='stream';
        reply.innerHTML='<div data-slot="aui_assistant-message-content"><div class="aui-md prose">'+html+'</div></div>';
        bench.content().append(reply);reply.scrollIntoView({block:'end'});await bench.frames(4);
      },prefix);
      await p.waitForTimeout(600);
    }
    const initial=await heap(),before=await metrics();
    const {res,longtasks}=await p.evaluate(streamInPage,{steps,resume:v625});
    const after=await metrics(),end=await heap();
    assert.equal(res.length,steps);
    assert.equal(await p.locator('#fixture-A [data-message-id="stream"] tbody tr').count(),steps/4+(v625?200:0));
    // Allow both bundles to finish their trailing 250ms sweep outside the timed interval.
    await p.waitForTimeout(300);
    const parity=await p.evaluate(render,lazy);
    await p.evaluate(async()=>{qa.dispose();await bench.frames(3)});
    const disposed=await heap();
    const residue=await p.evaluate(()=>{
      const {attrs,classes,inlineVars,styleIds}=bench.residue();
      return {attrs,classes,inlineVars,styleIds};
    });
    assert.deepEqual(pg.issues,[]);
    assert.deepEqual(residue,{attrs:0,classes:0,inlineVars:0,styleIds:[]});
    const delta=k=>round(1000*(after[k]-before[k]));
    const values={taskMs:delta('TaskDuration'),scriptMs:delta('ScriptDuration'),
      layoutMs:delta('LayoutDuration'),styleMs:delta('RecalcStyleDuration'),stepP95Ms:round(pct(res.map(r=>r.total),.95)),
      longtasks,initialMiB:round(initial),endMiB:round(end),growthMiB:round(end-initial),disposedMiB:round(disposed)};
    for(const [q,name] of phases.entries()){
      const r=res.slice(q*steps/4,(q+1)*steps/4);
      values[name+'P95Ms']=round(pct(r.map(s=>s.total),.95));
      values[name+'CallbackMs']=round(r.reduce((n,s)=>n+s.cb,0));
    }
    assert.ok(Object.values(values).every(Number.isFinite)&&values.taskMs>0);
    return {values,parity};
  }finally{await pg.close()}
}
(async()=>{
  const after=assets(),before={...after,bundle:baseline,files:{...after.files,'/plugin.js':baseline}};
  const browser=await launch();
  try{
    console.log(JSON.stringify({base:sha(baseline),candidate:sha(after.bundle),chrome:browser.version(),pairs,steps,sizes,v625}));
    // Warm the renderer and the host bundle once in each mode, outside the reported pairs.
    const warm=longChat(Math.min(100,sizes[0]));
    for(const a of [before,after])await sample(browser,a,warm);
    for(const messages of sizes){
      const chat=longChat(messages),runs={before:[],after:[]};
      for(let i=0;i<pairs;i++){
        const pair={};
        for(const key of i%2?['after','before']:['before','after']){
          const {values,parity}=await sample(browser,key==='after'?after:before,chat);
          pair[key]=parity;runs[key].push(values);
          console.log(JSON.stringify({messages,pair:i+1,key,...values,...parity}));
        }
        assert.deepEqual(pair.after,pair.before,'chat changed at '+messages+' messages, pair '+(i+1));
      }
      const a=summarize(runs.before),b=summarize(runs.after);
      console.log(JSON.stringify({messages,medians:{before:a,after:b},taskSavingPct:round(100*(1-b.taskMs/a.taskMs)),
        pairedTaskSavingPct:runs.before.map((v,i)=>round(100*(1-runs.after[i].taskMs/v.taskMs))),parity:true}));
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
