'use strict';
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const A = require('node:assert/strict'), {createHash} = require('node:crypto');
const {fixture, listen, dir} = require('../../electron-host.cjs');
const src = path.resolve(__dirname, '../../..'), media = path.resolve(src, '../rights/media');
const bytes = fs.readFileSync(path.join(__dirname, 'conversation.json'));
const hash = b => createHash('sha256').update(b).digest('hex');
A.equal(hash(bytes), '507be42f5be3404a82ff7ee3a587db73905166770de19bd9ad6650eb31de214d');
const {title, question, reply} = JSON.parse(bytes), model = 'qa-local-chat';
const names = ['01-light-mode','02-dark-mode','06-before-hermes-original','06-after-readmorph','06-before-after','07-velvet-quick-settings'];
const inputs = ['desktop/plugin.js','plugin.yaml','__init__.py','sabit-kural.txt','dashboard/api.py','dashboard/manifest.json'];
const server = http.createServer(async (req,res) => {
  const json = data => res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  try {
    if (req.method==='GET' && req.url==='/v1/models') return json({object:'list',data:[{id:model,object:'model',owned_by:'local',context_length:256000}]});
    if (req.method!=='POST' || req.url!=='/v1/chat/completions') return res.writeHead(404).end();
    const chunks=[]; for await (const chunk of req) chunks.push(chunk);
    const b=JSON.parse(Buffer.concat(chunks)); A.equal(b.model,model);
    const text=m=>typeof m.content==='string'?m.content:m.content.map(x=>x.text).join('');
    const content=text(b.messages[0]).startsWith('You name chat sessions.')?JSON.stringify({title}):(A.equal(text(b.messages.at(-1)).trim(),question),reply);
    const base={id:'press-demo',created:1,model};
    if (!b.stream) return json({...base,object:'chat.completion',choices:[{index:0,message:{role:'assistant',content},finish_reason:'stop'}]});
    res.writeHead(200,{'Content-Type':'text/event-stream'});
    for (const [delta,finish_reason] of [[{role:'assistant',content},null],[{},'stop']]) res.write('data: '+JSON.stringify({...base,object:'chat.completion.chunk',choices:[{index:0,delta,finish_reason}]})+'\n\n');
    res.end('data: [DONE]\n\n');
  } catch {res.writeHead(422).end();}
});
server.on('connect',(_,s)=>s.destroy());
async function run() {
  const check=process.argv[2]==='--check'; A.deepEqual(process.argv.slice(2),[check?'--check':'--capture-merged']);
  const port=await listen(server); let c;
  try {
    if (check) {
      const url=`http://127.0.0.1:${port}/v1/chat/completions`;
      const ask=(content,stream=false)=>fetch(url,{method:'POST',body:JSON.stringify({model,stream,messages:[{role:'user',content}]})});
      A.equal((await (await ask(question)).json()).choices[0].message.content,reply);
      A.equal((await (await ask('You name chat sessions.')).json()).choices[0].message.content,JSON.stringify({title}));
      A((await (await ask(question,true)).text()).includes(JSON.stringify(reply))); A.equal((await ask('other')).status,422);
      A.equal(new Set(names).size,6); inputs.forEach(f=>fs.accessSync(path.join(src,f)));
      console.log('PASS fixture SHA-256, loopback reply/title/SSE/rejection, candidate inputs, six frame names'); return;
    }
    process.umask(0o077); const out=fs.mkdtempSync(path.join(media,'capture-'));
    process.env.TMPDIR=dir(path.join(out,'private-qa')); c=fixture(port);
    const hashes={};
    for (const f of inputs) {
      const dest=path.join(c.h,f==='desktop/plugin.js'?'desktop-plugins/okuma-temasi/plugin.js':'plugins/okuma-temasi/'+f);
      dir(path.dirname(dest)); fs.copyFileSync(path.join(src,f),dest,fs.constants.COPYFILE_EXCL); hashes[f]=hash(fs.readFileSync(dest));
    }
    const p=await c.open(), win=await c.app.browserWindow(p), ex=c.pw.expect;
    const button=(area,name)=>area.getByRole('button',{name,exact:true}).first(), panel=p.locator('.rt-panel');
    async function open() {
      await button(p,'Open settings').click(); const overlay=p.locator('[data-overlay-surface]').filter({has:button(p,'Close settings')});
      await button(overlay,'Plugins').click(); if (!await panel.isVisible()) await overlay.getByRole('button',{name:/^Readmorph(?:$|\s)/}).first().click();
      await panel.getByRole('tab',{name:'Themes',exact:true}).click();
    }
    async function theme(name) {
      await open(); await button(panel,name).click();
      if(name==='Ember') {await panel.getByRole('tab',{name:'Typography'}).click(); await panel.getByRole('combobox',{name:'Body font'}).click(); await panel.getByRole('option',{name:'Georgia',exact:true}).click();}
      await button(panel,'Save').click(); await ex(panel.locator('.rt-foot [aria-live]')).toHaveText('Saved'); await button(p,'Close settings').click();
    }
    async function size(w,h,z) {await win.evaluate((win,[w,h,z])=>{win.setMinimumSize(1,1);win.setContentSize(w,h);win.webContents.setZoomFactor(z)},[w,h,z]); await ex.poll(()=>p.evaluate(()=>innerWidth)).toBe(w/z);}
    const view=p.locator('[data-slot=aui_thread-viewport]'), replyBox=p.locator('[data-slot=aui_assistant-message-content]').last();
    async function snap(index,full=false) {
      // Theme settings may reset the renderer zoom. Measure the actual text at 1:1,
      // then let Chromium rasterize that CSS clip at press resolution.
      if (!full) {
        await size(760,640,1); await view.evaluate(e=>e.scrollTo({top:0,behavior:'instant'}));
        await p.mouse.move(0,0); await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
        const geometry=await p.evaluate(()=>{
          const boxes=['aui_user-message-text','aui_assistant-message-content'].map(slot=>{
            const e=document.querySelector(`[data-slot="${slot}"]`),range=document.createRange();range.selectNodeContents(e);
            const rects=[...range.getClientRects()].filter(r=>r.width&&r.height);
            return [Math.min(...rects.map(r=>r.left)),Math.min(...rects.map(r=>r.top)),Math.max(...rects.map(r=>r.right)),Math.max(...rects.map(r=>r.bottom))];
          }); return {boxes,dpr:devicePixelRatio,height:innerHeight,width:innerWidth,theme:document.documentElement.dataset.hermesTheme};
        });
        const {boxes,dpr}=geometry, x=Math.min(29,Math.max(0,Math.floor(Math.min(...boxes.map(b=>b[0])))-4)), y=Math.max(0,Math.min(34,Math.floor(boxes[0][1])-4));
        const clip={x,y,width:720,height:344,scale:4/dpr};
        console.log(names[index],JSON.stringify({geometry,clip}));
        A.equal(await win.evaluate(w=>w.webContents.getZoomFactor()),1); A.equal(geometry.width,760);
        for(const [l,t,r,b] of boxes) A(l>=x&&t>=y&&r<=x+720&&b<=y+344,'Sohbet kadraj dışında');
        const session=await p.context().newCDPSession(p); let data;
        try {({data}=await session.send('Page.captureScreenshot',{format:'png',clip,fromSurface:true}));} finally {await session.detach();}
        const png=Buffer.from(data,'base64'); A.equal(png.readUInt32BE(16),2880); A.equal(png.readUInt32BE(20),1376);
        fs.writeFileSync(path.join(out,names[index]+'.png'),png,{flag:'wx'});return data;
      }
      await view.evaluate(e=>e.scrollTo({top:0,behavior:'instant'})); await ex.poll(()=>view.evaluate(e=>e.scrollTop)).toBe(0);
      await p.mouse.move(0,0); await p.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled(document.getAnimations().filter(a=>a.effect?.getComputedTiming().endTime<2500).map(a=>a.finished));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
      const data=await win.evaluate(async(w,full)=>{const img=await w.webContents.capturePage(); const target=full?img:img.crop({x:116,y:136,width:2880,height:1376}); return [target.getSize(),target.toPNG().toString('base64')];},full);
      A.deepEqual(data[0],full?{width:3200,height:1850}:{width:2880,height:1376}); fs.writeFileSync(path.join(out,names[index]+'.png'),Buffer.from(data[1],'base64'),{flag:'wx'}); return data[1];
    }
    const edit=p.locator('[data-slot=composer-rich-input]:visible'); await edit.fill(question); await edit.press('Enter'); await ex(replyBox).toContainText('on a loose card.',{timeout:30000});
    if(await button(p,'No thanks').isVisible()) await button(p,'No thanks').click();
    if(await button(p,'Hide sidebar').isVisible()) await button(p,'Hide sidebar').click();
    await open(); await button(panel,'Restore defaults').click(); await button(p,'Close settings').click();
    await size(3040,2048,4); const original=await p.locator('html').getAttribute('data-hermes-theme'); A(!/^okuma-temasi/.test(original));
    const reuse=process.env.PRESS_REUSE;
    if(reuse){A.match(reuse,/^capture-[A-Za-z0-9]+$/);const prior=path.join(media,reuse),m=JSON.parse(fs.readFileSync(path.join(prior,'manifest.json')));A.deepEqual(m.inputs,hashes);A.equal(m.conversation,hash(bytes));for(const i of [0,2,5]){const file=names[i]+'.png',b=fs.readFileSync(path.join(prior,file));A.equal(hash(b),m.frames[file]);fs.writeFileSync(path.join(out,file),b,{flag:'wx'});}}
    const left=reuse?fs.readFileSync(path.join(out,names[2]+'.png')).toString('base64'):await snap(2); await theme('Velvet'); A.notEqual(await p.locator('html').getAttribute('data-hermes-theme'),original); const right=await snap(3);
    const pair=await c.app.evaluate(({nativeImage},parts)=>{const [a,b]=parts.map(s=>nativeImage.createFromBuffer(Buffer.from(s,'base64')).toBitmap());const stride=2880*4,rows=[];for(let i=0;i<a.length;i+=stride)rows.push(a.subarray(i,i+stride),b.subarray(i,i+stride));return nativeImage.createFromBitmap(Buffer.concat(rows),{width:5760,height:1376}).toPNG().toString('base64');},[left,right]);
    fs.writeFileSync(path.join(out,names[4]+'.png'),Buffer.from(pair,'base64'),{flag:'wx'});
    await theme('Midnight'); await snap(1); if(!reuse){await theme('Velvet'); await size(3200,1850,2.5);
    if(await button(p,'Show sidebar').isVisible()) await button(p,'Show sidebar').click();
    await p.locator('.rt-hm summary:visible').first().click(); const quick=p.getByRole('group',{name:'Readmorph quick settings'}); await ex(quick.locator('select[aria-label="Theme"] option:checked')).toHaveText('Velvet'); await snap(5,true);
    await p.locator('.rt-hm summary:visible').first().click(); if(await button(p,'Hide sidebar').isVisible())await button(p,'Hide sidebar').click();
    await c.app.evaluate(({nativeTheme})=>{nativeTheme.themeSource='light'}); await p.emulateMedia({colorScheme:'light'}); await ex.poll(()=>p.locator('html').evaluate(e=>e.classList.contains('dark'))).toBe(false);
    await theme('Ember'); await size(3040,2048,4); await snap(0);}
    const frames=Object.fromEntries(names.map(n=>[n+'.png',hash(fs.readFileSync(path.join(out,n+'.png')))]));
    fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({inputs:hashes,conversation:hash(bytes),frames},null,2)+'\n',{flag:'wx'}); console.log(out);
  } finally {try {if(c)await c.close();} finally {server.closeAllConnections();server.close();}}
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
