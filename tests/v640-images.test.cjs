'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const files = ['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps',
  'addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'];
const source=files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const css=Function(source+'\nreturn appLayoutCSS({},true)')();

test('Portal image spacing and edit preview survive React replacement and cancel',{skip:!fs.existsSync('/Applications/Google Chrome.app')},async()=>{
 const browser=await require('./polish-visual-host.cjs').launch();
 try{
  const p=await browser.newPage();
  await p.setContent(`<!doctype html><html data-shell="portal"><style>
  .composer-human-ai-pair-container {display:flex;flex-direction:column;gap:18px;--portal-conversation-turn-gap:30px}
  .contents{display:contents} .flex-wrap{display:flex;flex-wrap:wrap}
  [data-role=user]{padding-top:12px} button{display:block;border:0;padding:0}
  </style><style>${css}</style><body><div data-chat-surface><div class="composer-human-ai-pair-container"></div></div></body></html>`);
  await p.addScriptTag({content:'(()=>{'+source+'\nwindow.stopLayout=duzen.attach(document,()=>{})})()'});
  for(const count of [1,4]){
    const result=await p.evaluate(async n=>{
      const pair=document.querySelector('.composer-human-ai-pair-container');
      const image='<span data-slot="aui_directive-image" class="group/image"><button><img alt="Example" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'90\' height=\'45\'%3E%3Crect width=\'90\' height=\'45\' fill=\'red\'/%3E%3C/svg%3E"></button></span>';
      const root='<div data-role="user" data-slot="aui_user-message-root">';
      pair.innerHTML=root+'<button class="composer-human-message">incele</button></div><div class="mb-2 flex flex-wrap gap-1">'+image.repeat(n)+'</div>';
      await Promise.all([...pair.querySelectorAll('img')].map(img=>img.decode()));
      const gap=(bubble,img)=>pair.querySelector(bubble).getBoundingClientRect().top-pair.querySelector(img).getBoundingClientRect().bottom;
      const before=gap('.composer-human-message','img');
      const nodes=[...pair.children];
      pair.querySelector('.composer-human-message').onclick=()=>{
        pair.innerHTML='<form class="contents" data-slot="aui_edit-composer-root">'+root+'<div class="composer-human-message-container"><div role="textbox" contenteditable>incele</div></div></div></form>';
        pair.querySelector('[role=textbox]').focus();
      };
      pair.querySelector('.composer-human-message').click();
      await new Promise(requestAnimationFrame);
      const canvases=pair.querySelectorAll('canvas');
      const state=[before,canvases.length,canvases.length&&gap('.composer-human-message-container','canvas'),
        canvases[0]?.getContext('2d').getImageData(32,32,1,1).data[0],document.activeElement.textContent];
      if(n===1)pair.replaceChildren(...nodes);else window.stopLayout();
      return [...state,pair.querySelectorAll('canvas').length];
    },count);
    assert.deepEqual(result,[8,count,8,255,'incele',0]);
  }
 }finally{await browser.close()}
});
