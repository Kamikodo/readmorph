'use strict';
// V6.12 settings panel, in the isolated fixture (Hermes' real UI components and compiled stylesheet, redesigned shell), EN and TR,
// wide and narrow: More menu with a confirmed Restore defaults (cancel, Escape, Undo), the footer's unsaved state, Themes' 28px mode
// targets, Typography's Code fold reached by Search and the steady 110% row, Colors' palette and contrast summary, Layout's folds
// without Short answers, Sidebar menu and Layout's Compact Overview switch, and the stacked layout's document order.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{host,launch}=require('./polish-visual-host.cjs');
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));
const L={en:{more:'More actions',item:'Restore defaults…',dialog:'Restore defaults?',confirm:'Restore defaults',cancel:'Cancel',undo:'Undo',unsaved:'Unsaved changes',search:'Search settings',
  lig:'Ligatures',code:'Code',dark:'Dark',palette:'Palette',lowest:'Lowest contrast',fine:'Fine adjustments',app:'App layout',instant:'Applies immediately',overview:'Compact Overview',customize:'Customize sidebar',error:'Example error · Missing title',save:'Save',discard:'Discard',hold:'Compare',use:'Use 15.4 px',reset:'Reset typography',tabs:['Themes','Typography','Colors','Layout','Sidebar']},
 tr:{more:'Diğer işlemler',item:'Varsayılanları geri yükle…',dialog:'Varsayılanlar geri yüklensin mi?',confirm:'Varsayılanları geri yükle',cancel:'İptal',undo:'Geri al',unsaved:'Kaydedilmemiş değişiklikler',search:'Ayarlarda ara',
  lig:null,code:'Kod',dark:'Koyu',palette:'Palet',lowest:'En düşük kontrast',fine:'İnce ayarlar',app:'Uygulama yerleşimi',instant:'Hemen uygulanır',overview:'Sıkı Genel Bakış',customize:'Kenar çubuğunu özelleştir',error:'Örnek hata · Başlık eksik',save:null,discard:null,hold:'Karşılaştır',use:null,reset:null,tabs:null}};

