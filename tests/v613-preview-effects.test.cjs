'use strict';
// V6.13: every visual control that the preview stands for makes a real, measured difference in the sample (geometry, paint, place,
// or hover / scroll state), in the isolated fixture with Hermes' own components and compiled stylesheet. Layout in full (EN, wide),
// Wrap code at every measure, the scrollbar settings by pixel (thumb, track, width, opacity, radius, always / hover / on scroll),
// Sidebar styling and Chat scrollbar as Hermes applies them, Draft against Saved, the Sidebar tab, and a TR narrow pass.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{host,launch}=require('./polish-visual-host.cjs'),{readPNG,dist}=require('./png-pixels.cjs');
const hdist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(hdist)&&fs.readdirSync(hdist).find(f=>/^main-.*\.css$/.test(f));
const skip=!sheet&&'Hermes desktop dist stylesheet not found';
const L={en:{wrap:'Wrap code',custom:'Customize scrollbar',width:'Scrollbar width',opacity:'Thumb opacity',radius:'Thumb radius',track:'Show track',vis:'Visibility',always:'Always',hover:'On hover',scroll:'On scroll',edges:'Sidebar styling',chatsb:'Chat scrollbar',layout:'Layout'},
  tr:{wrap:'Uzun kod satırlarını alt satıra geçir',custom:'Kaydırma çubuğunu özelleştir',width:'Çubuk genişliği',opacity:'Tutamak opaklığı',radius:'Tutamak yarıçapı',track:'Rayı göster',vis:'Görünürlük',always:'Her zaman',hover:'Üzerine gelince',scroll:'Kaydırırken',edges:'Kenar çubuğu biçimi',chatsb:'Sohbet kaydırma çubuğu',layout:'Düzen'}};

async function setup(browser,bundle,css,lang,width){
  const open=host(bundle,true),{p,close}=await open(browser,{lang,scheme:'dark',width});
  await p.evaluate(({css})=>{const s=document.createElement('style');s.textContent=css;document.head.prepend(s);const r=document.documentElement;r.dataset.shell='portal';r.classList.add('dark');document.body.setAttribute('data-page-surface','')},{css});
  await p.setViewportSize({width,height:1000});await p.waitForTimeout(250);
  // A Readmorph theme applied (Calm), as the Sidebar settings need one.
  await p.locator('.rt-tile[aria-label="Calm"]').click();await p.locator('.rt-foot .primary').click();await p.waitForTimeout(350);
  return {p,close};
}
// One pass per render: a summary press toggles React state, so a closed fold is pressed once, then the next level after a render.
const openFolds=async p=>{for(let k=0;k<3;k++){const n=await p.evaluate(()=>{const c=[...document.querySelectorAll('.pane.active details:not([open]) > summary')];c.forEach(s=>s.click());return c.length});if(!n)break;await p.waitForTimeout(80);}};
const sw=(p,name)=>p.getByRole('switch',{name,exact:true});
const discard=async p=>{const d=p.locator('.rt-foot .rt-discard');if(await d.isEnabled()){await d.click();await p.waitForTimeout(150);}await openFolds(p);};
const chat='#rt-preview > .rt-chat';
// The scrollbar's own width (the box minus its content and borders).
// Hermes' own chat scrollbar is the system's thin one (an overlay on macOS, drawn while scrolling): shown or not is its scrollbar-width.
const sysBar=p=>p.locator(chat).evaluate(e=>getComputedStyle(e).scrollbarWidth);
const bar=p=>p.locator(chat).evaluate(e=>{const s=getComputedStyle(e);return e.offsetWidth-e.clientWidth-parseFloat(s.borderLeftWidth)-parseFloat(s.borderRightWidth)});
// Pixels of the chat's scrollbar column: the thumb near the top, the track near the bottom, the top corner, and the paper beside it.
// The thumb's middle and a point of track below it follow the scroll position (scrolled to the top first).
async function barPixels(p){await p.locator(chat).evaluate(e=>{e.scrollTop=0});const w=await bar(p),[sh,ch]=await p.locator(chat).evaluate(e=>[e.scrollHeight,e.clientHeight]);
  const png=readPNG(await p.locator(chat).screenshot()),x=png.width-1-Math.floor(w/2),end=Math.floor(ch*ch/sh);
  return {w,thumb:png.at(x,Math.floor(end/2)),track:png.at(x,Math.min(png.height-3,end+Math.floor((png.height-end)/2))),corner:png.at(png.width-1,0),paper:png.at(png.width-w-8,Math.floor(end/2))};}
