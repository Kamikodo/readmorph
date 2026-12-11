'use strict';
// V6 catalog items of the settings shell, Themes, Typography, the Sidebar tab and the previews, measured with Hermes' real UI components
// under Hermes' real compiled stylesheet in the redesigned shell (see design-system.test.cjs for the method).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{host,launch}=require('./polish-visual-host.cjs');
const dist=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));

test('V6 shell, Themes, Typography, Sidebar tab and previews in the redesigned shell',{skip:!sheet&&'Hermes desktop dist stylesheet not found'},async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:1<<26});
  const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
  const open=host(bundle,true),browser=await launch();t.after(()=>browser.close());
  const {p,close}=await open(browser,{scheme:'dark'});try{
    await p.evaluate(({css})=>{const s=document.createElement('style');s.textContent=css;document.head.prepend(s);const r=document.documentElement;r.dataset.shell='portal';r.classList.add('dark');document.body.setAttribute('data-page-surface','');document.body.style.padding='24px 40px'},{css});
    await p.setViewportSize({width:1440,height:1000});await p.waitForTimeout(500);
    const tab=n=>p.getByRole('tab',{name:n,exact:true}).click().then(()=>p.waitForTimeout(150));
    const q=(s,f)=>p.locator(s).first().evaluate(f);

    // SH-08 / V6.4: Hold to compare is a text action (no fill, icon hidden); disabled with nothing to compare, at full opacity.
    assert.deepEqual(await q('#compare',e=>{const s=getComputedStyle(e),i=e.querySelector('.rt-ic');return [e.disabled,s.opacity,s.backgroundColor!=='rgba(0, 0, 0, 0)',!i||getComputedStyle(i).display==='none']}),[true,'1',false,true]);
    // V6.4: the preview bar: an h2 Preview title, the Full example toggle, then Hold to compare.
    assert.deepEqual(await q('.rt-preview-bar',e=>[e.querySelector('h2.rt-preview-title')?.textContent,e.querySelector('.rt-full-toggle')?.getAttribute('aria-pressed')]),['Preview','false']);

    // TH-01 / TH-03 / TH-04: a ring marks the chosen card; Import and Export sit in the My themes row; Delete only for an open personal theme.
    await p.getByRole('button',{name:'Beacon',exact:true}).click();
    // V6.4: the chosen card shows a check (.rt-check) instead of the ring; three dots (headings, links, inline code), no rule lines.
    assert.deepEqual(await p.getByRole('button',{name:'Beacon',exact:true}).evaluate(e=>{const s=getComputedStyle(e.querySelector('.swatch')),c=e.querySelector('.rt-check');return [e.getAttribute('aria-pressed'),s.borderTopWidth,!!c&&c.getBoundingClientRect().width>0,e.querySelectorAll('.swatch .rt-dots b').length,e.querySelectorAll('.swatch>i').length]}),['true','1px',true,3,0]);
    assert.equal(await p.getByRole('button',{name:'Calm',exact:true}).evaluate(e=>!!e.querySelector('.rt-check')),false,'no check on an unselected card');
    // V6.1: the swatch fills the card, so the card must not clip the swatch's focus ring (2px outside it).
    await p.getByRole('button',{name:'Beacon',exact:true}).focus();
    assert.deepEqual(await p.getByRole('button',{name:'Beacon',exact:true}).evaluate(e=>[getComputedStyle(e).overflow,parseFloat(getComputedStyle(e.querySelector('.swatch')).outlineWidth)>=2]),['visible',true]);
    assert.deepEqual(await q('.inline-looks>.sectionhead',e=>[(()=>{const c=e.cloneNode(true);c.querySelector('#theme-files')?.remove();c.querySelectorAll('button').forEach(b=>b.remove());return c.textContent.trim();})(),

!!e.querySelector('#theme-files[role=group]'),[...e.querySelectorAll('button')].map(b=>[b.getAttribute('aria-label')||b.textContent.trim(),b.textContent.trim()])]),['My themes',true,[['Import look (JSON)','Import'],['Export selected look','Export'],['New theme','New theme']]]);
    assert.equal(await p.locator('.rt-body .sectionhead').count(),1,'one section on Themes: My themes (no Theme files section)');
    // TH-02 / V6.4: the mode switch is a text segment on the shared segment size.
    assert.deepEqual(await q('.rt-mode-seg',e=>[e.getBoundingClientRect().height,...[...e.querySelectorAll('button')].map(b=>[b.textContent,b.getBoundingClientRect().height,b.scrollWidth<=b.clientWidth+1].join())]),[28,'System,24,true','Light,24,true','Dark,24,true']);
    // TH-05: naming a theme: Create is the secondary button, the field 28px; Escape gives the row back.
    await p.getByRole('button',{name:'New theme',exact:true}).click();
    assert.deepEqual(await q('.look-name',e=>[e.querySelector('button[type=submit]').className.includes('rt-secondary'),!e.querySelector('.primary'),e.querySelector('input').getBoundingClientRect().height,e.querySelector('button[type=submit]').getBoundingClientRect().height]),[true,true,28,28]);
    await p.keyboard.press('Escape');await p.getByRole('button',{name:'New theme',exact:true}).waitFor();

    // SH-07 / PV-04: the chat tab strip in all four chat previews (V6.4: in the full example), the sample starting at the same height.
    await q('#rt-preview',e=>!e.querySelector('.rt-ws-tabs')&&!e.querySelector('table')&&!e.querySelector('ul,ol'))
      .then(compact=>assert.ok(compact,'the compact sample is the default: no workspace tabs, table or list'));
    await p.locator('.rt-full-toggle').click();await p.waitForTimeout(150);
    const tops=[];for(const n of ['Themes','Typography','Colors','Layout']){await tab(n);tops.push(await q('#rt-preview',e=>[!!e.querySelector('.rt-ws-tabs'),Math.round(e.querySelector('.rt-chat').getBoundingClientRect().top)].join()));}
    assert.deepEqual([...new Set(tops)].length,1,JSON.stringify(tops));assert.ok(tops[0].startsWith('true'));
    // PV-06: the sample composer shows + and the pickers, and still ends level with Save.
    assert.deepEqual(await q('.rt-panel',e=>{const c=e.querySelector('.composer'),b=c.getBoundingClientRect(),s=e.querySelector('.rt-side').getBoundingClientRect();return [c.querySelectorAll('.rt-cp').length,c.querySelectorAll('.rt-cp-pick').length,Math.abs(b.bottom-s.bottom)<=1]}),[2,2,true]);
    // PV-05: selection inside a sentence, the error in a tool row, no "Open notes" chip.
    assert.deepEqual(await q('#rt-preview .examples',e=>[!!e.querySelector('p .rt-ex-sel'),!!e.querySelector('.rt-ex-tool .rt-ex-err'),!!e.querySelector('.focus-example')]),[true,true,false]);

    // TY-01..04 and SH-09.
    await tab('Typography');
    assert.deepEqual(await q('.rt-body',e=>{const w=s=>[...new Set([...e.querySelectorAll(s)].map(n=>n.getBoundingClientRect().width))];
      return [e.querySelectorAll('details').length,w('.numeric'),[...e.querySelectorAll('.sectionhead')].map(n=>n.textContent),!!e.querySelector('.font-status'),e.querySelector('.rt-recommend').closest('.setting').getBoundingClientRect().height,!!e.querySelector('#rt-font-codeFont')]}),
      [0,[76],['Code'],false,32,true]);
    // V6.4: the reset shows its full label as text (its accessible name); Reading is the row's visible title.
    assert.deepEqual(await q('.rt-category-head .rt-reset',e=>[e.textContent,e.getAttribute('aria-label'),e.getBoundingClientRect().height,!!e.querySelector('svg')]),['Reset typography',null,28,false]);
    assert.equal(await q('.rt-category-head .rt-category-title',e=>e.tagName+' '+e.textContent),'H3 Reading');
    // A value with the longest unit still fits its box.
    assert.ok(await q('.rt-body .numeric',e=>[...e.closest('.rt-body').querySelectorAll('.numeric')].every(n=>n.scrollWidth<=n.clientWidth+1&&[...n.querySelectorAll('*')].every(c=>c.getBoundingClientRect().right<=n.getBoundingClientRect().right+1))));

    // SB-01 / SB-03 / PV-01 / PV-03.
    await tab('Sidebar');
    for(const n of ['Customize sidebar','Unified sidebar','Compact Overview']){const sw=p.getByRole('switch',{name:n,exact:true});if(await sw.getAttribute('aria-checked')!=='true')await sw.click();}
    await p.waitForTimeout(200);
    const bar=await q('.rt-panel',e=>{const seen=n=>n.getBoundingClientRect().width>1,pv=e.querySelector('#rt-preview').getBoundingClientRect(),sb=e.querySelector('.rt-sb').getBoundingClientRect();

      return {shown:[...e.querySelectorAll('.rt-body .rt-setting-hint')].filter(seen).map(n=>n.id.replace('rt-hint-','')),heads:[...e.querySelectorAll('.rt-body .sectionhead')].map(n=>n.textContent),row:!!e.querySelector('.rt-body [role=group][aria-label="Row height"]'),
        fits:sb.bottom<=pv.bottom&&sb.top>=pv.top,foot:[...e.querySelectorAll('.rt-sb-foot .rt-sb-navrow')].every(n=>n.getBoundingClientRect().bottom<=pv.bottom),projects:e.querySelectorAll('.rt-sb-project').length,ov:!!e.querySelector('#rt-preview .rt-ov'),
        title:e.querySelector('.rt-category-head .rt-category-title')?.textContent,rows:[...e.querySelectorAll('.rt-body details')].map(n=>[n.id,n.open,n.querySelector('summary').textContent])}});
    // V6.4: Style is the category row's title; Compact rows is a closed group; the Overview sample is the preview's other view.
    assert.deepEqual(bar,{shown:['sbStatus','uiUnified','uiOverview','sbNavIcons'],heads:['Chat list','App layout'],row:true,fits:true,foot:true,projects:1,ov:false,title:'Style',rows:[['sidebar-rows',false,'Compact rows']]},JSON.stringify(bar));
    const seg=p.locator('.rt-preview-bar .rt-view-seg');assert.deepEqual(await seg.locator('button').evaluateAll(b=>b.map(n=>[n.textContent,n.getAttribute('aria-pressed')])),[['Sidebar','true'],['Overview','false']]);
    await seg.getByRole('button',{name:'Overview',exact:true}).click();await p.waitForTimeout(150);
    assert.deepEqual(await q('#rt-preview',e=>{const ov=e.querySelector('.rt-ov-agent').getBoundingClientRect();return [!e.querySelector('.rt-sb'),ov.height,e.querySelector('.rt-ov-avatar').getBoundingClientRect().width,ov.bottom<=e.getBoundingClientRect().bottom]}),[true,32,20,true]);
    await seg.getByRole('button',{name:'Sidebar',exact:true}).click();await p.waitForTimeout(150);


    // SH-10: Search settings from the keyboard: Down moves the chosen row, Enter opens it.
    await p.getByRole('button',{name:'Search settings',exact:true}).click();const box=p.locator('.rt-dialog input');await box.fill('corner');
    const first=await p.locator('.rt-results button[data-active]').innerText();await box.press('ArrowDown');const second=await p.locator('.rt-results button[data-active]').innerText();assert.notEqual(first,second);
    // The chosen row is announced (focus stays in the field).
    assert.match(await p.locator('.rt-dialog [role=status]').innerText(),/^.+ · 2\/\d+$/);
    assert.equal(await p.locator('.rt-results button[data-active]').evaluate(e=>e.getBoundingClientRect().height),32);
    await box.press('ArrowUp');await box.press('Enter');await p.locator('.rt-dialog').waitFor({state:'detached'});
    assert.ok(await p.evaluate(()=>!!document.activeElement&&document.activeElement!==document.body&&!!document.activeElement.closest('.rt-panel')),'focus lands on the chosen setting');

    // SH-11 / SH-12 / RSP-03: text tabs at every width; two columns down to the single-column width; no icon mode.
    await tab('Sidebar');
    for(const [width,cols] of [[1100,2],[900,2],[700,1],[500,1],[380,1]]){
      await p.setViewportSize({width,height:1000});await p.waitForTimeout(250);
      const g=await q('.rt-panel',e=>{const tabs=[...e.querySelectorAll('[role=tab]')],row=e.querySelector('.rt-tabs').getBoundingClientRect(),side=e.querySelector('.rt-side').getBoundingClientRect(),pv=e.querySelector('.rt-preview-workspace').getBoundingClientRect();
        return {labels:tabs.every(b=>getComputedStyle(b.querySelector('.rt-tab-label')).display!=='none'&&getComputedStyle(b.querySelector('.rt-ic')).display==='none'),
          reach:tabs.every(b=>{b.scrollIntoView({block:'nearest',inline:'nearest'});const r=b.getBoundingClientRect();return r.left>=row.left-1&&r.right<=row.right+1}),
          cols:side.right<=pv.left?2:1,oneRow:e.querySelector('.rt-tools').getBoundingClientRect().top<row.bottom,sw:e.querySelector('.rt-tools [role=switch]').getBoundingClientRect().right<=e.getBoundingClientRect().right+1,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}});
      assert.deepEqual(g,{labels:true,reach:true,cols,oneRow:true,sw:true,overflow:0},width+' '+JSON.stringify(g));
      // The sidebar sample stays inside the preview; when the preview is shorter, the sample scrolls (nothing is cut off out of reach).
      const fit=await q('#rt-preview',e=>{const s=e.querySelector(':scope>:is(.rt-sb,.rt-sb-pair)'),r=s.getBoundingClientRect(),pv=e.getBoundingClientRect();return r.bottom<=pv.bottom+1&&(s.scrollHeight<=s.clientHeight+1||getComputedStyle(s).overflowY==='auto')});
      assert.ok(fit,width+': sidebar sample inside the preview or scrollable');
    }
  }finally{await close()}
});
