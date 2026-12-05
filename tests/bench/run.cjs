'use strict';
// SYNTHETIC performance bench (offline Chrome + fixture host), not a real Desktop measurement.
// node tests/bench/run.cjs <label> [scenario filter regex] [--tekrar N] [--out <dir>]
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib');
const {execFileSync}=require('node:child_process');
const {assets,launch,sha,longChat,stats,root}=require('./lib.cjs');
const scenarios=require('./scenarios.cjs');

function args(argv){const o={reps:7,out:path.join(os.tmpdir(),'readmorph-bench'),pos:[]};
  for(let i=0;i<argv.length;i++){if(argv[i]==='--tekrar')o.reps=Number(argv[++i]);else if(argv[i]==='--out')o.out=path.resolve(argv[++i]);else o.pos.push(argv[i]);}
  if(!o.pos[0]||!(o.reps>=1))throw Error('usage: node tests/bench/run.cjs <label> [filter] [--tekrar N] [--out <dir>]');return o;}
const f=(v,d=2)=>v==null||Number.isNaN(v)?'—':Math.abs(v)>=100?v.toFixed(0):v.toFixed(d);

async function main(){
  const o=args(process.argv.slice(2)),label=o.pos[0],filter=o.pos[1]?new RegExp(o.pos[1],'i'):null;
  const selected=scenarios.filter(s=>!filter||filter.test(s.name));if(!selected.length)throw Error('no scenario matches '+o.pos[1]);
  const A=assets(),chat=longChat(1000),git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
  const browser=await launch();
  const meta={commit:git('rev-parse','HEAD'),dirty:git('status','--porcelain').length>0,bundle_sha256:sha(A.bundle),bundle_bytes:Buffer.byteLength(A.bundle),bundle_gzip_bytes:zlib.gzipSync(A.bundle,{level:9}).length,
    chrome:browser.version(),node:process.version,cpu:os.cpus()[0]?.model,cores:os.cpus().length,loadavg_start:os.loadavg(),viewport:'1440x900',reps_measured:o.reps,warmup:1,
    runtime_sha256:A.runtimeSha,sdk_sha256:A.sdkSha,chat:{messages:chat.messages,code_blocks:chat.code,tables:chat.tables,html_bytes:chat.html.length},started:new Date().toISOString()};
  console.log(`SYNTHETIC bench "${label}" commit=${meta.commit.slice(0,7)} chrome=${meta.chrome} reps=${o.reps}+1 warm-up, load=${meta.loadavg_start.map(x=>x.toFixed(1)).join('/')}`);
  const result={label,synthetic:true,note:'SENTETİK ölçüm: çevrimdışı Chrome + fixture host. Gerçek Hermes Desktop ölçümü değildir.',meta,scenarios:{}};
  try{for(const sc of selected){const entry=result.scenarios[sc.name]={title:sc.title,count:!!sc.count,modes:{}};
    for(const m of sc.modes)entry.modes[m]={reps:[]};
    // Modes alternate inside each repetition, so slow drift of machine load hits both alike.
    for(let rep=0;rep<=o.reps;rep++)for(const m of sc.modes){const t=Date.now();
      try{entry.modes[m].reps.push(await sc.run({browser,A,chat},m));}catch(e){entry.modes[m].reps.push({error:String(e.message).split('\n')[0]});}
      const r=entry.modes[m].reps.at(-1);console.log(`${sc.name} ${m} rep${rep}${rep?'':' (warm-up)'} ${((Date.now()-t)/1000).toFixed(1)}s ${r.error?'ERROR '+r.error:Object.entries(r.metrics).slice(0,3).map(([k,v])=>k+'='+f(v)).join(' ')}`);}
    for(const m of sc.modes){const e=entry.modes[m],good=e.reps.slice(1).filter(r=>!r.error);e.warmup=e.reps[0].metrics??null;e.errors=e.reps.filter(r=>r.error).length;e.stats={};
      for(const k of Object.keys(good[0]?.metrics??{}))e.stats[k]=stats(good.map(r=>r.metrics[k]));}
  }}finally{await browser.close();}
  meta.loadavg_end=os.loadavg();meta.finished=new Date().toISOString();
  fs.mkdirSync(o.out,{recursive:true});const json=path.join(o.out,label+'.json');fs.writeFileSync(json,JSON.stringify(result,null,1));
  fs.writeFileSync(path.join(o.out,'ozet.md'),summary(result));console.log('WROTE '+json+' and '+path.join(o.out,'ozet.md'));
  if(Object.values(result.scenarios).some(s=>Object.values(s.modes).some(m=>m.errors)))process.exitCode=1;
}