const choose=async(p,S,label)=>{await p.getByRole('combobox',{name:S.vis}).click();await p.getByRole('option',{name:label,exact:true}).click();await p.waitForTimeout(150);};

test('V6.13 Layout: every control changes the sample; scrollbar by pixel; Draft and Saved (EN, wide)',{skip},async t=>{
  const S=L.en,bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(hdist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const browser=await launch({scrollbars:true});t.after(()=>browser.close());
  const {p,close}=await setup(browser,bundle,css,'en',1440);try{
    await p.getByRole('tab',{name:'Layout',exact:true}).click();await p.waitForTimeout(150);await openFolds(p);
    const q=(sel,f)=>p.locator(sel).first().evaluate(f);
    // Each switch: the measured property before and after (in the full sample on the right).
    const probes={
      'Rounded messages':()=>q('#rt-preview .question',e=>getComputedStyle(e).borderTopLeftRadius),
      'Rounded composer':()=>q('#rt-preview .composer',e=>getComputedStyle(e).borderTopLeftRadius+getComputedStyle(e).boxShadow),
      'Compact images':()=>q('#rt-v9-attachment svg',e=>Math.round(e.getBoundingClientRect().width)),
      'Left-align reply details':()=>q('#rt-preview .details',e=>getComputedStyle(e).textAlign),
      'Menus & dialogs':()=>q('#rt-preview .rt-menu-sample',e=>getComputedStyle(e).borderTopLeftRadius+'/'+getComputedStyle(e).borderTopWidth),
      'Wrap code':()=>q('#rt-v9-code',e=>[e.scrollWidth>e.clientWidth+1,Math.round(e.clientHeight)].join()),
      'Separate table rows':()=>q('#rt-preview td',e=>getComputedStyle(e).borderBottomWidth),
      'Stripe table rows':()=>q('#rt-preview tbody tr:nth-child(2) td',e=>getComputedStyle(e).backgroundColor),
      'Copy tables':()=>q('#rt-v9-copyTable',e=>getComputedStyle(e).display),
      'Scroll wide tables':()=>q('#rt-preview .tablewrap',e=>e.scrollWidth>e.clientWidth+1),
      'Round code cards':()=>q('#rt-v9-code',e=>getComputedStyle(e).borderTopLeftRadius+getComputedStyle(e).paddingTop),
      'Sidebar styling':()=>q(chat,e=>getComputedStyle(e).borderLeftWidth),
    };
    // The menu sample stands for Round menus and dialogs while a Chat setting is in use (focus there first).
    await sw(p,'Rounded messages').focus();await p.waitForTimeout(100);A.equal(await p.locator('#rt-preview .rt-menu-sample').count(),1,'menu sample while a Chat setting is in use');
    for(const [name,read] of Object.entries(probes)){await sw(p,name).focus();await p.waitForTimeout(60);const before=await read();await sw(p,name).click();await p.waitForTimeout(150);
      const after=await read();A.notDeepEqual(after,before,name+': '+JSON.stringify(before));await discard(p);}
    // Wrap code: off, the natural long line scrolls sideways; on, it wraps and the card grows.
    const code=()=>q('#rt-v9-code',e=>({over:e.scrollWidth>e.clientWidth+1,h:Math.round(e.clientHeight),ws:getComputedStyle(e).whiteSpace}));
    const off=await code();A.equal(off.over,true,'the sample line overflows at 1440');await sw(p,S.wrap).click();await p.waitForTimeout(150);const on=await code();
    A.deepEqual([on.over,on.ws],[false,'pre-wrap']);A.ok(on.h>off.h,'wrapped card is taller');
    // Draft against Saved: holding Compare shows the saved (unwrapped) card; release shows the draft again; the scroll stays.
    // (Saved may be shorter than the draft: the browser can only keep the position up to the shorter paper's end.)
    const top=await p.locator(chat).evaluate(e=>{e.scrollTop=40;return Math.round(e.scrollTop)});const hold=p.locator('#compare');await hold.focus();await p.keyboard.down('Space');await p.waitForTimeout(150);
    A.equal((await code()).over,true,'Saved: not wrapped');A.equal(await p.locator(chat).evaluate((e,t)=>Math.round(e.scrollTop)===Math.min(t,e.scrollHeight-e.clientHeight),top),true,'scroll kept on Saved');
    await p.keyboard.up('Space');await p.waitForTimeout(150);A.equal((await code()).over,false,'Draft: wrapped');A.equal(await p.locator(chat).evaluate(e=>Math.round(e.scrollTop)),top,'scroll kept on Draft');await discard(p);

    // Ranges and presets: card geometry and paint.
    const card=()=>q('#rt-v9-code',e=>{const s=getComputedStyle(e);return [s.paddingTop,s.marginBottom,s.borderTopLeftRadius,s.borderTopWidth,s.borderTopColor,s.boxShadow].join('|')});
    for(const name of ['Padding','Outer spacing','Corner radius','Border width','Border opacity','Shadow blur','Shadow distance','Shadow opacity']){
      const r=p.getByRole('slider',{name,exact:true});await r.focus();const before=await card();await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.waitForTimeout(120);
      A.notEqual(await card(),before,name);A.equal(await r.evaluate(e=>e===document.activeElement),true,name+' keeps focus');await discard(p);}

    // Sidebar styling and Chat scrollbar, as Hermes applies them: hidden only while Sidebar styling is on and Chat scrollbar off.
    A.equal(await sw(p,S.edges).getAttribute('aria-checked'),'true');A.equal(await sw(p,S.chatsb).getAttribute('aria-checked'),'false');
    A.equal(await sysBar(p),'none','Sidebar styling on, Chat scrollbar off: no scrollbar');
    await sw(p,S.chatsb).click();await p.waitForTimeout(150);A.equal(await sysBar(p),'thin','Chat scrollbar on: shown');await discard(p);
    await sw(p,S.edges).click();await p.waitForTimeout(150);
    A.equal(await sw(p,S.chatsb).isDisabled(),true);A.equal(await sw(p,S.chatsb).getAttribute('aria-checked'),'false','not shown as on');
    A.equal(await sysBar(p),'thin','Sidebar styling off: Hermes\' own scrollbar shows (Chat scrollbar does not apply)');await discard(p);

    // Customized scrollbar, by pixel. The paper scrolls (the sample is longer than it).
    A.equal(await p.locator(chat).evaluate(e=>e.scrollHeight>e.clientHeight+20),true,'the sample overflows its paper');
    await sw(p,S.custom).click();await p.waitForTimeout(150);await p.mouse.move(2,2);await p.waitForTimeout(100);
    let px=await barPixels(p);A.equal(px.w,4,'default width');A.ok(dist(px.thumb,px.paper)<10,'On hover: no thumb at rest '+JSON.stringify(px));
    await p.locator(chat).hover();await p.waitForTimeout(120);px=await barPixels(p);A.ok(dist(px.thumb,px.paper)>15,'On hover: thumb under the pointer '+JSON.stringify(px));
    await choose(p,S,S.always);await p.mouse.move(2,2);await p.waitForTimeout(100);const always=await barPixels(p);A.ok(dist(always.thumb,always.paper)>15,'Always: thumb at rest');
    // Width (keyboard on the slider; focus and scroll position kept), opacity, radius, track.
    await p.locator(chat).evaluate(e=>{e.scrollTop=0});
    const width=p.getByRole('slider',{name:S.width,exact:true});await width.focus();await p.keyboard.press('End');await p.waitForTimeout(150);
    A.equal(await bar(p),16);A.equal(await width.evaluate(e=>e===document.activeElement),true);
    await p.keyboard.press('Home');await p.waitForTimeout(150);A.equal(await bar(p),2);await p.keyboard.press('End');await p.waitForTimeout(150);
    await p.locator(chat).evaluate(e=>{e.scrollTop=0});await p.mouse.move(2,2);
    const op=p.getByRole('slider',{name:S.opacity,exact:true});await op.focus();const o1=await barPixels(p);await p.keyboard.press('End');await p.waitForTimeout(150);const o2=await barPixels(p);
    A.ok(dist(o1.thumb,o2.thumb)>15,'opacity changes the thumb '+JSON.stringify([o1.thumb,o2.thumb]));
    const rad=p.getByRole('slider',{name:S.radius,exact:true});await rad.focus();await p.keyboard.press('Home');await p.waitForTimeout(150);const r0=await barPixels(p);await p.keyboard.press('End');await p.waitForTimeout(150);const r1=await barPixels(p);
    A.ok(dist(r0.corner,r1.corner)>15,'radius rounds the thumb corner '+JSON.stringify([r0.corner,r1.corner]));
    const t0=await barPixels(p);await sw(p,S.track).click();await p.waitForTimeout(150);const t1=await barPixels(p);A.ok(dist(t0.track,t1.track)>8,'Show track paints the track '+JSON.stringify([t0.track,t1.track]));
    // On scroll: no thumb at rest; a scroll shows it; it fades after the pause.
    await choose(p,S,S.scroll);await p.mouse.move(2,2);await p.waitForTimeout(100);let s=await barPixels(p);A.ok(dist(s.thumb,s.paper)<10||dist(s.thumb,s.track)<10,'On scroll: none at rest');
    await p.locator(chat).evaluate(e=>{e.scrollTop=40;e.dispatchEvent(new Event('scroll'))});await p.waitForTimeout(80);await p.locator(chat).evaluate(e=>{e.scrollTop=0});await p.waitForTimeout(60);
    s=await barPixels(p);A.ok(dist(s.thumb,s.track)>15,'On scroll: shown while scrolling '+JSON.stringify(s));
    await p.waitForTimeout(900);s=await barPixels(p);A.ok(dist(s.thumb,s.track)<10,'On scroll: gone after the pause');
    await discard(p);
  }finally{await close();}
});

test('V6.13 Sidebar tab: every control changes the sidebar sample (EN, wide)',{skip},async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(hdist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await setup(browser,bundle,css,'en',1440);try{
    await p.getByRole('tab',{name:'Sidebar',exact:true}).click();await p.waitForTimeout(150);
    const sig=()=>p.locator('#rt-preview').evaluate(pv=>[...pv.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [r.x,r.y,r.width,r.height,s.color,s.backgroundColor,s.borderRadius,s.display,s.fontSize].join()}).join('\n'));
    const on=async name=>{const s=sw(p,name);if(await s.getAttribute('aria-checked')!=='true'){await s.click();await p.waitForTimeout(120);}};
    await on('Customize sidebar');await openFolds(p);
    const names=['Unified sidebar','Line icons','Status colors','Section labels','Project counts','“Working” text','Filter summary','Compact device row'];
    for(const name of names){await p.waitForTimeout(60);const before=await sig();await sw(p,name).click();await p.waitForTimeout(150);
      A.notEqual(await sig(),before,name);await sw(p,name).click();await p.waitForTimeout(100);}

    const r=p.getByRole('slider',{name:'Corner radius',exact:true});const b1=await sig();await r.focus();await p.keyboard.press('End');await p.waitForTimeout(150);A.notEqual(await sig(),b1,'Corner radius');
    const b2=await sig();await p.getByRole('group',{name:'Row height'}).getByRole('radio',{name:'Compact'}).or(p.getByRole('group',{name:'Row height'}).getByRole('button',{name:'Compact'})).first().click();await p.waitForTimeout(150);A.notEqual(await sig(),b2,'Row height');
    A.equal(await p.locator('.rt-ov,.rt-view-seg').count(),0);
  }finally{await close();}
});

