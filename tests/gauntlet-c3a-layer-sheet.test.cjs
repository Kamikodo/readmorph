'use strict';
// The text-role layer moved out of each theme's customCSS into one sheet of the plugin (theme-css textLayerCSS): the page must look the same.
// Computed style of every element (every property, plus ::marker and ::selection) is compared with the bundle at a base tag (default gauntlet-kabul-2)
// in real Chrome (offline fixture host of tests/bench): Calm and Graphite in light and dark, Hermes' own theme, Readmorph off with its theme still
// on screen, a changed saved look with see-through colors, and the sample chat in the settings panel's preview. Only the --rt-yr-* vars the themes now set may differ.
// The panel's own interface (header, navigation, controls, footer, the preview frame) is redesigned on its own and is not compared: inside .rt-panel only
// the sample chat's content is, without its box sizes, and elements that contain the panel are compared without their sizes.
// RT_LAYER_BASE=<git ref> picks another base. Skipped when the base ref or the Chrome/Playwright runtime is missing.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),base=process.env.RT_LAYER_BASE||'gauntlet-kabul-2';
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});
let lib,baseBundle,skip=false;
try{lib=require('./bench/lib.cjs');baseBundle=git('show',`${base}:desktop/plugin.js`);}catch(e){skip=`needs ${base} and the bench runtime: ${String(e.message).split('\n')[0]}`;}

// Every element the text-role rules reach: headings, bold, a bold-only line, links (also around a heading and code), inline code, lists, a table.
const rich=`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="r1"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">
<h1>Title</h1><h2>Second</h2><h3>Third <code>code</code></h3><p><strong>Bold line</strong></p><p>Text with <strong>bold</strong>, <b>b</b>, <code>inline</code> and <a href="#x">a link <code>c</code></a>.</p>
<ul><li>one <strong>two</strong></li><li><a href="#y"><strong>linked bold</strong></a></li></ul><ol><li>first</li><li>second</li></ol>
<div class="aui-md-table"><table><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody><tr><td>a</td><td>1</td></tr><tr><td>b</td><td>2</td></tr></tbody></table></div>
<pre><code>not inline</code></pre></div></div></div>
<div data-slot="aui_user-message-root"><div data-slot="aui_user-bubble-actions"><div data-context-menu-skip><button type="button" class="composer-human-message"><div data-slot="aui_user-message-text"><span data-slot="aui_user-inline-text">User <strong>bold</strong> <code>code</code></span></div></button></div></div></div>`;

// In the page: one string per element, every computed property but the --rt-yr-* vars, then ::marker (list items) and ::selection.
function snapInPage(name){
  // Sorted: Chrome lists custom properties in no fixed order.
  const line=(cs,sized=true,vars=true)=>{const n=[];for(let i=0;i<cs.length;i++)if(!cs[i].startsWith(vars?'--rt-yr-':'--')&&(sized||!/^(block-size|height|inline-size|width|perspective-origin|transform-origin)$/.test(cs[i])))n.push(cs[i]);return n.sort().map(p=>p+':'+cs.getPropertyValue(p)).join(';')};
  // Panel chrome is skipped; the sample chat inside it keeps every property but its box sizes, which follow the panel's layout, and the custom properties it inherits from the panel's tokens (both bundles alike; the colors they resolve to are still compared).
  const out=[];for(const el of document.querySelectorAll('body *')){const sample=el.closest('#rt-preview .rt-chat');if(el.closest('.rt-panel')&&!sample)continue;const sized=!(sample||el.querySelector('.rt-panel'));let s=el.tagName+'|'+line(getComputedStyle(el),sized,!sample);
    if(el.tagName==='LI')s+='|marker|'+line(getComputedStyle(el,'::marker'),sized,!sample);s+='|selection|'+line(getComputedStyle(el,'::selection'),sized,!sample);out.push(s);}
  (window.__snaps??={})[name]=out;
  let h=0x811c9dc5;const hashes=out.map(s=>{h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h});
  return {hashes,html:document.documentElement.dataset.hermesTheme,dark:document.documentElement.classList.contains('dark')};
}

