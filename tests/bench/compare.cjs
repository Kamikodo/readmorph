'use strict';
// node tests/bench/compare.cjs <before.json> <after.json> [--gurultu <noise.json>] [--gurultu-yaz <noise.json>]
// Prints a Markdown table: medians, difference, percent and whether |difference| exceeds the noise floor.
// Noise floor per metric, written with --gurultu-yaz from two runs of the SAME version: the larger of |median difference|
// and one CV-width (max CV of the two runs × first median). Without --gurultu the floor is that CV-width alone. Lower is better everywhere.
const fs=require('node:fs');
const argv=process.argv.slice(2),flag=n=>{const i=argv.indexOf(n);if(i<0)return null;const v=argv[i+1];argv.splice(i,2);return v;};
const noiseIn=flag('--gurultu'),noiseOut=flag('--gurultu-yaz');
if(argv.length!==2){console.error('usage: node tests/bench/compare.cjs <before.json> <after.json> [--gurultu <noise.json>] [--gurultu-yaz <noise.json>]');process.exit(2);}
const [a,b]=argv.map(p=>JSON.parse(fs.readFileSync(p,'utf8'))),noise=noiseIn?JSON.parse(fs.readFileSync(noiseIn,'utf8')):null;
const f=v=>v==null||Number.isNaN(v)?'—':Math.abs(v)>=100?v.toFixed(0):v.toFixed(2);
const out=[`# Karşılaştırma (SENTETİK): ${a.label} → ${b.label}`,'',
  `- önce: commit ${a.meta.commit.slice(0,7)}, paket ${a.meta.bundle_sha256.slice(0,12)}…, Chrome ${a.meta.chrome}, loadavg ${a.meta.loadavg_start.map(x=>x.toFixed(1)).join('/')}`,
  `- sonra: commit ${b.meta.commit.slice(0,7)}, paket ${b.meta.bundle_sha256.slice(0,12)}…, Chrome ${b.meta.chrome}, loadavg ${b.meta.loadavg_start.map(x=>x.toFixed(1)).join('/')}`,
  a.meta.chrome!==b.meta.chrome?'- UYARI: Chrome sürümleri farklı; sonuçlar karşılaştırılamaz.':null,
  `- Eşik: ${noise?'gürültü tabanı '+noiseIn:'gürültü dosyası yok → bir CV genişliği (max CV × önce medyanı)'}`,'',
  '| senaryo | mod | metrik | önce | sonra | fark | % | eşik | eşiğin üstünde |','|---|---|---|---:|---:|---:|---:|---:|---|'].filter(s=>s!==null);
const floor={};let above=0;
for(const [sc,sa] of Object.entries(a.scenarios))for(const [mode,ma] of Object.entries(sa.modes)){const mb=b.scenarios[sc]?.modes[mode];if(!mb)continue;
  for(const [k,x] of Object.entries(ma.stats)){const y=mb.stats[k];if(!y)continue;const d=y.median-x.median,pct=x.median?d/Math.abs(x.median)*100:null;
    const cvWidth=Math.max(x.cv,y.cv)*Math.abs(x.median);
    ((floor[sc]??={})[mode]??={})[k]={abs:Math.max(Math.abs(d),cvWidth),between_runs:Math.abs(d),cv_width:cvWidth};
    const th=noise?noise[sc]?.[mode]?.[k]?.abs:cvWidth,hit=th!=null&&Math.abs(d)>th;if(hit)above++;
    out.push(`| ${sc} | ${mode==='on'?'açık':'kapalı'} | ${k} | ${f(x.median)} | ${f(y.median)} | ${f(d)} | ${pct==null?'—':pct.toFixed(1)} | ${f(th)} | ${th==null?'eşik yok':hit?(d<0?'EVET (daha iyi)':'EVET (daha kötü)'):'hayır'} |`);}}
out.push('',`Eşiğin üstünde: ${above} metrik.`);
console.log(out.join('\n'));
if(noiseOut){fs.writeFileSync(noiseOut,JSON.stringify(floor,null,1));console.log(`\nGürültü tabanı yazıldı: ${noiseOut}`);}
