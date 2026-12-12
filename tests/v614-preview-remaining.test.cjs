'use strict';
// V6.14: the remaining preview controls make a real, measured difference in the sample (#rt-preview), in the isolated fixture with
// Hermes' own components and compiled stylesheet: every Colors role through its editor, Shape Border color, the scrollbar Thumb and
// Track colors by pixel, the Codex style switch (only for a look that has it), and the Content spacing, Density and Corners presets.
// A role that only rewrites a custom property no painted element reads is reported as such (paint unchanged).
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{host,launch}=require('./polish-visual-host.cjs'),{readPNG,dist}=require('./png-pixels.cjs');
const hdist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(hdist)&&fs.readdirSync(hdist).find(f=>/^main-.*\.css$/.test(f));
const skip=!sheet&&'Hermes desktop dist stylesheet not found';

async function setup(browser,bundle,css,lang,width){
  const open=host(bundle,true),{p,close}=await open(browser,{lang,scheme:'dark',width});
  await p.evaluate(({css})=>{const s=document.createElement('style');s.textContent=css;document.head.prepend(s);const r=document.documentElement;r.dataset.shell='portal';r.classList.add('dark');document.body.setAttribute('data-page-surface','')},{css});
  await p.setViewportSize({width,height:1000});await p.waitForTimeout(250);
  await p.locator('.rt-tile[aria-label="Calm"]').click();await p.locator('.rt-foot .primary').click();await p.waitForTimeout(350);
  return {p,close};
}
const openFolds=async p=>{for(let k=0;k<3;k++){const n=await p.evaluate(()=>{const c=[...document.querySelectorAll('.pane.active details:not([open]) > summary')];c.forEach(s=>s.click());return c.length});if(!n)break;await p.waitForTimeout(80);}};
const sw=(p,name)=>p.getByRole('switch',{name,exact:true});
const discard=async p=>{const d=p.locator('.rt-foot .rt-discard');if(await d.isEnabled()){await d.click();await p.waitForTimeout(150);}await openFolds(p);};
const chat='#rt-preview > .rt-chat';
// The sample's signature: paint (every element's box and colors, borders, shadow, outline, svg fill/stroke, and ::before/::after
// paint) apart from the custom properties and style attribute on #rt-preview, so a variable nobody reads is told apart.
const sig=p=>p.locator('#rt-preview').evaluate(pv=>{
  const props=['color','backgroundColor','backgroundImage','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderTopWidth','borderBottomWidth','borderLeftWidth','borderRightWidth','borderTopLeftRadius','boxShadow','outlineColor','outlineStyle','outlineWidth','fill','stroke','textDecorationColor','paddingTop','paddingLeft','marginBottom','marginTop','opacity'];
  const one=(s)=>props.map(k=>s[k]).join(',');
  const paint=[pv,...pv.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    return [e.tagName+'.'+(e.getAttribute('class')||e.id||'').replace(/ /g,'.'),r.x,r.y,r.width,r.height,one(s),one(getComputedStyle(e,'::before')),one(getComputedStyle(e,'::after')),one(getComputedStyle(e,'::selection'))].join('|')}).join('\n');
  const s=getComputedStyle(pv),vars=[pv.getAttribute('style'),...[...s].filter(k=>k.startsWith('--')).map(k=>k+':'+s.getPropertyValue(k))].join(';');
  return {paint,vars};});
// Which lines of the paint signature differ (for the report).
const delta=(a,b)=>{const x=a.paint.split('\n'),y=b.paint.split('\n');const out=[];for(let i=0;i<Math.max(x.length,y.length);i++)if(x[i]!==y[i])out.push((y[i]||'').split('|')[0]);return [...new Set(out)];};
const varDelta=(a,b)=>{const m=s=>new Map(s.vars.split(';').map(x=>[x.split(':')[0].trim(),x.slice(x.indexOf(':')+1).trim()]));const x=m(a),y=m(b);return [...new Set([...x.keys(),...y.keys()])].filter(k=>x.get(k)!==y.get(k));};
const bar=p=>p.locator(chat).evaluate(e=>{const s=getComputedStyle(e);return e.offsetWidth-e.clientWidth-parseFloat(s.borderLeftWidth)-parseFloat(s.borderRightWidth)});
async function barPixels(p){await p.locator(chat).evaluate(e=>{e.scrollTop=0});const w=await bar(p),[sh,ch]=await p.locator(chat).evaluate(e=>[e.scrollHeight,e.clientHeight]);
  const png=readPNG(await p.locator(chat).screenshot()),x=png.width-1-Math.floor(w/2),end=Math.floor(ch*ch/sh);
  return {w,thumb:png.at(x,Math.floor(end/2)),track:png.at(x,Math.min(png.height-3,end+Math.floor((png.height-end)/2))),paper:png.at(png.width-w-8,Math.floor(end/2))};}
