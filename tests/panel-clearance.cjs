'use strict';
// A disposable real Desktop, no account or model. Only the preview's text is replaced for the long-line stress case.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const { fixture, listen, dir } = require('./electron-host.cjs');
const root = path.resolve(__dirname, '..');
const out = dir(path.resolve(process.env.QA_UI || path.join(root, '../qa/ui'), process.env.QA_STAGE === 'before' ? 'before' : 'after'));
const server = http.createServer((_, res) => res.writeHead(404).end());
server.on('connect', (_, socket) => socket.destroy());
const report = [], failures = [];
function check(name, ok) { if (!ok) failures.push(name); }
function luminance(rgb) { return rgb.reduce((sum, n, i) => { const v = n / 255; return sum + [.2126,.7152,.0722][i] * (v <= .04045 ? v / 12.92 : ((v+.055)/1.055)**2.4); }, 0); }
function dimensions(e) { const {x,y,width,height,right,bottom} = e.getBoundingClientRect(); return {x,y,width,height,right,bottom}; }
async function run() {
  process.umask(0o077);
  let c;
  try {
    c = fixture(await listen(server));
    const js=fs.readFileSync(path.join(root,'desktop/plugin.js'));
    if(process.env.QA_STAGE==='before') assert(js.equals(require('node:child_process').execFileSync('git',['-C',root,'cat-file','blob','79c2f198d8b165a7b62e69d3d87733d522786dab:desktop/plugin.js'])), 'baseline JS differs');
    const sha256=require('node:crypto').createHash('sha256').update(js).digest('hex');console.log('Desktop JS SHA-256: '+sha256);
    fs.writeFileSync(dir(c.h+'/desktop-plugins/okuma-temasi')+'/plugin.js',js,{flag:'wx'});
    for (const rel of ['plugin.yaml','__init__.py','sabit-kural.txt','dashboard/api.py','dashboard/manifest.json']) {
      const dest = path.join(c.h,'plugins/okuma-temasi',rel); dir(path.dirname(dest)); fs.copyFileSync(path.join(root,rel),dest,fs.constants.COPYFILE_EXCL);
    }
    const p = await c.open(), win = await c.app.browserWindow(p), ex = c.pw.expect;
    const panel = p.locator('.rt-panel'), preview = panel.locator('#rt-preview'), button = name => panel.getByRole('button',{name,exact:true}), tab = name => panel.getByRole('tab',{name,exact:true}).click();
    const field = panel.locator('.hexrow input'), hue = panel.getByRole('slider',{name:'Hue',exact:true}), opacity = panel.getByRole('slider',{name:'Opacity',exact:true});
    async function pixel(locator,x,y) {
      const png = await locator.screenshot({scale:'css',animations:'disabled'});
      return c.app.evaluate(({nativeImage},[b,x,y])=>{const img=nativeImage.createFromBuffer(Buffer.from(b,'base64')),w=img.getSize().width,i=4*(y*w+x),v=img.toBitmap();return [v[i+2],v[i+1],v[i]];},[png.toString('base64'),x,y]);
    }
    await p.getByRole('button',{name:'Open settings',exact:true}).first().click();
    const sheet = p.locator('[data-overlay-surface]').filter({has:p.getByRole('button',{name:'Close settings',exact:true})});
    await sheet.getByRole('button',{name:'Plugins',exact:true}).click();
    if (!await panel.isVisible()) await sheet.getByRole('button',{name:/^Readmorph(?:$|\s)/}).first().click();
    await tab('Themes'); await button('Restore defaults').click(); await button('Beacon').click();
    for (const width of [700,1400]) for (const host of ['light','dark']) {
      await win.evaluate((w,n)=>{w.setMinimumSize(1,1);w.setContentSize(n,900);},width); await ex.poll(()=>p.evaluate(()=>innerWidth)).toBe(width);
      await c.app.evaluate(({nativeTheme},s)=>nativeTheme.themeSource=s,host); await p.emulateMedia({colorScheme:host});
      await ex.poll(()=>p.locator('html').evaluate(e=>e.classList.contains('dark'))).toBe(host==='dark');
      const id = `${width}-${host}`, row = {id,previewModes:[]}; report.push(row);
      for (const side of ['Light','Dark']) {
        await tab('Themes'); await button(side).click();
        const state = await panel.evaluate(e=>{const r=getComputedStyle(document.documentElement),s=getComputedStyle(e),pv=getComputedStyle(e.querySelector('#rt-preview'));return {hostDark:document.documentElement.classList.contains('dark'),hostSeed:r.getPropertyValue('--theme-background-seed').trim(),hostInk:r.getPropertyValue('--theme-foreground').trim(),ui:s.getPropertyValue('--ui').trim(),ink:s.color,scheme:s.colorScheme,bg:s.backgroundColor,preview:pv.backgroundColor};});
        // The header has empty paint at its top left; do not sample glyphs or a preview palette.
        state.panelPixel=await pixel(panel.locator(':scope > header'),8,4);
        state.previewPixel=await pixel(preview,2,4);
        const compare=await preview.locator('#compare').evaluate(e=>{const ctx=document.createElement('canvas').getContext('2d');ctx.fillStyle=getComputedStyle(e).color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);});
        const l=luminance(compare)+.05,b=luminance(state.previewPixel)+.05;
        state.compareContrast=Math.max(l,b)/Math.min(l,b);check(id+' Compare on '+side,state.compareContrast>=4.5);
        row.previewModes.push({side,...state});
        check(id+' host/preview '+side,state.hostDark===(host==='dark') && !!state.hostInk && state.scheme===host && (luminance(state.panelPixel)>.45)===(host==='light'));
      }
      check(id+' preview independence',JSON.stringify(row.previewModes[0].panelPixel)===JSON.stringify(row.previewModes[1].panelPixel) && luminance(row.previewModes[0].previewPixel)>luminance(row.previewModes[1].previewPixel)+.35);
      const table=preview.locator('.tablewrap'), pre=preview.locator('pre'); await table.waitFor();
      const original=await preview.locator('.rt-chat').evaluateHandle(e=>e.cloneNode(true));
      const geometry=async(el,end)=>el.evaluate((e,end)=>{const r=e.getBoundingClientRect(),last=e.querySelector(end),q=document.createRange();q.selectNodeContents(last);const t=q.getClientRects();return {client:e.clientWidth,scroll:e.scrollWidth,left:e.scrollLeft,boxRight:r.right,boxLeft:r.left,lastRight:t[t.length-1].right,cellRight:last.closest('td')?.getBoundingClientRect().right,lastText:last.textContent.trim(),overflow:getComputedStyle(e).overflowX};},end);
      row.original={table:await geometry(table,'tbody tr:last-child td:last-child'),code:await geometry(pre,'.long-code')};
      // Use the product's markup and layout, not a screenshot of a detached HTML facsimile.
      await preview.evaluate(e=>{const chat=e.querySelector('.rt-chat');chat.querySelector('.question').textContent='Log the lantern test.';chat.querySelector('h2').textContent='Lantern bench';for(const [i,p] of [...chat.querySelectorAll('p, li')].entries())p.textContent=`Bench observation ${i+1}.`; for(const [i,td] of [...chat.querySelectorAll('th,td')].entries()) {const text=td.firstChild;if(text?.nodeType===3)text.textContent=['Vane','Angle','Lamp','Band','Arc','West','Blue','Clear','Loop','East','Mint','Last band'][i];}const pre=chat.querySelector('pre');pre.querySelector('.long-code').textContent=' // '+ 'lamp.column.'.repeat(18)+'LAST_LAMP';});
      for(const [key,el,end] of [['table',table,'tbody tr:last-child td:last-child'],['code',pre,'.long-code']]) {
        await el.scrollIntoViewIfNeeded(); await el.evaluate(e=>{e.scrollLeft=0;}); row[key]={start:await geometry(el,end)};
        if(row[key].start.scroll>row[key].start.client){await el.hover();await p.mouse.wheel(row[key].start.scroll+50,0);await ex.poll(()=>el.evaluate(e=>e.scrollLeft),{timeout:3000}).toBeGreaterThan(0);}
        row[key].end=await geometry(el,end);const g=row[key].end;
        check(id+' '+key+' last content',g.lastRight<=g.boxRight+1 && g.lastRight>=g.boxLeft && (g.cellRight??0)<=g.boxRight+1 && (g.scroll<=g.client+1||g.left>=g.scroll-g.client-1));
        await el.screenshot({path:path.join(out,id+'-'+key+'.png'),scale:'css'});
      }
      await tab('Colors');await panel.locator('[data-role="tableStripe"]').click();
      await field.fill('#48608080');await field.press('Enter');
      const kb=[];for(const slider of [hue,opacity]){await slider.focus();await slider.press('ArrowRight');const before=await field.inputValue();await slider.press('ArrowLeft');kb.push({changed:before!==await field.inputValue(),focused:await slider.evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')),outline:await slider.evaluate(e=>getComputedStyle(e).outlineStyle)});}row.keyboard=kb;check(id+' keyboard',kb.every(s=>s.changed&&s.focused));
      row.controls={};for(const s of ['.rt-hue-strip input','.opacity-strip input','#previousSwatch','#currentSwatch','.hexrow select','.hexrow input','.hexrow button:last-child'])row.controls[s]=await panel.locator(s).evaluate(dimensions);
      const [h,a,prev,cur,sel,hex,copy]=Object.values(row.controls);check(id+' targets', [h,a,sel,hex,copy].every(b=>b.height>=24&&b.width>=24));check(id+' alignment',prev.height===cur.height&&prev.width===cur.width&&[prev,cur,sel,copy].every(b=>Math.abs(b.y+b.height/2-hex.y-hex.height/2)<1));
      // A real painted thumb, not getComputedStyle(input, '::-webkit-slider-thumb') (Chromium returns the input style).
      row.thumbs=[];
      for(const slider of [hue,opacity]) {
        const f=await slider.evaluate(e=>(+e.value- +e.min)/(+e.max- +e.min));
        const image=await slider.screenshot({scale:'css',animations:'disabled'});
        const sample=await c.app.evaluate(({nativeImage},[b,f])=>{
          const img=nativeImage.createFromBuffer(Buffer.from(b,'base64')), {width:w,height:h}=img.getSize(),bytes=img.toBitmap();
          const x=Math.round(8+f*(w-16)), y=Math.floor(h/2);
          const rgb=(dx,dy)=>{const i=4*((y+dy)*w+x+dx);return [bytes[i+2],bytes[i+1],bytes[i]];};
          const line=Array.from({length:21},(_,i)=>i-10), light=d=>rgb(d,0).every(v=>v>=235), rim=line.filter(light);
          return {center:rgb(0,0),rim:rim.length?rgb(rim[0],0):null,span:rim.length?rim.at(-1)-rim[0]+1:0,track:rgb(-12,0)};
        },[image.toString('base64'),f]);
        const ratio=(a,b)=>{const x=luminance(a)+.05,y=luminance(b)+.05;return Math.max(x,y)/Math.min(x,y);};
        sample.detailContrast=sample.rim?ratio(sample.rim,sample.center):0;
        sample.trackContrast=sample.rim?Math.max(ratio(sample.rim,sample.track),ratio(sample.center,sample.track)):0;
        row.thumbs.push(sample);
      }
      check(id+' visible matching thumbs',row.thumbs.every(s=>s.span>=12&&s.detailContrast>=3&&s.trackContrast>=3)&&Math.abs(row.thumbs[0].span-row.thumbs[1].span)<=1);
      const saved=await panel.locator('#currentSwatch').getAttribute('aria-label'); await field.fill('not-a-color');await field.press('Enter');await ex(field).toHaveAttribute('aria-invalid','true');await ex(panel.locator('#hexError')).toBeVisible();await ex(panel.locator('#currentSwatch')).toHaveAttribute('aria-label',saved);await ex(button('Copy color')).toBeDisabled();row.invalidProtected=true;
      await field.fill('#48608080');await field.press('Enter');await opacity.focus();await opacity.press('ArrowRight');
      await panel.locator('.inspector').scrollIntoViewIfNeeded();row.picker=await panel.locator('#picker').evaluate(dimensions);row.viewport=await p.evaluate(()=>({width:innerWidth,height:innerHeight}));
      check(id+' frame',row.picker.x>=0&&row.picker.right<=row.viewport.width&&row.picker.y>=0&&row.picker.bottom<=row.viewport.height);
      await p.screenshot({path:path.join(out,id+'-window.png'),scale:'css'});await panel.locator('#picker').screenshot({path:path.join(out,id+'-picker.png'),scale:'css'});
      await opacity.press('Escape'); await ex(panel.locator('[data-role="tableStripe"]')).toBeFocused();
      await preview.locator('.rt-chat').evaluate((e,copy)=>e.replaceChildren(...copy.childNodes),original);await original.dispose();
      console.log(id+': '+(failures.filter(s=>s.startsWith(id)).join('; ')||'PASS'));
    }
    assert.equal(report.length,4);assert.deepEqual(failures,[]);
  } finally {fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify({report,failures},null,2)+'\n');try {if(c?.app)await c.close();}finally{server.closeAllConnections();server.close();}}
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
