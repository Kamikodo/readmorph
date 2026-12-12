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
    assert.deepEqual(await q('.rt-preview-bar',e=>[e.querySelector('h2.rt-preview-title')?.textContent,e.querySelector('.rt-full-toggle')]),['Preview',null]);

    // TH-01 / TH-03 / TH-04: a ring marks the chosen card; Import and Export sit in the My themes row; Delete only for an open personal theme.
    await p.getByRole('button',{name:'Beacon',exact:true}).click();
    // V6.4: the chosen card shows a check (.rt-check) instead of the ring; three dots (headings, links, inline code), no rule lines.
    assert.deepEqual(await p.getByRole('button',{name:'Beacon',exact:true}).evaluate(e=>{const s=getComputedStyle(e.querySelector('.swatch')),c=e.querySelector('.rt-check');return [e.getAttribute('aria-pressed'),s.borderTopWidth,!!c&&c.getBoundingClientRect().width>0,e.querySelectorAll('.swatch .rt-dots b').length,e.querySelectorAll('.swatch>i').length]}),['true','1px',true,3,0]);
    assert.equal(await p.getByRole('button',{name:'Calm',exact:true}).evaluate(e=>!!e.querySelector('.rt-check')),false,'no check on an unselected card');
    // V6.1: the swatch fills the card, so the card must not clip the swatch's focus ring (2px outside it).
    await p.getByRole('button',{name:'Beacon',exact:true}).focus();
    assert.deepEqual(await p.getByRole('button',{name:'Beacon',exact:true}).evaluate(e=>[getComputedStyle(e).overflow,parseFloat(getComputedStyle(e.querySelector('.swatch')).outlineWidth)>=2]),['visible',true]);
    assert.deepEqual(await q('.inline-looks>.sectionhead',e=>[(()=>{const c=e.cloneNode(true);c.querySelector('#theme-files')?.remove();c.querySelectorAll('button').forEach(b=>b.remove());return c.textContent.trim();})(),

!!e.querySelector('#theme-files[role=group]'),[...e.querySelectorAll('button')].map(b=>[b.getAttribute('aria-label')||b.textContent.trim(),b.textContent.trim()])]),['My themes',true,[['Import look (JSON)','Import'],['Export selected look','Export'],['New theme','']]]);
    assert.equal(await p.locator('.rt-body .sectionhead').count(),1,'one section on Themes: My themes (no Theme files section)');
    // TH-02 / V6.12: the mode switch is an icon segment on the shared 28px track (no track padding or gap): each option is a 28×28 target
    // with a 14px glyph; the selected fill stays 24px, drawn by ::before inset 2px (only on the pressed option).
    assert.deepEqual(await q('.rt-mode-seg',e=>{const s=getComputedStyle(e);return [e.getBoundingClientRect().height,s.paddingLeft,s.columnGap,...[...e.querySelectorAll('button')].map(b=>[b.getAttribute('aria-label'),b.textContent,Math.round(b.getBoundingClientRect().width),b.getBoundingClientRect().height,b.querySelector('svg')?.getBoundingClientRect().width].join())]}),[28,'0px','0px','System,,28,28,14','Light,,28,28,14','Dark,,28,28,14']);
    assert.deepEqual(await q('.rt-mode-seg',e=>[...e.querySelectorAll('button')].map(b=>{const s=getComputedStyle(b,'::before'),painted=s.backgroundColor!=='rgba(0, 0, 0, 0)';return [b.getAttribute('aria-pressed'),s.top,s.left,s.bottom,s.right,painted===(b.getAttribute('aria-pressed')==='true')].join()})),
      ['true,2px,2px,2px,2px,true','false,2px,2px,2px,2px,true','false,2px,2px,2px,2px,true']);
    // V6.11.2: Appearance, My themes and the cards share one start edge, flush with the column, and the mode control ends with the cards; nothing overflows, wide or narrow.
    const edges=()=>q('.rt-side',e=>{const r=s=>e.querySelector(s)?.getBoundingClientRect(),side=e.getBoundingClientRect(),col=r('.rt-themes-view');
      return {starts:[r('.rt-mode-label').left,r('.inline-looks .sectionhead').left,r('.rt-tiles').left].map(v=>Math.round(v-col.left)),end:Math.round(r('.rt-tiles').right-r('.rt-mode-seg').right),fits:e.querySelector('.rt-themes-view').scrollWidth<=e.querySelector('.rt-themes-view').clientWidth+1&&r('.rt-category-head').right<=side.right+1}});
    {const size=p.viewportSize();for(const w of [null,390]){if(w)await p.setViewportSize({width:w,height:size.height});const m=await edges();assert.deepEqual(m,{starts:[0,0,0],end:0,fits:true},String(w));}await p.setViewportSize(size);}
    // TH-05: naming a theme: Create is the secondary button, the field 28px; Escape gives the row back.
    await p.getByRole('button',{name:'New theme',exact:true}).click();
    assert.deepEqual(await q('.look-name',e=>[e.querySelector('button[type=submit]').className.includes('rt-secondary'),!e.querySelector('.primary'),e.querySelector('input').getBoundingClientRect().height,e.querySelector('button[type=submit]').getBoundingClientRect().height]),[true,true,28,28]);
    await p.keyboard.press('Escape');await p.getByRole('button',{name:'New theme',exact:true}).waitFor();

    // SH-07 / PV-04: the chat tab strip in all four chat previews (V6.4: in the full example), the sample starting at the same height.
    await q('#rt-preview',e=>!e.querySelector('.rt-ws-tabs')&&!!e.querySelector('table'))
      .then(full=>assert.ok(full,'V6.11: the full example is the default: a table, no tab strip above the chat'));
    // V6.11: the full example already shows (no toggle).
    const tops=[];for(const n of ['Themes','Typography','Colors','Layout']){await tab(n);tops.push(await q('#rt-preview',e=>[!e.querySelector('.rt-ws-tabs'),Math.round(e.querySelector('.rt-chat').getBoundingClientRect().top)].join()));}
    assert.deepEqual([...new Set(tops)].length,1,JSON.stringify(tops));assert.ok(tops[0].startsWith('true'));
    // PV-06: the sample composer shows + and the pickers, and still ends level with Save.
    assert.deepEqual(await q('.rt-panel',e=>{const c=e.querySelector('.composer'),b=c.getBoundingClientRect(),s=e.querySelector('.rt-side').getBoundingClientRect();return [c.querySelectorAll('.rt-cp').length,c.querySelectorAll('.rt-cp-pick').length,Math.abs(b.bottom-s.bottom)<=1]}),[2,2,true]);
    // PV-05: selection inside a sentence, the error in a tool row, no "Open notes" chip.
    assert.deepEqual(await q('#rt-preview .examples',e=>[!!e.querySelector('p .rt-ex-sel'),!!e.querySelector('.rt-ex-tool .rt-ex-err'),!!e.querySelector('.focus-example')]),[true,true,false]);
    // V6.12: the sample error line is written for people, not as a tool call.
    assert.equal(await q('#rt-preview .examples .rt-ex-tool',e=>e.textContent.includes('Example error · Missing title')&&!e.textContent.includes('read_file')),true);

    // TY-01..04 and SH-09.
    await tab('Typography');
    assert.deepEqual(await q('.rt-body',e=>{const w=s=>[...new Set([...e.querySelectorAll(s)].map(n=>n.getBoundingClientRect().width))];
      return [[...e.querySelectorAll('details')].map(d=>[d.id,d.open,d.querySelector(':scope>summary').textContent,!!d.closest('.rt-type-code')].join()),w('.numeric:not(details:not([open]) *)'),[...e.querySelectorAll('.sectionhead')].map(n=>n.textContent),!!e.querySelector('.font-status'),
        e.querySelector('.rt-recommend').closest('.setting').getBoundingClientRect().height,e.querySelector('.rt-size-hint .rt-recommend')?.textContent.includes('15.4 px'),!!e.querySelector('#rt-font-codeFont')]}),
      // V6.12: Code is a closed fold (details#type-code) inside .rt-type-code (no Code sectionhead); the Hermes default · Use 15.4 px row is always shown.
      [['type-code,false,Code,true'],[76],[],false,32,true,true]);
    // The Use 15.4 px button is disabled exactly at 15.4 px, enabled otherwise.
    {const size=p.locator('.rt-body input[type=number]').first(),use=p.locator('.rt-size-hint .rt-recommend');const was=await size.inputValue();
      await size.fill('15.4');await size.press('Enter');await p.waitForTimeout(150);assert.equal(await use.isDisabled(),true,'disabled at 15.4 px');
      await size.fill('16');await size.press('Enter');await p.waitForTimeout(150);assert.equal(await use.isDisabled(),false,'enabled away from 15.4 px');
      await use.click();await p.waitForTimeout(150);assert.equal(await size.inputValue(),'15.4');assert.equal(await use.isDisabled(),true);
      await size.fill(was);await size.press('Enter');await p.waitForTimeout(150);}
    // V6.4: the reset icon carries the full accessible label; Reading is the row's visible title.
    assert.deepEqual(await q('.rt-category-head .rt-reset',e=>[e.textContent,e.getAttribute('aria-label'),e.getBoundingClientRect().height,!!e.querySelector('svg')]),['','Reset typography',28,true]);
    assert.equal(await q('.rt-category-head .rt-category-title',e=>e.tagName+' '+e.textContent),'H3 Reading');
    // A value with the longest unit still fits its box.
    assert.ok(await q('.rt-body .numeric',e=>[...e.closest('.rt-body').querySelectorAll('.numeric')].every(n=>n.scrollWidth<=n.clientWidth+1&&[...n.querySelectorAll('*')].every(c=>c.getBoundingClientRect().right<=n.getBoundingClientRect().right+1))));

    // SB-01 / SB-03 / PV-01 / PV-03.
    await tab('Sidebar');
    assert.equal(await p.locator('.rt-view-seg,.rt-ov,.rt-sidebar .sectionhead,.rt-sidebar #rt-hint-uiOverview').count(),0);
    for(const n of ['Customize sidebar','Unified sidebar']){const sw=p.getByRole('switch',{name:n,exact:true});if(await sw.getAttribute('aria-checked')!=='true')await sw.click();}
    await p.locator('.rt-sb-nav-top').waitFor();
    const bar=await q('.rt-panel',e=>{
      const body=e.querySelector('.rt-sidebar'),sb=e.querySelector('.rt-sb'),first=sb.querySelector('.rt-sb-new').getBoundingClientRect();
      return {controls:[...body.querySelectorAll('[role=switch]')].map(n=>n.getAttribute('aria-label')),
        folds:[...body.querySelectorAll('details')].map(n=>[n.id,n.open,n.querySelector('summary').textContent]),
        hints:[...body.querySelectorAll('.rt-setting-hint')].every(n=>n.getBoundingClientRect().width<=1),
        footer:sb.querySelectorAll('.rt-sb-foot .rt-sb-navrow').length,projects:sb.querySelectorAll('.rt-sb-project').length,
        rows:[...sb.querySelectorAll('.rt-sb-nav-top .rt-sb-navrow')].map(n=>[n.getBoundingClientRect().top-first.top,getComputedStyle(n).fontSize,n.querySelector('svg').getBoundingClientRect().width,getComputedStyle(n).borderRadius])};
    });
    assert.deepEqual(bar,{controls:['Unified sidebar','Line icons','Customize sidebar','Status colors','Section labels','Project counts','“Working” text','Filter summary','Compact device row'],
      folds:[['sidebar-list',false,'Chat list'],['sidebar-advanced',false,'Advanced']],hints:true,footer:2,projects:1,
      rows:Array.from({length:7},(_,i)=>[(i+1)*31,'13px',14,'9px'])});
    await p.locator('.rt-more').click();
    assert.equal(await p.locator('.rt-sidebar-reset').textContent(),'Reset sidebar');
    await p.keyboard.press('Escape');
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
      const fit=await q('#rt-preview',e=>{const s=e.querySelector(':scope>:is(.rt-sb,.rt-native-columns)'),r=s.getBoundingClientRect(),pv=e.getBoundingClientRect();return r.bottom<=pv.bottom+1&&(s.scrollHeight<=s.clientHeight+1||getComputedStyle(s).overflowY==='auto')});
      assert.ok(fit,width+': sidebar sample inside the preview or scrollable');
    }
  }finally{await close()}
});