// A color control (ui.color): its trigger opens the editor; the HEX field takes a #RRGGBB and Enter; Escape closes it.
async function setColor(p,label,hexValue){await p.getByRole('button',{name:label,exact:true}).click();await p.waitForTimeout(120);
  const f=p.locator('.rt-color-layer').getByRole('textbox',{name:'HEX color'});await f.fill(hexValue);await p.keyboard.press('Enter');await p.waitForTimeout(150);
  await p.keyboard.press('Escape');await p.waitForTimeout(100);}
const palette=['#FF2E88','#13C2A3','#F5D90A','#6B4CFF','#FF7A00','#00A3FF','#C21D1D','#2EE86B','#8C5A2B','#E0E0FF','#102030','#FF00FF','#00FFFF','#7FFF00','#B0007F'];

test('V6.14 remaining preview controls (EN, wide)',{skip},async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(hdist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  // One browser and one page for every case (the fixture closes before the browser).
  const browser=await launch({scrollbars:true}),{p,close}=await setup(browser,bundle,css,'en',1440);t.after(async()=>{await close();await browser.close();});

  // (1) Every Colors role: open it, a distinct HEX + Enter, the painted sample changes (not only a variable), back, Discard.
  await p.getByRole('tab',{name:'Colors',exact:true}).click();await p.waitForTimeout(150);
  const roles=await p.locator('.role[data-role]').evaluateAll(b=>b.map(e=>e.dataset.role));
  A.ok(roles.length>=15,'roles: '+roles);
  for(const [i,role] of roles.entries())await t.test('Colors role '+role,async()=>{
    try{await p.locator(`.role[data-role="${role}"]`).click();await p.waitForTimeout(150);
      const hexField=p.locator('.hexrow input').first(),was=(await hexField.inputValue()).toUpperCase();
      const value=palette.find((c,k)=>k>=i%palette.length&&c!==was)??palette.find(c=>c!==was);
      const before=await sig(p);await hexField.fill(value);await p.keyboard.press('Enter');await p.waitForTimeout(150);
      A.equal((await hexField.inputValue()).toUpperCase(),value,'the editor took the value');const after=await sig(p);
      const painted=delta(before,after),vars=varDelta(before,after);
      t.diagnostic(`role ${role} ${was}->${value}: painted=${JSON.stringify(painted.slice(0,6))} (${painted.length}) vars=${JSON.stringify(vars)}`);
      A.ok(vars.length||painted.length,role+': nothing in the sample changed');
      A.ok(painted.length>0,role+': only custom properties changed, no painted element: '+JSON.stringify(vars));
    }finally{if(await p.locator('#closePicker').count()){await p.locator('#closePicker').click();await p.waitForTimeout(100);}await discard(p);}});

  // (2) Shape Border color (Border width > 0) and the scrollbar Thumb and Track colors, by pixel.
  await p.getByRole('tab',{name:'Layout',exact:true}).click();await p.waitForTimeout(150);await openFolds(p);
  await t.test('Layout > Shape Border color',async()=>{
    try{const card=()=>p.locator('#rt-v9-code').evaluate(e=>{const s=getComputedStyle(e);return {w:s.borderTopWidth,c:s.borderTopColor}});
      const w=p.getByRole('slider',{name:'Border width',exact:true});await w.focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(150);
      const b=await card();A.notEqual(b.w,'0px','border width > 0');const s0=await sig(p);
      await setColor(p,'Border color','#FF2E88');await openFolds(p);const a=await card(),s1=await sig(p);
      t.diagnostic('Border color: '+JSON.stringify([b,a])+' painted: '+JSON.stringify(delta(s0,s1)));
      A.notEqual(a.c,b.c,'border color painted');A.match(a.c,/rgba?\(255, 46, 136/);
    }finally{await discard(p);}});
  await t.test('Layout > Scrollbar Thumb color and Track color (pixels)',async()=>{
    try{await sw(p,'Customize scrollbar').click();await p.waitForTimeout(150);await openFolds(p);
      await p.getByRole('combobox',{name:'Visibility'}).click();await p.getByRole('option',{name:'Always',exact:true}).click();await p.waitForTimeout(150);
      await sw(p,'Show track').click();await p.waitForTimeout(150);
      const op=p.getByRole('slider',{name:'Thumb opacity',exact:true});await op.focus();await p.keyboard.press('End');await p.waitForTimeout(120);
      const w=p.getByRole('slider',{name:'Scrollbar width',exact:true});await w.focus();await p.keyboard.press('End');await p.waitForTimeout(120);
      await p.mouse.move(2,2);const b=await barPixels(p);
      await setColor(p,'Thumb color','#FF0000');await p.mouse.move(2,2);await p.waitForTimeout(100);const t1=await barPixels(p);
      await setColor(p,'Track color','#00FF00');await p.mouse.move(2,2);await p.waitForTimeout(100);const t2=await barPixels(p);
      t.diagnostic('scrollbar px: '+JSON.stringify({before:b,thumb:t1,track:t2}));
      A.ok(dist(b.thumb,t1.thumb)>40,'thumb color repaints the thumb');A.ok(t1.thumb[0]>200&&t1.thumb[1]<60,'thumb is red '+t1.thumb);
      A.ok(dist(t1.track,t2.track)>40,'track color repaints the track');A.ok(t2.track[1]>200&&t2.track[0]<60,'track is green '+t2.track);
      A.ok(dist(t1.thumb,t2.thumb)<10,'thumb unchanged by the track color');
    }finally{await discard(p);}});

  // (4) Presets: each option paints a distinct sample (the option focused before the press, as the sample follows the focus).
  const presetCase=(group,options)=>t.test('Layout preset '+group,async()=>{
    try{const g=p.getByRole('group',{name:group,exact:true}),seen=new Map();
      for(const o of options){const b=g.getByText(o,{exact:true});await b.focus();await p.waitForTimeout(80);const before=await sig(p);await b.click();await p.waitForTimeout(150);
        const after=await sig(p);seen.set(o,after.paint);t.diagnostic(`${group} ${o}: painted ${JSON.stringify(delta(before,after).slice(0,6))}`);}
      for(const [i,a] of options.entries())for(const b of options.slice(i+1))A.notEqual(seen.get(a),seen.get(b),`${group}: ${a} and ${b} paint the same sample`);
    }finally{await discard(p);}});
  await presetCase('Content spacing',['Wide','Normal']);
  await presetCase('Interface density presets',['Compact','Default','Comfortable','Spacious']);
  await presetCase('Corner radius presets',['Square','Original','Soft','Rounded']);

  // (3) Codex style: absent for a look without it; a look that has it (imported from a file, as a user gets one) shows it, and toggling it
  // changes the sample.
  await t.test('Codex style switch',async()=>{
    A.equal(await sw(p,'Codex style').count(),0,'not offered to Calm');
    await p.getByRole('tab',{name:'Themes',exact:true}).click();await p.waitForTimeout(150);
    await p.locator('#saveLook').click();await p.locator('#rt-new-name').fill('Mine');await p.getByRole('button',{name:'Create',exact:true}).click();await p.waitForTimeout(300);
    const json=await p.locator('#theme-files a[download]').evaluate(a=>decodeURIComponent(a.getAttribute('href').replace(/^data:application\/json;charset=utf-8,/,'')));
    const row=JSON.parse(json);A.notEqual(row.draft.codexStyle,true);row.name='Codex look';row.draft.codexStyle=true;
    await p.locator('#theme-files input[type=file]').setInputFiles({name:'codex.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(row))});await p.waitForTimeout(200);
    await p.locator('.rt-import-review').getByRole('button',{name:'Import',exact:true}).click();await p.waitForTimeout(300);
    await p.locator('.rt-tile[aria-label="Codex look"]').click();await p.waitForTimeout(150);await p.locator('.rt-foot .primary').click();await p.waitForTimeout(350);
    await p.getByRole('tab',{name:'Layout',exact:true}).click();await p.waitForTimeout(150);await openFolds(p);
    const s=sw(p,'Codex style');A.equal(await s.count(),1,'shown for a look that has it');A.equal(await s.getAttribute('aria-checked'),'true');
    await s.focus();await p.waitForTimeout(80);const before=await sig(p);await s.click();await p.waitForTimeout(150);const after=await sig(p);
    t.diagnostic('Codex off: painted '+JSON.stringify(delta(before,after).slice(0,8))+' vars '+JSON.stringify(varDelta(before,after)));
    A.equal(await s.getAttribute('aria-checked'),'false');A.notEqual(after.paint,before.paint,'Codex style changes the sample');
    await s.click();await p.waitForTimeout(150);A.equal((await sig(p)).paint,before.paint,'back on: the same sample');
    await discard(p);
    // Turned off and saved: neither the draft nor the saved look has it, so it is no longer offered; the sample keeps the off paint.
    await s.click();await p.waitForTimeout(150);await p.locator('.rt-foot .primary').click();await p.waitForTimeout(300);await openFolds(p);
    A.equal(await sw(p,'Codex style').count(),0,'off and saved: no longer offered (the saved look no longer has it)');A.equal((await sig(p)).paint,after.paint,'saved off: the off sample');
  });
});
