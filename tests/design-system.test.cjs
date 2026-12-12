'use strict';
// The panel's shared design system, measured with Hermes' real UI components under Hermes' real compiled stylesheet
// (read from the installed app's dist folder) in the redesigned shell: data-shell=portal, inside a data-page-surface.
// Portal restyles SDK controls on a page with rules that outrank the panel's scoped ones, so sizes are checked here, not in the mock shell.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{host,launch}=require('./polish-visual-host.cjs');
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));

function measure(){
  const p=document.querySelector('.rt-panel'),cs=getComputedStyle,box=e=>e.getBoundingClientRect(),near=(a,b)=>Math.abs(a-b)<=1;
  const seen=s=>[...p.querySelectorAll(s)].filter(e=>box(e).height>0),body=p.querySelector('.rt-body'),side=p.querySelector('.rt-side'),foot=p.querySelector('.rt-foot');
  const tabs=seen('[role=tab]'),head=p.querySelector('.rt-category-head'),h2=head.querySelector('h2'),save=foot.querySelector('.primary');
  return {
    top:[...p.querySelector(':scope>header').children].filter(e=>box(e).height>0).map(e=>e.className||e.tagName),
    // V6.12: the signature is shown only while no status is visible; a visible status (e.g. 'Unsaved changes') takes its place on the left edge.
    signature:[!!p.querySelector(':scope>header .rt-byline'),foot.querySelector(':scope>.rt-byline')?.textContent??null,foot.querySelector('.rt-byline')?cs(foot.querySelector('.rt-byline')).fontSize:null],
    status:(e=>[e.textContent,e.classList.contains('rt-visually-hidden'),box(e).width>1])(foot.querySelector('.rt-status')),
    tabsLeft:near(box(tabs[0]).left,box(p).left),tabsTight:tabs.every(t=>near(box(t).width,box(t.querySelector('.rt-tab-label')).width)),tabGaps:tabs.slice(1).map((t,i)=>Math.round(box(t).left-box(tabs[i]).right)),
    tabFont:cs(tabs[0]).fontSize+'/'+cs(tabs[0]).fontWeight,
    heading:[h2.textContent,box(h2).width<=1&&box(h2).height<=1,body.getAttribute('aria-labelledby')],
    rows:[...new Set(seen('.rt-body .setting:not(:has(.rt-setting-hint)),.rt-body .range').map(e=>box(e).height))],
    segments:[...new Set(seen('.rt-body .rt-sdk-segment').map(e=>box(e).height))],options:[...new Set(seen('.rt-body .rt-sdk-segment button').map(e=>box(e).height+' '+cs(e).fontSize+'/'+cs(e).fontWeight))],
    fields:[...new Set(seen('.rt-body .numeric>*,.rt-body .font-name').map(e=>box(e).height+' '+cs(e).fontSize+'/'+cs(e).fontWeight))],
    iconBoxes:[...new Set(seen('.rt-icon-button').filter(e=>!e.closest('#rt-preview,.rt-mode-seg')).map(e=>box(e).width+'x'+box(e).height))],
    // V6.4: the selected theme card's check mark (.rt-check) is a 14px glyph inside the swatch, not a control icon.
    // V6.11.2: the Appearance mode options carry a 14px outline glyph (measured in v6-shell.test.cjs), not a 16px control icon.
    icons:[...new Set(seen('.rt-ic').filter(e=>!e.closest('#rt-preview,.rt-check,.rt-mode-seg')).map(e=>box(e).width))].sort(),
    // V6.11.2: on Themes the mode control ends with the cards (shared edges for Appearance, My themes and the cards).
    modeEnd:p.querySelector('.rt-category-head>.rt-mode-seg')&&Math.round(box(p.querySelector('.rt-tiles')).right-box(p.querySelector('.rt-mode-seg')).right),
    check:[...new Set(seen('.rt-check svg').map(e=>box(e).width))],
    labels:[...new Set(seen('.rt-body .sectionhead').map(e=>cs(e).fontSize+'/'+cs(e).fontWeight+' '+cs(e).textTransform))],
    hints:[...new Set(seen('.rt-body :is(.rt-hint,.rt-setting-hint,.font-status)').filter(e=>box(e).width>1).map(e=>cs(e).fontSize))],
    actions:seen('.rt-actions button').map(e=>[e.textContent,e.disabled,box(e).height,cs(e).borderTopLeftRadius,cs(e).opacity,cs(e).backgroundColor,cs(e).fontSize+'/'+cs(e).fontWeight]),
    footer:[cs(foot).borderTopWidth,near(box(foot).bottom,box(side).bottom),box(body).bottom<=box(foot).top+1,cs(body).maskImage,cs(body).overflowY,parseFloat(cs(body).paddingBottom)],
    // One left edge (Hermes' page title = the panel's edge) and one right edge per column.
    left:[box(tabs[0]).left,box(seen('.rt-body>*')[0]).left,box(foot.querySelector('.rt-byline')||foot.querySelector('.rt-status')).left].map(x=>Math.round(x-box(p).left)),
    // The settings column keeps 16px to the hairline between the columns (the hairline is the column's own end border).
    firstRow:Math.round(box(seen('.rt-mode-label,.rt-category-title,.rt-body .setting,.rt-body summary')[0]).top-box(p.querySelector('.rt-preview-bar')).top),
    rightSettings:[(head.matches('.rt-head-folded,.rt-tools>.rt-category-head')?box(seen('.rt-body>*')[0]):box(head.lastElementChild)).right,box(seen('.rt-body>*')[0]).right,box(save).right].map(x=>Math.round(box(side).right-parseFloat(cs(side).borderRightWidth)-x)),
    rightPreview:[box(p.querySelector('.rt-tools')).right,box(p.querySelector('#compare')).right,box(p.querySelector('#rt-preview')).right].map(x=>Math.round(box(p).right-x)),
    level:(head.closest('.rt-tools')?near(box(head).top,box(p.querySelector('.rt-tools')).top):near(box(head).top,box(p.querySelector('.rt-preview-bar')).top))&&near(box(body).top+parseFloat(cs(body).paddingTop),box(p.querySelector(head.matches('.rt-head-folded,.rt-tools>.rt-category-head')?'.rt-preview-bar':'#rt-preview')).top),
    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
}

test('design system in the redesigned shell: one top row, one edge per side, 32px rows, 28px controls, 13px control text, neutral disabled Save',{skip:!sheet&&'Hermes desktop dist stylesheet not found'},async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const open=host(bundle,true),browser=await launch();t.after(()=>browser.close());
  for(const scheme of ['dark','light'])await t.test(scheme,async()=>{
    const {p,close}=await open(browser,{scheme});try{
      await p.evaluate(({css,scheme})=>{const s=document.createElement('style');s.textContent=css;document.head.prepend(s);const r=document.documentElement;r.dataset.shell='portal';r.classList.toggle('dark',scheme==='dark');document.body.setAttribute('data-page-surface','');document.body.style.padding='24px 40px'},{css,scheme});
      await p.setViewportSize({width:1440,height:1000});await p.waitForTimeout(500);
      const tab=n=>p.getByRole('tab',{name:n,exact:true}).click().then(()=>p.waitForTimeout(150));
      const clean=await p.evaluate(measure);
      assert.deepEqual(clean.top,['tabs rt-tabs','rt-tools'],'top row: tabs, then the tools; no second strip');
      assert.deepEqual(clean.signature,[false,'Designed by Kamikodo','11px']);
      assert.deepEqual(clean.status,['',true,false],'clean: no visible status beside the signature');
      assert.ok(clean.tabsLeft&&clean.tabsTight&&clean.tabGaps.every(g=>g===16)&&clean.tabFont==='13px/500',JSON.stringify(clean));
      assert.deepEqual(clean.heading,['Themes',true,'rt-tab-Themes'],'the category heading stays for assistive technology, unseen');
      // Nothing changed yet: Discard and Save are off, full opacity, and Save is not the accent fill.
      const [discard,save]=clean.actions;assert.ok(discard[1]&&save[1]&&save[4]==='1'&&discard[4]==='1',JSON.stringify(clean.actions));
      await tab('Typography');await p.locator('.rt-body input[type=range]').first().focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);
      const type=await p.evaluate(measure),[,on]=type.actions;
      // V6.12: a dirty draft replaces the signature with a visible 'Unsaved changes' status on the same left edge.
      assert.deepEqual(type.signature,[false,null,null],'dirty draft: no signature');
      assert.deepEqual(type.status,['Unsaved changes',false,true],'dirty draft: visible Unsaved changes');
      assert.ok(!on[1]&&on[5]!==save[5],'enabled Save takes the accent fill; disabled Save had a different, neutral one: '+JSON.stringify([save,on]));
      assert.ok(type.actions.every(a=>a[2]===28&&a[3]==='6px'&&a[6]==='13px/500')&&save[2]===28&&save[3]==='6px',JSON.stringify(type.actions));
      assert.deepEqual(type.rows,[32]);assert.deepEqual(type.segments,[28]);assert.deepEqual(type.options,['24 13px/500']);
      assert.ok(type.fields.length&&type.fields.every(f=>f==='28 13px/500'),JSON.stringify(type.fields));
      assert.deepEqual(type.hints,['12px']);
      assert.deepEqual(type.footer,['1px',true,true,'none','auto',16],'fixed footer under the scrolling settings: a hairline, no fade mask');
      await tab('Sidebar');const sw=p.getByRole('switch',{name:'Customize sidebar',exact:true});if(await sw.getAttribute('aria-checked')!=='true')await sw.click();await p.waitForTimeout(150);
      const bar=await p.evaluate(measure);
      assert.deepEqual(bar.rows,[32]);assert.deepEqual(bar.segments,[28]);assert.deepEqual(bar.hints,['12px']);
      // Sidebar uses fold summaries in place of duplicate headings.
      // Checked after the geometry sweep below so a heading-size regression does not hide the edge checks.
      const sidebarLabels=bar.labels;
      for(const n of ['Themes','Typography','Colors','Layout','Sidebar']){
        await tab(n);const g=await p.evaluate(measure),msg=n+' '+JSON.stringify(g);
        assert.ok(Math.abs(g.firstRow)<=4,msg);assert.deepEqual(g.left,[0,0,0],msg);assert.deepEqual(g.rightSettings,[16,16,16],msg);if(n==='Themes')assert.equal(g.modeEnd,0,msg);if(n==='Sidebar'){
          assert.deepEqual(g.rightPreview.filter((_,i)=>i!==1),[0,0],msg);
          assert.ok(await p.locator('#compare').evaluate(el=>Math.abs(el.getBoundingClientRect().right-document.querySelector('#rt-preview>:is(.rt-native-columns,.rt-sb)').getBoundingClientRect().right)<=1),msg);
        }else assert.deepEqual(g.rightPreview,[0,0,0],msg);
        assert.deepEqual(g.iconBoxes,['28x28'],msg);if(n==='Themes')assert.deepEqual(g.check,[14],msg);
assert.ok(g.icons.every(s=>s===16||s===12),msg);assert.ok(g.level&&g.overflow===0,msg);
      }
      await tab('Layout');
      const row=p.locator('#layout-chat .setting').first(),fill=()=>row.evaluate(e=>getComputedStyle(e).backgroundColor);
      await p.mouse.move(1,1);const plain=await fill();await row.hover();
      const hover=await fill();assert.notEqual(hover,plain,'pointer highlights the whole row');
      await p.mouse.move(1,1);assert.equal(await fill(),plain);
      await row.locator('[role=switch]').focus();await p.keyboard.press('Tab');await p.keyboard.press('Shift+Tab');
      assert.equal(await row.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
      await p.locator('#layout-chat .setting').nth(1).hover();assert.equal(await fill(),plain,'focus leaves the hover fill on a single row');
      assert.equal(await p.locator('.rt-category-head .rt-reset').count(),0);
      await p.locator('.rt-more').click();
      assert.equal(await p.locator('.rt-layout-reset').textContent(),'Reset layout');
      await p.keyboard.press('Escape');
      for(const [selector,label] of [['#layout-chat .rt-fold-reset','Reset chat']]){
        const control=p.locator(selector);
        assert.deepEqual(await control.evaluate(e=>[e.getAttribute('aria-label'),e.title,e.textContent,e.offsetWidth,e.offsetHeight,!!e.querySelector('svg')]),[label,label,'',28,28,true]);
      }
      await tab('Sidebar');
      // Stacked (narrow) layout: the scroll box still leaves 4px for focus rings on every side a control reaches.
      await p.setViewportSize({width:700,height:1000});await p.waitForTimeout(300);
      const pad=await p.evaluate(()=>{const b=document.querySelector('.rt-panel .rt-body'),s=getComputedStyle(b),r=b.getBoundingClientRect(),c=b.firstElementChild.getBoundingClientRect();return [s.paddingTop,s.paddingRight,s.paddingLeft,Math.round(c.left-r.left),Math.round(r.right-c.right)>=4,document.documentElement.scrollWidth-document.documentElement.clientWidth]});
      assert.deepEqual(pad,['4px','7px','7px',7,true,0]);
      assert.deepEqual(sidebarLabels,[],'Sidebar has no redundant headings');
    }finally{await close()}
  });
});
