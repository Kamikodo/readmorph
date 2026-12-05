'use strict';
// Bench scenarios. Each run() opens a fresh page, measures one repetition and returns {metrics:{name:number}, extra?}.
// off = the fixture host alone (plugin never imported); on = plugin registered with its first-run look applied.
const {openPage,streamInPage,stats,median,pct,slope}=require('./lib.cjs');
const sum=a=>a.reduce((x,y)=>x+y,0),ms=s=>s*1000;

// importOnly: the module is loaded but register is left to the scenario (on/off cycle).
async function ready(env,mode,{chat='short',probe=false,importOnly=false}={}){
  const pg=await openPage(env.browser,env.A,{probe}),register=mode==='on'&&!importOnly;
  try{
    if(mode==='on')await pg.p.evaluate(r=>bench.load(r),register);
    if(register)await themed(pg);
    await pg.p.evaluate(()=>qa.openChat('A',1));
    if(chat==='long')await pg.p.evaluate(h=>bench.mountLong(h),env.chat.html);
    await pg.p.evaluate(()=>bench.frames(3));await pg.p.waitForTimeout(150);
    await pg.p.evaluate(()=>bench.arm());
    return pg;
  }catch(e){await pg.close();throw e}
}
// Polled in the page: Playwright's waitForFunction installs its own window listeners and an observer, which the probe would count.
const themed=pg=>pg.p.evaluate(()=>new Promise((res,rej)=>{const stop=performance.now()+5000,tick=()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-')?res():performance.now()>stop?rej(Error('no Readmorph look applied')):setTimeout(tick,20);tick()}));
async function using(pg,fn){try{const r=await fn(pg);if(pg.issues.length)throw Error('page issues: '+pg.issues.slice(0,3).join(' | '));return r}finally{await pg.close()}}
const busy=async(pg,fn)=>{const m0=await pg.metrics(),r=await fn(),m1=await pg.metrics();return {r,task:ms(m1.TaskDuration-m0.TaskDuration),script:ms(m1.ScriptDuration-m0.ScriptDuration)}};
const steps=(res,key)=>{const a=res.map(x=>x[key]);return {median:median(a),p95:pct(a,.95),sum:sum(a)}};

const scenarios=[
  {name:'panel',title:'1. Panel açılışı (qa.settingsPage → etkin .rt-panel görünür + 2 rAF)',modes:['on'],
    async run(env){return using(await openPage(env.browser,env.A),async pg=>{
      await pg.p.evaluate(()=>bench.load(true));await themed(pg);
      const open=()=>pg.p.evaluate(async()=>{const t0=performance.now();qa.settingsPage();const t1=performance.now();
        await new Promise((res,rej)=>{const stop=performance.now()+10000,tick=()=>{const el=document.querySelector('.rt-panel:not([inert])');if(el&&el.getBoundingClientRect().width>0)res();else if(performance.now()>stop)rej(Error('panel not visible'));else requestAnimationFrame(tick)};tick()});
        await bench.frames(2);return {ms:performance.now()-t0,sync:t1-t0}});
      const first=await open();await pg.p.evaluate(()=>{qa.openChat('A');return bench.frames(2)});
      if(await pg.p.evaluate(()=>!!document.querySelector('.rt-panel:not([inert])')))throw Error('panel still mounted after openChat');
      const again=await open();
      return {metrics:{first_ms:first.ms,reopen_ms:again.ms,first_sync_ms:first.sync,reopen_sync_ms:again.sync}};})}},

  {name:'mount',title:'2. Uzun sohbet mount (1000 mesaj; ekleme → eklenti süpürmesinden sonraki kare çizilene kadar)',modes:['off','on'],
    async run(env,mode){return using(await ready(env,mode),async pg=>{
      const {r,task,script}=await busy(pg,()=>pg.p.evaluate(async h=>{const t=document.createElement('template');t.innerHTML=h;const lt0=bench.lt.length;
        const r=await bench.step(()=>bench.content().replaceChildren(t.content));await bench.frames(2);const lt=bench.lt.slice(lt0);return {...r,longtasks:lt.filter(d=>d>50).length,longtask_ms:lt.reduce((a,b)=>a+b,0)}},env.chat.html));
      return {metrics:{total_ms:r.total,cb_ms:r.cb,sync_ms:r.sync,busy_ms:task,script_ms:script,longtasks:r.longtasks,longtask_ms:r.longtask_ms}};})}},

  ...['short','long'].map(chat=>({name:'stream-'+chat,title:`3. Akış, 400 adım (${chat==='short'?'kısa sohbet':'1000 mesajlık sohbetin sonunda'}; busy=true)`,modes:['off','on'],
    async run(env,mode){return using(await ready(env,mode,{chat}),async pg=>{
      const {r,task,script}=await busy(pg,()=>pg.p.evaluate(streamInPage,{steps:400}));
      const t=steps(r.res,'total'),c=steps(r.res,'cb');
      return {metrics:{step_total_median:t.median,step_total_p95:t.p95,work_sum_ms:t.sum,cb_median:c.median,cb_p95:c.p95,cb_sum_ms:c.sum,longtasks:r.longtasks,busy_ms:task,script_ms:script}};})}})),

  {name:'selection',title:'4. Seçim sürükleme (uzun sohbet, 200 selectionchange)',modes:['off','on'],
    async run(env,mode){return using(await ready(env,mode,{chat:'long'}),async pg=>{
      const out=await pg.p.evaluate(async n=>{const b=bench,nodes=[];
        for(const t of [...document.querySelectorAll('#fixture-A [data-message-id] .prose')].slice(-6)){const w=document.createTreeWalker(t,4);while(w.nextNode())if(w.currentNode.length>4)nodes.push(w.currentNode)}
        const pos=[];for(const nd of nodes)for(let o=1;o<nd.length&&pos.length<n;o+=3)pos.push([nd,o]);if(pos.length<n)throw Error('not enough text');
        const sel=getSelection();sel.removeAllRanges();await b.frames(1);const res=[];
        for(const [nd,o] of pos){b.selFirst=b.selLast=null;const t0=performance.now();const done=new Promise(r=>{b.selDone=r;setTimeout(r,250)});sel.setBaseAndExtent(nodes[0],0,nd,o);await done;b.selDone=null;
          res.push(b.selLast==null?null:{cb:b.selLast-b.selFirst,total:b.selLast-t0})}
        sel.removeAllRanges();return res},200);
      const ok=out.filter(Boolean),c=steps(ok,'cb'),t=steps(ok,'total');
      return {metrics:{cb_median:c.median,cb_p95:c.p95,cb_sum_ms:c.sum,event_total_median:t.median,missed:out.length-ok.length}};})}},

  {name:'theme',title:'5. Tema değiştirme, 30 geçiş (uzun sohbet; kapalı: nous↔nous-b, açık: Readmorph a↔grafit)',modes:['off','on'],
    async run(env,mode){return using(await ready(env,mode,{chat:'long'}),async pg=>{
      const r=await pg.p.evaluate(async on=>{const b=bench;let names;
        if(on)names=['okuma-temasi-grafit',document.documentElement.dataset.hermesTheme];
        else{qa.ctx.register({area:'themes',data:{...b.nous,name:'nous-b',label:'Nous B',typography:{},colors:{...b.nous.colors,...b.nous.darkColors}}});names=['nous-b','nous']}
        const lt0=b.lt.length,res=[];for(let i=0;i<30;i++)res.push(await b.step(()=>qa.sdk.requestTheme(names[i%2])));
        return {res,longtasks:b.lt.slice(lt0).filter(d=>d>50).length}},mode==='on');
      const t=steps(r.res,'total'),c=steps(r.res,'cb');
      return {metrics:{switch_total_median:t.median,switch_total_p95:t.p95,cb_median:c.median,cb_p95:c.p95,longtasks:r.longtasks}};})}},

  {name:'toggle',title:'6a. Aç/kapat döngüsü, 30 kez register → 2 rAF → dispose (uzun sohbet; süreler + GC sonrası JS heap)',modes:['on'],
    async run(env){return using(await ready(env,'on',{chat:'long',importOnly:true}),async pg=>{
      const heap=async()=>{await pg.cdp.send('HeapProfiler.collectGarbage');return (await pg.cdp.send('Runtime.getHeapUsage')).usedSize};
      await pg.p.evaluate(()=>qa.ctx.storage.remove('kayitlar'));const h0=await heap(),reg=[],disp=[],heaps=[];
      // Cycle 1 is a fresh install: it waits for the first look, so later cycles re-register with a stored look. Medians use cycles 2..30.
      for(let i=0;i<30;i++){
        reg.push(await pg.p.evaluate(()=>bench.step(()=>{bench.cur=bench.makeCtx();bench.plugin.register(bench.cur)})));
        if(i===0)await themed(pg);await pg.p.evaluate(()=>bench.frames(2));
        disp.push(await pg.p.evaluate(()=>bench.step(()=>{bench.cur.dispose();bench.cur=null})));
        heaps.push(await heap());}
      const later=a=>median(a.slice(1));
      return {metrics:{register_total_median:later(reg.map(x=>x.total)),register_sync_median:later(reg.map(x=>x.sync)),dispose_total_median:later(disp.map(x=>x.total)),dispose_sync_median:later(disp.map(x=>x.sync)),
        heap_slope_kb_per_cycle:slope(heaps)/1024,heap_growth_kb:(heaps.at(-1)-h0)/1024},extra:{heap_kb:[h0,...heaps].map(h=>Math.round(h/1024))}};})}},

  {name:'cleanup',title:'6b. Temizlik sayımı (problu): her dispose sonrası kalan, register öncesine göre fark',modes:['on'],count:true,
    async run(env){return using(await ready(env,'on',{chat:'long',importOnly:true,probe:true}),async pg=>{
      const base=await pg.p.evaluate(()=>bench.residue()),cycles=[];
      const diff=(a,b)=>({styles:a.styles-b.styles,attrs:a.attrs-b.attrs,classes:a.classes-b.classes,inlineVars:a.inlineVars-b.inlineVars,fonts:a.fonts-b.fonts,
        mo:a.probe.mo-b.probe.mo,ro:a.probe.ro-b.probe.ro,listeners:sum(Object.values(a.probe.listeners))-sum(Object.values(b.probe.listeners)),timeouts:a.probe.timeouts-b.probe.timeouts,intervals:a.probe.intervals-b.probe.intervals,rafs:a.probe.rafs-b.probe.rafs});
      await pg.p.evaluate(()=>qa.ctx.storage.remove('kayitlar'));
      // live_while_on: the same counts just before the first dispose, a positive control that the probe sees the plugin's objects.
      let last,live;for(let i=0;i<30;i++){await pg.p.evaluate(()=>{bench.cur=bench.makeCtx();bench.plugin.register(bench.cur);return bench.frames(2)});if(i===0){await themed(pg);live=diff(await pg.p.evaluate(()=>bench.residue()),base);}
        last=await pg.p.evaluate(()=>{bench.cur.dispose();bench.cur=null;return bench.residue()});cycles.push(diff(last,base));}
      await pg.p.waitForTimeout(1500);const settled=await pg.p.evaluate(()=>bench.residue());
      const keys=Object.keys(cycles[0]),metrics={};for(const k of keys)metrics[k+'_max']=Math.max(...cycles.map(c=>c[k]));
      for(const [k,v] of Object.entries(diff(settled,base)))metrics[k+'_after_1500ms']=v;
      const extraListeners=Object.fromEntries(Object.entries(last.probe.listeners).map(([k,v])=>[k,v-(base.probe.listeners[k]||0)]).filter(([,v])=>v));
      return {metrics,extra:{live_while_on:live,first_cycle:cycles[0],last_cycle:cycles.at(-1),extra_listeners:extraListeners,style_ids_left:last.styleIds.filter(id=>!base.styleIds.includes(id)),attr_names_left:last.attrNames,theme_attr_after:last.theme}};})}},

  {name:'idle',title:'7a. Boşta maliyet (uzun sohbet): 5 s hiçbir şey değişmeden ana iş parçacığı süresi + 120 fare hareketi (hover)',modes:['off','on'],
    async run(env,mode){return using(await ready(env,mode,{chat:'long'}),async pg=>{
      const lt0=await pg.p.evaluate(()=>bench.lt.length);
      const idle=await busy(pg,()=>pg.p.waitForTimeout(5000));
      const hover=await busy(pg,async()=>{for(let i=0;i<120;i++)await pg.p.mouse.move(300+(i%3)*250,100+i*6)});
      const lt=await pg.p.evaluate(n=>bench.lt.slice(n).filter(d=>d>50).length,lt0);
      return {metrics:{idle_task_ms:idle.task,idle_script_ms:idle.script,hover_task_ms:hover.task,hover_script_ms:hover.script,longtasks:lt}};})}},

  {name:'idle-count',title:'7b. Boşta geri çağrı sayımı (problu): 5 s boşta ve 120 hover hareketinde tetiklenen geri çağrılar',modes:['off','on'],count:true,
    async run(env,mode){return using(await ready(env,mode,{chat:'long',probe:true}),async pg=>{
      const snap=()=>pg.p.evaluate(()=>__probe.snap()),d=(a,b)=>{const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=(a[k]||0)-(b[k]||0);return o};
      const s0=await snap();await pg.p.waitForTimeout(5000);const s1=await snap();
      for(let i=0;i<120;i++)await pg.p.mouse.move(300+(i%3)*250,100+i*6);const s2=await snap();
      const idleF=d(s1.fired,s0.fired),idleM=d(s1.ms,s0.ms),hovF=d(s2.fired,s1.fired),hovM=d(s2.ms,s1.ms);
      return {metrics:{idle_callbacks:sum(Object.values(idleF)),idle_cb_ms:sum(Object.values(idleM)),hover_callbacks:sum(Object.values(hovF)),hover_cb_ms:sum(Object.values(hovM))},extra:{idle_by_kind:idleF,hover_by_kind:hovF,pending_after:{timeouts:s2.timeouts,intervals:s2.intervals,rafs:s2.rafs}}};})}},

  {name:'bundle',title:'8. Paket: import ve register senkron süresi (boş belge, gömülü yazı tipi çözme dahil)',modes:['on'],
    async run(env){return using(await openPage(env.browser,env.A),async pg=>{const r=await pg.p.evaluate(()=>bench.load(true));return {metrics:{import_ms:r.import,register_ms:r.register}};})}},
];
module.exports=scenarios;