for(const lang of ['en','tr'])test(lang+': V6.12 panel',{skip:!sheet&&'Hermes desktop dist stylesheet not found'},async t=>{
  const S=L[lang],bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const open=host(bundle,true),browser=await launch();t.after(()=>browser.close());
  const {p,close}=await open(browser,{lang,scheme:'dark'});try{
    await p.evaluate(({css})=>{const s=document.createElement('style');s.textContent=css;document.head.prepend(s);const r=document.documentElement;r.dataset.shell='portal';r.classList.add('dark');document.body.setAttribute('data-page-surface','');document.body.style.padding='24px 40px'},{css});
    await p.setViewportSize({width:1440,height:1000});await p.waitForTimeout(400);
    const tabNames=await p.locator('[role=tab]').allTextContents(),tab=i=>p.locator('[role=tab]').nth(i).click().then(()=>p.waitForTimeout(150));
    const active=()=>p.evaluate(()=>{const e=document.activeElement;return (e?.getAttribute('aria-label')||e?.textContent||'').trim()});
    const status=()=>p.locator('.rt-foot').evaluate(f=>{const s=f.querySelector('.rt-status');return [!!f.querySelector('.rt-byline'),s.classList.contains('rt-visually-hidden')?'':s.textContent]});
    const theme=()=>p.evaluate(()=>document.documentElement.dataset.hermesTheme||'');

    // Footer: the signature while clean; an unsaved draft in its place; Compare still holds.
    assert.deepEqual(await status(),[true,'']);
    await p.locator('.rt-tile[aria-label="Calm"]').click();
    assert.deepEqual(await status(),[false,S.unsaved]);
    const hold=p.locator('#compare');await hold.focus();await p.keyboard.down('Space');assert.equal(await hold.getAttribute('aria-pressed'),'true');await p.keyboard.up('Space');assert.equal(await hold.getAttribute('aria-pressed'),'false');
    await hold.click();assert.equal(await hold.getAttribute('aria-pressed'),'true');
    await hold.click();assert.equal(await hold.getAttribute('aria-pressed'),'false');
    await hold.press('Enter');assert.equal(await hold.getAttribute('aria-pressed'),'true');
    await p.keyboard.press('Escape');assert.equal(await hold.getAttribute('aria-pressed'),'false');
    // The preview's error line reads as an example.
    assert.ok((await p.locator('#rt-preview').textContent()).includes(S.error));
    await p.locator('.rt-foot .primary').click();await p.waitForTimeout(400);
    assert.deepEqual(await status(),[true,'']);const applied=await theme();assert.match(applied,/^okuma-temasi-/);

    // More: no single-press restore; the menu's written item asks first. Escape closes the menu (focus back on More); Cancel changes nothing.
    assert.equal(await p.locator('header button[aria-label="Restore defaults"],header button[aria-label="'+S.confirm+'"]').count(),0);
    const more=p.locator('header .rt-more');assert.equal(await more.getAttribute('aria-label'),S.more);assert.equal(await more.getAttribute('aria-haspopup'),'menu');
    await more.click();assert.deepEqual(await p.locator('.rt-menu [role=menuitem]').allTextContents(),[S.item],'Short answers off: no off item');assert.equal(await active(),S.item);await p.keyboard.press('Escape');assert.equal(await p.locator('.rt-menu').count(),0);assert.equal(await active(),S.more);
    await more.click();await p.keyboard.press('Enter');const dialog=p.locator('dialog.rt-dialog');await dialog.waitFor();
    assert.equal(await dialog.getAttribute('aria-label'),S.dialog);assert.equal(await active(),S.cancel);
    await p.keyboard.press('Enter');await p.waitForTimeout(150);assert.equal(await dialog.count(),0);assert.equal(await theme(),applied,'Cancel restores nothing');assert.equal(await active(),S.more);
    await more.click();await p.locator('.rt-menu-item').click();await dialog.waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(150);assert.equal(await dialog.count(),0);assert.equal(await theme(),applied,'Escape restores nothing');
    // Confirmed: restored; Undo has the focus and stays while it has it; Undo puts the theme back.
    await more.click();await p.locator('.rt-menu-item').click();await dialog.waitFor();await p.locator('.rt-confirm-restore').click();await p.waitForTimeout(400);
    assert.notEqual(await theme(),applied);assert.equal(await active(),S.undo);
    await p.keyboard.press('Enter');await p.waitForTimeout(400);assert.equal(await theme(),applied,'Undo puts the applied theme back');

    // Themes: 28px targets, 24px selected fill, 14px glyph; labels and cards align with the other tabs.
    assert.deepEqual(await p.locator('.rt-mode-seg').evaluate(g=>[...g.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect(),f=getComputedStyle(b,'::before');return [Math.round(r.width),Math.round(r.height),b.querySelector('svg').getBoundingClientRect().width,f.top]})),[[28,28,14,'2px'],[28,28,14,'2px'],[28,28,14,'2px']]);
    assert.deepEqual(await p.locator('.rt-side').evaluate(e=>{const c=e.querySelector('.rt-themes-view').getBoundingClientRect();return [e.querySelector('.rt-mode-label'),e.querySelector('.inline-looks .sectionhead'),e.querySelector('.rt-tiles')].map(n=>Math.round(n.getBoundingClientRect().left-c.left))}),[0,0,0]);

    // Typography: Code is folded; Search reaches a code setting and opens it; the 110% row stays, so the rows below do not move.
    await tab(1);if(!await p.locator('#type-code').count())throw Error('Typography pane: '+(await p.locator('.rt-side').innerText()).slice(0,400));const code=p.locator('#type-code');assert.equal(await code.evaluate(d=>d.open),false);
    const lineTop=()=>p.locator('.rt-typography .range').nth(1).evaluate(e=>Math.round(e.getBoundingClientRect().top));
    const before=await lineTop(),use=p.locator('.rt-recommend');assert.equal(await use.isDisabled(),false);await use.click();await p.waitForTimeout(150);
    assert.equal(await lineTop(),before,'the rows below the size do not move');assert.equal(await use.isDisabled(),true,'at 110% the action is off');
    await p.locator('header button[aria-label="'+S.search+'"]').click();const field=p.locator('dialog.rt-dialog input').first();await field.fill(lang==='en'?'Ligatures':'Kod yazı tipi');await p.keyboard.press('Enter');await p.waitForTimeout(250);
    assert.equal(await code.evaluate(d=>d.open),true,'Search opens the Code fold');
    // Reset (the category's own): a code setting changed from the fold goes back.
    if(lang==='en'){assert.equal(await active(),S.lig);await p.keyboard.press('Space');await p.waitForTimeout(100);const lig=p.getByRole('switch',{name:S.lig,exact:true});assert.equal(await lig.getAttribute('aria-checked'),'false');
      await p.locator('.rt-category-head .rt-reset').click();await p.waitForTimeout(100);assert.equal(await lig.getAttribute('aria-checked'),'true');}
    await p.locator('.rt-foot .rt-discard').click();await p.waitForTimeout(200);

    // Colors: the edited palette is named; one contrast summary (ratio and level) with Edit color inside.
    await tab(2);assert.deepEqual(await p.locator('.rt-colors>.setting').first().evaluate(e=>[e.firstChild.textContent,e.querySelector('.rt-palette-side').textContent]),[S.palette,S.dark]);
    const sum=await p.locator('.rt-lowest summary').textContent();assert.ok(sum.startsWith(S.lowest)&&/\d[.,]\d\d:1 · /.test(sum),sum);
    await p.locator('.rt-lowest summary').click();assert.equal(await p.locator('.rt-lowest .rt-contrast-edit').isVisible(),true);

    // Layout: Shape and Spacing show their presets, details folded; no Short answers row (it is off in the fixture).
    await tab(3);await p.locator('#layout-shape summary').first().click();
    assert.equal(await p.locator('#layout-shape-fine').evaluate(d=>d.open),false);assert.equal(await p.locator('#layout-shape-fine summary').textContent(),S.fine);
    assert.equal(await p.locator('.rt-geometry-presets').isVisible(),true);assert.equal(await p.locator('#rt-replies-head').count(),0);

    const ov=p.getByRole('switch',{name:S.overview,exact:true});await ov.focus();await p.keyboard.press('Space');
    assert.equal(await ov.evaluate(e=>e===document.activeElement||e.contains(document.activeElement)),true);
    const state=await ov.getAttribute('aria-checked');
    await tab(4);assert.equal(await p.locator('.rt-sidebar>.sectionhead,.rt-view-seg,#rt-preview .rt-ov').count(),0);
    await p.getByRole('switch',{name:S.customize,exact:true}).click();
    assert.equal(await p.locator('#sidebar-advanced summary').textContent(),lang==='tr'?'Gelişmiş':'Advanced');
    await p.locator('#sidebar-advanced summary').click();await p.locator('#rt-sb-rows').waitFor();
    await p.locator('.rt-more').click();await p.locator('.rt-sidebar-reset').click();
    assert.equal(await p.locator('#sidebar-advanced').count(),0);
    await tab(3);assert.equal(await ov.getAttribute('aria-checked'),state,'sidebar reset preserves Overview');
    await tab(4);
    await p.locator('.rt-foot .rt-discard').click();await p.waitForTimeout(150);

    // Narrow: the preview comes first in the document as on screen, then the settings, then the footer.
    for(const w of [700,390]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(250);
      const order=await p.locator('.rt-work').evaluate(m=>{const kids=[...m.children].map(c=>c.classList.contains('rt-side')?'settings':'preview'),tops=[...m.children].map(c=>Math.round(c.getBoundingClientRect().top));return {kids,visual:tops[0]<=tops[1]}});
      assert.deepEqual(order,{kids:['preview','settings'],visual:true},String(w));
      // The settings scroll box keeps 4px past the panel's end by design (focus rings; shell.css); nothing scrolls sideways inside.
      const wide=await p.evaluate(()=>['.rt-body','.rt-preview-workspace','.rt-foot','header'].filter(s=>{const e=document.querySelector(s);return e&&e.scrollWidth>e.clientWidth+1}).join());
      assert.equal(wide,'','no overflow at '+w);}
  }finally{await close();}
});
