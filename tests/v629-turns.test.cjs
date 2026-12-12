'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs');
let runtime,skip=false;
try {
  runtime=require('./bench/lib.cjs');
  if(!fs.existsSync('/Applications/Google Chrome.app'))throw Error('Chrome missing');
}catch(e){skip='needs Chrome and Playwright, '+e.message.split('\n')[0];}

test('virtual history defers tables and code until scroll, including re-entry and disposal',{skip},async()=>{
  const {assets,launch,openPage,longChat}=runtime;
  const browser=await launch();
  try {
    const {p,issues,close}=await openPage(browser,assets());
    const results=await p.evaluate(async html=>{
      document.documentElement.dataset.shell='portal';
      qa.openChat('A');await bench.load(false);qa.ctx.storage.remove('kayitlar');
      const ctx=bench.makeCtx();bench.plugin.register(ctx);await bench.frames(20);
      const group=document.createElement('div');
      group.dataset.slot='aui_message-group';
      group.className='[content-visibility:auto]';
      group.style.contentVisibility='auto';
      group.innerHTML=html;
      const md=group.querySelector('.aui-md');
      const card=group.querySelector('[data-slot="code-card"]');
      md.append(card.cloneNode(true),card.cloneNode(true));
      const spacer=document.createElement('div');spacer.style.cssText='height:15000px;flex:none';
      const tail=group.cloneNode(true);
      tail.removeAttribute('class');tail.removeAttribute('style');
      bench.content().replaceChildren(spacer,group,spacer.cloneNode(),tail);
      tail.scrollIntoView();await bench.frames(12);
      const snapshot=node=>[node.querySelectorAll('[data-rt-table-tools]').length,
        !!node.querySelector('.aui-md').style.getPropertyValue('--rt-code-width'),
        !!node.querySelector('[data-rt-json]')];
      const states=[snapshot(group),snapshot(tail)];
      group.scrollIntoView();await bench.frames(12);states.push(snapshot(group));
      tail.scrollIntoView();await bench.frames(8);
      group.querySelector('[data-rt-table-tools]')?.remove();await bench.frames(20);
      states.push(snapshot(group));group.scrollIntoView();await bench.frames(16);
      states.push(snapshot(group));ctx.dispose();await bench.frames(5);
      states.push(snapshot(group));return states;
    },longChat(10).html);
    A.deepEqual(results,[[0,false,false],[1,true,true],[1,true,true],[0,true,true],[1,true,true],[0,false,false]]);
    A.deepEqual(issues,[]);await close();
  } finally {await browser.close();}
});
