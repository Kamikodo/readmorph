'use strict';
const test=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const layout=Function(fs.readFileSync(path.join(__dirname,'../src/addons/layout.js'),'utf8')+'\nreturn duzen;')();
const sheet=(replyFooter,portal)=>layout.css(':root',{replyFooter},null,{portal});

test('reply footer is switch-gated and avoids broad sibling invalidation',()=>{
  for(const portal of [false,true]){
    const enabled=sheet(true,portal);
    A.doesNotMatch(enabled,/\[data-slot=['"]aui_msg-actions['"]\]\s*~\s*:last-child/);
    A.ok(enabled.includes("[data-slot='aui_msg-actions']:last-child"));
    A.ok(enabled.includes("[data-slot='aui_msg-footer'] [data-slot='aui_msg-reactions']:last-child"));
    A.doesNotMatch(sheet(false,portal),/aui_msg-reactions/);
  }
});

let launch,skip=false;
try {
  ({launch}=require('./polish-visual-host.cjs'));
  if(!fs.existsSync('/Applications/Google Chrome.app'))throw Error('Chrome missing');
}catch(e){skip='needs Chrome and Playwright, '+e.message.split('\n')[0];}

test('reply actions stay left as reactions mount or unmount, unrelated rows keep host alignment',{skip},async()=>{
  const browser=await launch();
  try {
    const page=await browser.newPage();
    for(const portal of [false,true]){
      await page.setContent(`<!doctype html><html data-shell="${portal?'portal':'classic'}"><head><style>${sheet(true,portal)}</style></head>
        <body><div data-slot="aui_msg-footer"><div style="display:flex;width:300px;justify-content:flex-end">
        <span data-slot="aui_turn-duration">5s</span><div data-slot="aui_msg-actions">Copy</div></div></div></body></html>`);
      const positions=await page.evaluate(off=>{
        const footer=document.querySelector('[data-slot="aui_msg-footer"]'), row=footer.firstElementChild;
        const offset=()=>row.firstElementChild.getBoundingClientRect().left-row.getBoundingClientRect().left;
        const result=[offset()], button=document.createElement('button');
        button.dataset.slot='aui_msg-reactions';button.textContent='React';row.append(button);result.push(offset());
        footer.removeAttribute('data-slot');result.push(offset());
        footer.dataset.slot='aui_msg-footer';button.remove();result.push(offset());
        document.querySelector('style').textContent=off;result.push(offset());
        return result;
      },sheet(false,portal));
      const [plain,reactions,outside,removed,off]=positions;
      A.deepEqual([plain,reactions,removed],[0,0,0]);
      A.ok(outside>0 && off>0,'unrelated and disabled rows stay right-aligned');
    }
  }finally{await browser.close();}
});
