'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const desktop=require('node:module').createRequire(path.join(process.env.QA_DESKTOP || path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop'),'package.json'));
const {JSDOM}=desktop('jsdom');
const source=fs.readFileSync(path.join(__dirname,'../src/addons/unified-chat-reading.js'),'utf8');

for(const scenario of ['unique','missing','duplicate after','duplicate before','composer']){
  test('stream refresh: '+scenario,t=>{
    const duplicate=scenario==='duplicate before';
    const w=new JSDOM('<section><article data-message-id="one"><h2>Topic</h2>'+(duplicate?'<h2>Topic</h2>':'')+'</article><textarea></textarea></section>',{runScripts:'outside-only'}).window;
    const d=w.document, root=d.querySelector('section'),row=root.querySelector('article'), composer=root.querySelector('textarea');
    let busy=false;
    const reading=w.eval(source+'\ncreateUnifiedReading')(root,{nav:true},{rows:()=>[{id:'one',el:row,parts:[row]}],text:(el,n)=>el.textContent.slice(0,n),live:el=>el.isConnected,valid:()=>true,busy:()=>busy});
    t.after(()=>{reading.dispose();w.close();});
    const map=root.querySelector('[data-rm-map]');map.open=true;
    const summaries=()=>Array.from(map.querySelectorAll('details[data-branch] > summary'));
    const old=summaries().at(-1),key=old.parentElement.dataset.branch;old.parentElement.open=false;old.focus();assert.equal(d.activeElement,old);
    busy=true;reading.turn(true);
    if(scenario==='missing'||duplicate)row.querySelector('h2').remove();
    const incoming=d.createElement('h2');incoming.textContent=scenario==='duplicate after'?'Topic':'Another';row.append(incoming);
    reading.refresh();assert.equal(d.activeElement,old);assert.ok(old.isConnected,'no rebuild during stream');
    if(scenario==='composer')composer.focus();
    busy=false;reading.turn(false);assert.equal(old.isConnected,false,'map actually rebuilt');
    const matches=summaries().filter(s=>s.parentElement.dataset.branch===key);
    if(scenario==='unique'){
      assert.equal(matches.length,1);assert.equal(matches[0].parentElement.open,false);
      assert.equal(d.activeElement===matches[0],true,`unique summary: actual=${d.activeElement.localName}, expected=summary`);
    }else if(scenario==='composer')assert.equal(d.activeElement,composer);
    else{assert.equal(matches.length,scenario==='missing'?0:duplicate?1:2);assert.ok(!summaries().includes(d.activeElement),'do not guess a branch');}
  });
}