// Hermes' styles.css as far as layer order goes: Tailwind declares its layers first and some utilities are !important; an unlayered !important rule too.
// A layered !important rule beats an unlayered one and an earlier layer beats a later one, so where the plugin's layer first appears decides who wins.
const HOST_LAYERS=`@layer theme, base, components, utilities;
@layer utilities { .tw-imp { color: rgb(1, 2, 3) !important; background: rgb(4, 5, 6) !important; } }
@layer base { th, strong { color: rgb(7, 8, 9) !important; } }
h3, b, li::marker { color: rgb(10, 11, 12) !important; }`;
const hostMarks=`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="r2"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">
<h2 class="tw-imp">Utility heading</h2><p><strong class="tw-imp">utility bold</strong> and <a class="tw-imp" href="#z">utility link</a></p>
<div class="aui-md-table"><table><thead><tr><th class="tw-imp">U</th><th>V</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div></div></div></div>`;

async function run(browser,A0,bundle,chat){
  const A1={...A0,files:{...A0.files,'/plugin.js':bundle}},pg=await lib.openPage(browser,A1),snaps={};
  const ev=(f,a)=>pg.p.evaluate(f,a);
  const settle=async()=>{await ev(()=>bench.frames(3));await pg.p.waitForTimeout(80);};
  const snap=async name=>{await settle();snaps[name]=await ev(snapInPage,name);};
  const modes=async name=>{await ev(()=>document.documentElement.classList.remove('dark'));await snap(name+' light');
    await ev(()=>document.documentElement.classList.add('dark'));await snap(name+' dark');await ev(()=>document.documentElement.classList.remove('dark'));};
  const theme=n=>ev(n=>qa.sdk.requestTheme(n),n);
  // A new register() on the same page and storage, as Hermes does after a disable or a reload; the fixture keeps its theme list.
  const reregister=async()=>{await ev(()=>{if(bench.cur)bench.cur.dispose();else qa.dispose();bench.cur=bench.makeCtx();bench.plugin.register(bench.cur);});await settle();};
  try{
    await ev(css=>{const s=document.createElement('style');s.textContent=css;document.head.prepend(s);},HOST_LAYERS);
    await ev(()=>bench.load(true));
    await pg.p.waitForFunction(()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'));
    await ev(()=>qa.openChat('A',1));await ev(h=>bench.mountLong(h),chat.html+rich+hostMarks);
    await modes('calm');
    // Hermes appends its customCSS <style> when a theme with one is first painted, so after the plugin's own sheets: that order too.
    await ev(()=>{const t=[...document.querySelectorAll('style')].find(s=>s.textContent.startsWith('@scope (:root[data-hermes-theme='));document.head.append(t);});await modes('calm, customCSS last');
    await theme('okuma-temasi-grafit');await modes('graphite');
    await theme('nous');await modes('hermes');
    // Readmorph off while its theme stays on screen.
    await theme('okuma-temasi-a');await ev(()=>qa.ctx.storage.set('etkin',false));await reregister();await theme('okuma-temasi-a');await modes('off with calm');
    // A changed saved look: other role colors and see-through table stripe and highlight colors, another selection color.
    // The applied look is stored in localStorage (look-store createAppearanceStorage), as {version:1,value}.
    await ev(()=>{const key='readmorph.appearance.v1.uygulanan',rec=JSON.parse(localStorage.getItem(key)),u=rec.value;qa.ctx.storage.set('etkin',true);
      u.builtIn=false;for(const side of ['light','dark']){const p=u.draft[side];p.textRoles={...p.textRoles,heading:side==='light'?'#7A1F5C':'#F2A0D0',link:side==='light'?'#1F4F7A':'#9FCFFF'};
        p.tableStripe=side==='light'?'#33669926':'#99CCFF33';p.selection=side==='light'?'#3366CC':'#88AAFF';p.highlight=side==='light'?'#FFCC0055':'#AA880077';}
      localStorage.setItem(key,JSON.stringify(rec));});
    await reregister();await theme('okuma-temasi-a');
    const css=await ev(()=>[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n'));
    A.ok(/#7A1F5C/i.test(css)&&/#33669926/i.test(css),'the changed look is on the page');
    await modes('changed look');
    // The settings panel with its preview, over the applied theme.
    await ev(()=>qa.settingsPage());await pg.p.waitForFunction(()=>{const el=document.querySelector('.rt-panel:not([inert])');return el&&el.getBoundingClientRect().width>0;});
    await pg.p.waitForTimeout(400);await modes('panel');
    if(pg.issues.length)throw Error('page issues: '+pg.issues.slice(0,3).join(' | '));
    return {pg,snaps};
  }catch(e){await pg.close();throw e;}
}

// Keep the historical migration check intact and isolate the same change on today's layout.
// Later releases intentionally changed chat spacing. A cross-version height difference is
// not evidence that moving the text layer changes appearance.
function inlineControl(bundle){
  const declaration="textCSS(root, d.codeColors===false?{...p,codeColors:false}:p, fixed, wholeApp)";
  const registration=/^ +if\(globalThis\.document\?\.head\)\{const sheet=globalThis\.document\.createElement\('style'\);sheet\.id=nameOf\('yazi-katmani'\);[^\n]+$/gm;
  A.equal(bundle.split(declaration).length,2);
  A.equal(bundle.match(registration)?.length,1);
  // The existing preview path emits literal role colors and both layers inline.
  return bundle.replace(declaration,declaration.replace('wholeApp','false')).replace(registration,'');
}

for(const historical of [false,true])test(historical?`text-role migration: ${base} to gauntlet-kabul-3`:'current text-role sheet matches inline layers for every computed property',
  {skip:historical?skip:!lib,timeout:300000},async()=>{
  const now=historical?git('show','gauntlet-kabul-3:desktop/plugin.js'):execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8'});
  const reference=historical?baseBundle:inlineControl(now);
  const A0=lib.assets(),chat=lib.longChat(40),browser=await lib.launch();
  let before,after;
  try{
    before=await run(browser,A0,reference,chat);after=await run(browser,A0,now,chat);
    // Non-vacuous: the new bundle keeps its layer in its own sheet, none in the theme's customCSS; the base had it in the customCSS.
    const sheets=pg=>pg.p.evaluate(()=>[...document.querySelectorAll('style')].map(s=>({id:s.id,layer:(s.textContent.match(/@layer okuma-yazi-renkleri/g)||[]).length,theme:s.textContent.startsWith('@scope (:root[data-hermes-theme=')})));
    const b=await sheets(before.pg),n=await sheets(after.pg);
    A.ok(b.some(s=>s.theme&&s.layer===4),'base: layer blocks in the theme customCSS');
    A.ok(n.some(s=>s.theme&&s.layer===0)&&n.some(s=>s.id==='okuma-temasi-yazi-katmani'&&s.layer===4),'now: no layer in the customCSS, four blocks in the plugin sheet');
    A.deepEqual(Object.keys(after.snaps),Object.keys(before.snaps));
    for(const k of Object.keys(before.snaps)){
      const x=before.snaps[k],y=after.snaps[k];
      A.equal(y.html,x.html,`${k}: theme`);A.equal(y.hashes.length,x.hashes.length,`${k}: element count`);
      const i=x.hashes.findIndex((h,j)=>h!==y.hashes[j]);
      if(i>=0){const get=pg=>pg.p.evaluate(([k,i])=>window.__snaps[k][i],[k,i]),s0=await get(before.pg),s1=await get(after.pg);let c=0;while(s0[c]===s1[c])c++;
        A.fail(`${k}: element ${i} differs: base …${s0.slice(Math.max(0,c-160),c+120)}… now …${s1.slice(Math.max(0,c-160),c+120)}…`);}
    }
  }finally{await before?.pg.close();await after?.pg.close();await browser.close();}
});
