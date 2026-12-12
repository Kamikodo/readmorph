'use strict';
// Offline, synthetic, JSONL. Run after building desktop/plugin.js:
// node tests/bench/scroll623.cjs [--reverse | --current] [--v623] [1000 5000 10000]
const {execFileSync}=require('node:child_process');
const {assets,launch,openPage,longChat,root,sha,pct}=require('./lib.cjs');

async function prepare(html){
  document.documentElement.dataset.shell='portal';
  qa.openChat('A');
  const viewport=bench.content().parentElement;
  viewport.style.cssText='position:fixed;inset:0;z-index:99;height:100vh;overflow:auto;scroll-behavior:auto';
  bench.mountLong(html);
  await bench.frames(2);
  const t=performance.now();
  await bench.load(true);
  await bench.frames(6);
  await new Promise(resolve=>setTimeout(resolve,300));await bench.frames(2);
  if(viewport.scrollHeight<3*viewport.clientHeight)throw Error('No scrolling viewport');
  return performance.now()-t;
}

async function scroll(){
  const content=bench.content(),viewport=content.parentElement;
  const rows=content.querySelectorAll('[data-slot="aui_user-message-root"]');
  const intervals=[],samples=[],jumps=[];
  const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
  // Measure complete frames while scrolling continuously, then check actual buttons at rest.
  // Jump destinations are message indices, independent of any change in message height.
  const sample=row=>{
    const time=row.querySelector('time').getBoundingClientRect();
    const visible=tool=>{
      const button=row.querySelector('[data-rt-bubble-tool="'+tool+'"]');
      if(!button||button.disabled)return false;
      const r=button.getBoundingClientRect();
      return r.width>0&&r.height>0&&button.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
        button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    };
    if(time.top<0||time.bottom>innerHeight)throw Error('Sample row not on screen');
    const copy=visible('copy'),edit=visible('edit');
    samples.push({copy,edit,...(copy&&edit?{}:{top:time.top,hit:document.elementFromPoint(time.x+time.width+20,time.y+5)?.outerHTML.slice(0,120)})});
  };
  const last=rows.length-1;
  const ltStart=bench.lt.length;
  for(const idx of [0,Math.floor(last/2),last]){
    const row=rows[idx];
    const start=performance.now();
    row.scrollIntoView({block:'center',behavior:'instant'});
    await bench.frames(4);
    jumps.push(performance.now()-start);
    await new Promise(resolve=>setTimeout(resolve,130));
    sample(row);
    const direction=idx===last?-1:1;
    const origin=viewport.scrollTop;
    let prev=await frame();
    for(let i=1;i<=20;i++){
      viewport.scrollTop=origin+direction*i*180;
      const now=await frame();
      intervals.push(now-prev);
      prev=now;
    }
    if(Math.abs(viewport.scrollTop-origin)<3000)throw Error('Scroll did not travel');
    // Only inspect the nearby rows after the timed segment.
    await new Promise(resolve=>setTimeout(resolve,130));
    await bench.frames(3);
    let found=false;
    for(let j=idx;j>=0&&j<rows.length;j+=direction){
      const r=rows[j].querySelector('time').getBoundingClientRect();
      if(r.top>=30&&r.bottom<=innerHeight-30){sample(rows[j]);found=true;break}
      if(direction>0?r.top>innerHeight:r.bottom<0)break;
    }
    if(!found)throw Error('No visible timestamp after scroll');
  }
  await bench.frames(2);
  return {intervals,jumps,samples,longTasks:bench.lt.slice(ltStart)};
}

const round=n=>Math.round(n*100)/100;
async function run(browser,A,bundle,version,html,n){
  const {p,cdp,close,issues,metrics}=await openPage(browser,{...A,files:{...A.files,'/plugin.js':bundle}});
  try{
    const mount=await p.evaluate(prepare,html);
    const count=()=>p.evaluate(()=>bench.content().querySelectorAll('[data-rt-bubble-tools]').length);
    const toolsStart=await count();
    await cdp.send('Performance.disable');
    await cdp.send('Performance.enable',{timeDomain:'threadTicks'});
    const before=await metrics();
    const {intervals,jumps,samples,longTasks}=await p.evaluate(scroll);
    const after=await metrics();
    const toolsEnd=await count();
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize}=await cdp.send('Runtime.getHeapUsage');
    const {nodes}=await cdp.send('Memory.getDOMCounters');
    if(issues.length)throw Error(issues.join('\n'));
    const ok=samples.filter(s=>s.copy&&s.edit).length;
    console.log(JSON.stringify({version,n,sha:sha(bundle),chrome:browser.version(),settledMs:round(mount),
      frames:intervals.length,p95Ms:round(pct(intervals,.95)),maxMs:round(Math.max(...intervals)),
      over32ms:intervals.filter(ms=>ms>32).length,jumpFourFramesMs:jumps.map(round),
      layoutMs:round((after.LayoutDuration-before.LayoutDuration)*1000),scriptMs:round((after.ScriptDuration-before.ScriptDuration)*1000),
      busyMs:round((after.TaskDuration-before.TaskDuration)*1000),longTasks:longTasks.length,
      heapMiB:round(usedSize/1048576),nodes,toolsStart,toolsEnd,actionsOK:ok,checks:samples.length,
      ...(ok===samples.length?{}:{samples})}));
    if(ok!==samples.length)process.exitCode=1;
  }finally{await close()}
}

(async()=>{
  const args=process.argv.slice(2);
  const sizes=args.filter(arg=>!['--reverse','--current','--v623'].includes(arg)).map(Number);
  if(!sizes.length)sizes.push(1000,5000,10000);
  if(!sizes.every(n=>[1000,5000,10000].includes(n)))throw Error('Expected 1000, 5000 or 10000');
  const A=assets(),versions=[['current',A.bundle]];
  if(!args.includes('--current'))versions.unshift(['V622',execFileSync('git',['show','8a4cf87:desktop/plugin.js'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024})]);
  if(args.includes('--v623'))versions.splice(versions.length-1,0,['V623',execFileSync('git',['show','baf9a7d:desktop/plugin.js'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024})]);
  if(args.includes('--reverse'))versions.reverse();
  const browser=await launch();
  try{
    for(const n of sizes){
      // An aria-label marks an editable message in Hermes (otherwise the pencil is intentionally hidden).
      const html=longChat(n).html.replaceAll('class="composer-human-message"','class="composer-human-message" aria-label="Edit message"');
      for(const [version,bundle] of versions)await run(browser,A,bundle,version,html,n);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
