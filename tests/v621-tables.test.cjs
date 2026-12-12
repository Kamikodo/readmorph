'use strict';
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const req=require('node:module').createRequire(path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
const {JSDOM}=req('jsdom');
const src=name=>fs.readFileSync(path.join(__dirname,'../src/addons',name+'.js'),'utf8');
const tables=Function('uiText',src('dom-sweeps')+'\n'+src('table-code')+'\nreturn tabloKod;')(v=>v);
const table='<div class="aui-md-table"><table><tbody><tr><td>Alpha</td></tr></tbody></table></div>';

test('table scans ignore non-table streaming while retaining new, moved, resized and edited tables',async t=>{
  const {window:w}=new JSDOM('<div data-chat-surface><div class="aui-md">'+table+'<code></code></div></div>');
  t.after(()=>w.close());
  const d=w.document,chat=d.querySelector('[data-chat-surface]'),md=d.querySelector('.aui-md'),code=md.querySelector('code');
  let width=140,reads=0,draws=0;
  const jobs=new Map();
  w.setTimeout=w.requestAnimationFrame=fn=>{jobs.set(++draws,fn);return draws;};
  w.clearTimeout=w.cancelAnimationFrame=id=>jobs.delete(id);
  const drain=async()=>{for(let n=0;n<12;n++){
    await new Promise(setImmediate);if(!jobs.size)return;
    for(const [id,fn] of [...jobs]){jobs.delete(id);fn();}
  }A.fail('did not settle');};
  Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get(){reads++;return 700;}});
  Object.defineProperty(w.HTMLElement.prototype,'offsetWidth',{get(){return width;}});
  const stop=tables.attach(d);await drain();
  const wrap=md.querySelector('.aui-md-table');
  A.ok(wrap.hasAttribute('data-rt-pin'));
  A.equal(draws,1,'adding the copy button does not trigger a second sweep');
  const start=draws,initialReads=reads;
  for(let i=0;i<20;i++){code.append('token');await drain();}
  chat.insertAdjacentHTML('beforeend','<div class="aui-md"><p>more</p></div>');await drain();
  A.equal(draws,start,'no frame or timer for text, code or reply without tables');
  A.equal(reads,initialReads,'no forced layout of old tables');
  width=500;wrap.querySelector('tbody').insertAdjacentHTML('beforeend','<tr><td>Long</td></tr>');await drain();
  A.ok(!wrap.hasAttribute('data-rt-pin'));
  width=140;
  chat.lastElementChild.insertAdjacentHTML('beforeend','<section>'+table+'</section>');await drain();
  A.ok(chat.lastElementChild.querySelector('[data-rt-pin]'));
  A.equal(chat.querySelectorAll('[data-rt-table-tools]').length,2);
  wrap.querySelector('[data-rt-table-tools]').remove();await drain();
  A.equal(wrap.querySelectorAll('[data-rt-table-tools]').length,1);
  wrap.querySelector('table').insertAdjacentHTML('afterbegin','<colgroup><col style="width:50%"></colgroup>');await drain();
  A.equal(wrap.style.getPropertyValue('--rt-fixed-min'),'96px');
  wrap.querySelector('col').style.width='25%';await drain();
  A.equal(wrap.style.getPropertyValue('--rt-fixed-min'),'192px');
  let measures=0;
  w.Range.prototype.getClientRects=()=>{measures++;return [{width:80}];};
  wrap.querySelector('colgroup').insertAdjacentHTML('afterend','<thead><tr><th style="white-space:nowrap;padding:0">Title</th></tr></thead>');
  await drain();A.equal(measures,1);
  wrap.querySelector('col').style.width='50%';await drain();
  A.equal(measures,1);A.equal(wrap.style.getPropertyValue('--rt-fixed-min'),'160px');
  const th=wrap.querySelector('th');th.textContent='Updated';await drain();A.equal(measures,2);
  th.style.fontSize='18px';wrap.querySelector('col').style.width='40%';await drain();A.equal(measures,3);
  th.innerHTML='<b>Updated</b>';await drain();A.equal(measures,4);
  wrap.querySelector('col').style.width='60%';await drain();A.equal(measures,5);
  chat.lastElementChild.append(wrap);await drain();A.equal(chat.lastElementChild.querySelectorAll('[data-rt-pin]').length,2);
  stop();await drain();A.equal(chat.querySelectorAll('[data-rt-pin],[data-rt-table-tools]').length,0);
});