test('V6.13 TR, narrow: Wrap code, scrollbar width, Sidebar styling, Draft and Saved',{skip},async t=>{
  const S=L.tr,bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(hdist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const browser=await launch();t.after(()=>browser.close());
  for(const width of [700,390]){const {p,close}=await setup(browser,bundle,css,'tr',width);try{
    await p.getByRole('tab',{name:S.layout,exact:true}).click();await p.waitForTimeout(150);await openFolds(p);
    const code=()=>p.locator('#rt-v9-code').evaluate(e=>({over:e.scrollWidth>e.clientWidth+1,h:e.clientHeight}));
    const off=await code();A.equal(off.over,true,String(width));await sw(p,S.wrap).click();await p.waitForTimeout(150);const on=await code();A.ok(!on.over&&on.h>off.h,String(width));
    await p.locator('#compare').focus();await p.keyboard.down('Space');await p.waitForTimeout(120);A.equal((await code()).over,true,'Saved '+width);await p.keyboard.up('Space');await discard(p);
    A.equal(await sysBar(p),'none');await sw(p,S.edges).click();await p.waitForTimeout(120);A.equal(await sysBar(p),'thin','Hermes scrollbar with Sidebar styling off');await discard(p);
    await sw(p,S.custom).click();await p.waitForTimeout(120);const w=p.getByRole('slider',{name:S.width,exact:true});await w.focus();await p.keyboard.press('End');await p.waitForTimeout(150);A.equal(await bar(p),16,String(width));await discard(p);
  }finally{await close();}}
});

test('V6.13 Wrap code at the widest reading measure (1920, Max)',{skip},async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(hdist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await setup(browser,bundle,css,'en',1920);try{
    await p.setViewportSize({width:1920,height:1400});await p.getByRole('tab',{name:'Typography',exact:true}).click();await p.waitForTimeout(120);
    await p.getByRole('group',{name:'Reading width'}).getByText('Max',{exact:true}).click();await p.waitForTimeout(120);
    await p.getByRole('tab',{name:'Layout',exact:true}).click();await p.waitForTimeout(120);await openFolds(p);
    // A Scrollbar setting in use: the earlier turn joins the sample.
    await sw(p,'Customize scrollbar').focus();await p.waitForTimeout(150);
    A.equal(await p.locator('#rt-v9-code').evaluate(e=>e.scrollWidth>e.clientWidth+1),true,'the long line overflows even at Max');
    const fit=await p.locator(chat).evaluate(e=>[e.scrollHeight,e.clientHeight]);A.ok(fit[0]>fit[1]+20,'the sample overflows a tall paper too '+fit);
  }finally{await close();}
});

test('V6.13 Themes, Typography and Colors: each control changes the sample (EN, wide)',{skip},async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(hdist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await setup(browser,bundle,css,'en',1440);try{
    const sig=()=>p.locator('#rt-preview').evaluate(pv=>[pv.getAttribute('style'),...[...pv.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [r.x,r.y,r.width,r.height,s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.lineHeight,s.fontVariantLigatures,s.maxWidth,s.marginTop].join()})].join('\n'));
    const changed=async(name,act)=>{const before=await sig();await act();await p.waitForTimeout(150);A.notEqual(await sig(),before,name);await discard(p);};
    // Themes
    await changed('Light mode',()=>p.locator('.rt-mode-seg button').nth(1).click());
    await changed('Beacon card',()=>p.locator('.rt-tile[aria-label="Beacon"]').click());
    // Typography (the Code fold opened)
    await p.getByRole('tab',{name:'Typography',exact:true}).click();await p.waitForTimeout(120);await openFolds(p);
    for(const name of ['Text size','Line height','Paragraph gap','Code size'])await changed(name,async()=>{await p.getByRole('slider',{name,exact:true}).focus();await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');});
    await changed('Reading width',()=>p.getByRole('group',{name:'Reading width'}).getByText('55ch',{exact:true}).click());
    await changed('Ligatures',()=>sw(p,'Ligatures').click());
    for(const [id,font] of [['#rt-font-bodyFont','Georgia'],['#rt-font-codeFont','Courier New']])await changed(id,async()=>{await p.locator(id).fill(font);await p.keyboard.press('Enter');});
    // Colors: Code colors, and one role through its editor.
    await p.getByRole('tab',{name:'Colors',exact:true}).click();await p.waitForTimeout(120);
    await changed('Code colors',()=>p.getByRole('group',{name:'Code colors'}).getByText('Hermes',{exact:true}).click());
    await changed('Background role',async()=>{await p.locator('.role[data-role="bg"]').click();await p.waitForTimeout(120);const hex=p.locator('.hexrow input').first();await hex.fill('#3A2B4C');await p.keyboard.press('Enter');});
  }finally{await close();}
});