function summary(r){const m=r.meta,L=[`# Readmorph performans ölçümü — ${r.label} (SENTETİK)`,'',`> ${r.note}`,'',
  `- commit ${m.commit}${m.dirty?' (çalışma ağacı kirli)':''}, desktop/plugin.js sha256 ${m.bundle_sha256.slice(0,16)}…`,`- Chrome ${m.chrome}, Node ${m.node}, ${m.cpu} (${m.cores} çekirdek), pencere ${m.viewport}`,
  `- Makine yükü (loadavg 1/5/15 dk) başta ${m.loadavg_start.map(x=>x.toFixed(1)).join('/')}, sonda ${m.loadavg_end.map(x=>x.toFixed(1)).join('/')}`,
  `- Tekrar: ${m.reps_measured} ölçülen + 1 ısınma (ayrı sütun). Her tekrar temiz sayfa. Sohbet: ${m.chat.messages} mesaj, ${m.chat.code_blocks} kod bloğu, ${m.chat.tables} tablo (sabit üretim).`,
  `- Paket: ${m.bundle_bytes} bayt, gzip -9 ${m.bundle_gzip_bytes} bayt`,'','Süreler ms. Medyan ölçülen tekrarlar üzerindendir; CV = değişim katsayısı. "kapalı" = host tek başına (eklenti yüklenmedi).',''];
  for(const [name,s] of Object.entries(r.scenarios)){const modes=Object.keys(s.modes),both=modes.length===2;
    L.push(`## ${s.title}`,'',both?'| metrik | kapalı medyan | açık medyan | açık − kapalı | açık p95 | açık min–max | kapalı CV | açık CV | ısınma (açık) |':'| metrik | medyan | p95 | min–max | CV | ısınma |',both?'|---|---:|---:|---:|---:|---:|---:|---:|---:|':'|---|---:|---:|---:|---:|---:|');
    const on=s.modes.on??s.modes[modes[0]],off=s.modes.off;
    for(const [k,st] of Object.entries(on.stats)){const w=on.warmup?.[k];
      if(both){const o=off.stats[k];L.push(`| ${k} | ${f(o?.median)} | ${f(st.median)} | ${o?f(st.median-o.median):'—'} | ${f(st.p95)} | ${f(st.min)}–${f(st.max)} | ${o?(o.cv*100).toFixed(0)+'%':'—'} | ${(st.cv*100).toFixed(0)}% | ${f(w)} |`);}
      else L.push(`| ${k} | ${f(st.median)} | ${f(st.p95)} | ${f(st.min)}–${f(st.max)} | ${(st.cv*100).toFixed(0)}% | ${f(w)} |`);}
    const errs=modes.map(x=>s.modes[x].errors?`${x}: ${s.modes[x].errors} hatalı tekrar (${s.modes[x].reps.find(q=>q.error).error})`:'').filter(Boolean);if(errs.length)L.push('','HATA: '+errs.join('; '));
    const ex=on.reps.find(q=>q.extra)?.extra;if(ex)L.push('','Ek (son ölçülen tekrar): `'+JSON.stringify(on.reps.filter(q=>q.extra).at(-1).extra)+'`');L.push('');}
  return L.join('\n');}

main().catch(e=>{console.error('BLOCKED '+String(e.stack||e.message).split('\n').slice(0,4).join(' | '));process.exitCode=1;});
