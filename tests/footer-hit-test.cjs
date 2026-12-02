'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {host,launch,sha}=require('./polish-visual-host.cjs'),measure=require('./polish-visual-metrics.cjs');
const root=path.resolve(__dirname,'../../Final-Visual-EKT0vX'),out=path.join(root,'footer-hit-test');
const bundle=fs.readFileSync(path.resolve(__dirname,'../desktop/plugin.js'),'utf8');
const report={hash:sha(bundle),rows:[],errors:[]};
function inspect(pairs){
  const nodes=[...document.querySelector('.rt-panel').querySelectorAll('button,input,summary,select,[role=switch]')].filter(e=>e.checkVisibility());
  const text=e=>e?.textContent.trim().replace(/\s+/g,' ').slice(0,100),id=e=>e.getAttribute('aria-label')||text(e.labels?.[0])||text(e)||e.title||e.id||e.tagName;
  const rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
  const intersect=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  function clipped(e){let visible=intersect(rect(e),[0,0,innerWidth,innerHeight]);const cuts=[];
    for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),[x,y]=rect(p),l=x+p.clientLeft,t=y+p.clientTop;
      const next=intersect(visible,[s.overflowX==='visible'?-Infinity:l,s.overflowY==='visible'?-Infinity:t,s.overflowX==='visible'?Infinity:l+p.clientWidth,s.overflowY==='visible'?Infinity:t+p.clientHeight]);
      if(next.some((v,i)=>v!==visible[i]))cuts.push({ancestor:p.className,overflow:[s.overflowX,s.overflowY],port:[l,t,l+p.clientWidth,t+p.clientHeight]});visible=next;
    }return {raw:rect(e),visible,cuts};}
  return pairs.flatMap(([a,b])=>nodes.filter(e=>id(e)===a).flatMap(e=>nodes.filter(f=>id(f)===b).flatMap(f=>{
    const first=clipped(e),footer=clipped(f),r=intersect(first.raw,footer.raw);if(r[2]-r[0]<=2||r[3]-r[1]<=2)return [];
    const v=intersect(first.visible,footer.visible),point=[(r[0]+r[2])/2,(r[1]+r[3])/2],hit=document.elementFromPoint(...point);
    return [{pair:[a,b],first,footer,point,hit:hit&&id(hit),hitsFirst:e.contains(hit),hitsFooter:f.contains(hit),visibleArea:Math.max(0,v[2]-v[0])*Math.max(0,v[3]-v[1])}];})));
}
async function synthetic(b){const p=await b.newPage();try{
  await p.setContent('<div class="rt-panel"><div id="port" style="position:relative;height:10px;overflow:visible"><button style="position:absolute;top:20px">Behind</button></div><button style="position:absolute;left:8px;top:28px">Front</button></div>');
  const real=(await p.evaluate(measure)).overlap;A.deepEqual(real,[['Behind','Front']]);
  await p.locator('#port').evaluate(e=>e.style.overflow='hidden');const hidden=(await p.evaluate(measure)).overlap;console.log(`SYNTHETIC visible=${real.length} clipped=${hidden.length}`);A.deepEqual(hidden,[]);
}finally{await p.close();}}
async function main(){fs.mkdirSync(out,{recursive:true});const b=await launch();try{
 if(process.argv.includes('--synthetic'))return await synthetic(b);
 const open=host(bundle);for(const file of ['sonra/05-matrix.json','ara-genislik/matrix.json']){
 const old=JSON.parse(fs.readFileSync(path.join(root,file)));A.equal(old.hash||old.bundleSHA256,report.hash);
 for(const r of old.rows.filter(r=>r.category==='Layout'&&[320,768,1024,1440].includes(r.width))){const row={key:r.key,file,phases:{}};report.rows.push(row);const {p,close}=await open(b,r);try{
 const tr=r.lang==='tr',button=name=>p.getByRole('button',{name,exact:true});await button('Beacon').click();await button((tr?{light:'Açık',dark:'Koyu'}:{light:'Light',dark:'Dark'})[r.scheme]).click();await p.getByRole('tab',{name:tr?'Düzen':'Layout',exact:true}).click();
 const pane=p.getByRole('tabpanel'),border=pane.getByRole('slider',{name:tr?'Kenarlık kalınlığı':'Border width',exact:true,includeHidden:true});
 await pane.locator('[data-rt-geometry-group=border] details:not([open]) > summary').evaluateAll(es=>es.forEach(e=>e.click()));await border.scrollIntoViewIfNeeded();
 for(const phase of ['active','expanded']){if(phase==='expanded')await pane.evaluate(e=>{for(const d of e.querySelectorAll('details:not([open])'))d.querySelector(':scope > summary').click()});
 const raw=r[phase].overlap,current=(await p.evaluate(measure,{rawOverlap:true})).overlap,details=await p.evaluate(inspect,raw),metric=(await p.evaluate(measure)).overlap;
 row.phases[phase]={raw,current,details,metric};A.deepEqual(current,raw);A.deepEqual(details.map(d=>d.pair),raw);A(details.every(d=>d.visibleArea===0&&!d.hitsFirst&&d.hitsFooter&&d.first.cuts.length));}
 const slider=pane.getByRole('slider',{name:tr?'Kenarlık opaklığı':'Border opacity',exact:true});await slider.scrollIntoViewIfNeeded();const before=await slider.inputValue();
 const point=await slider.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width*.7,y=r.y+r.height/2;return {x,y,hit:document.elementFromPoint(x,y)===e}});A(point.hit);await p.mouse.click(point.x,point.y);const pointer=await slider.inputValue();A.notEqual(pointer,before);
 await p.keyboard.press('Shift+Tab');A(!(await slider.evaluate(e=>document.activeElement===e)));await p.keyboard.press('Tab');A(await slider.evaluate(e=>document.activeElement===e));await p.keyboard.press('ArrowLeft');const keyboard=await slider.inputValue();A.notEqual(keyboard,pointer);row.access={point,before,pointer,keyboard};
 }catch(e){report.errors.push({key:r.key,error:e.message});}finally{await close();}}
 }
 fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify(report,null,2));const phases=report.rows.flatMap(r=>Object.values(r.phases)),ds=phases.flatMap(v=>v.details);
 console.log(`LAYOUT cells=${report.rows.length} states=${phases.length} historical_pairs=${ds.length} visible=${ds.filter(d=>d.visibleArea).length} footer_hits=${ds.filter(d=>d.hitsFooter).length} accessible=${report.rows.filter(r=>r.access).length}`);
 if(report.errors.length)console.error(report.errors);A.equal(report.errors.length,0);A.equal(new Set(report.rows.map(r=>r.key)).size,16);A.equal(phases.length,32);A(phases.every(v=>!v.metric.length),'metric still counts invisible overlap');await synthetic(b);
 }finally{await b.close();}}
main().catch(e=>{console.error(e.message);process.exitCode=1});
