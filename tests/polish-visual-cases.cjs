'use strict';
const A=require('node:assert/strict'),fs=require('node:fs');
const {expect}=require('./polish-visual-host.cjs'),measure=require('./polish-visual-metrics.cjs');
const names=['Themes','Typography','Colors','Layout','Sidebar','Reading','Accessibility'],tr=['Temalar','Tipografi','Renkler','Düzen','Kenar çubuğu','Okuma','Erişilebilirlik'];
const role=(p,r,name)=>p.getByRole(r,{name,exact:true}),btn=(p,n)=>role(p,'button',n),tab=(p,n)=>role(p,'tab',n);
async function reveal(locator){await locator.evaluate(el=>{const list=[];for(let a=el.parentElement;a;a=a.parentElement)if(a.tagName==='DETAILS'&&!a.open)list.unshift(a);for(const d of list)d.querySelector(':scope > summary').click()});await locator.scrollIntoViewIfNeeded();await expect(locator).toBeVisible()}
async function snap(p){const c=await p.context().newCDPSession(p);try{const m=await p.evaluate(measure);const ax=(await c.send('Accessibility.getFullAXTree')).nodes.filter(n=>!n.ignored&&/^(button|switch|slider|spinbutton|tab|combobox|textbox|checkbox|DisclosureTriangle|link)$/.test(n.role?.value));m.ax=ax.map(n=>[n.role.value,n.name?.value||'',n.properties?.some(x=>x.name==='disabled'&&x.value.value===true)?'disabled':'active']);return m}finally{await c.detach()}}
async function matrix({p,lang,scheme,width,shot,rows,extra}){
  const labels=lang==='en'?names:tr,rep=lang==='en'&&width===1440,key=[width,lang,scheme].join('-');
  await btn(p,'Beacon').click();await expect(btn(p,'Beacon')).toHaveAttribute('aria-pressed','true');
  const mode=role(p,'button',lang==='en'?(scheme==='dark'?'Dark':'Light'):(scheme==='dark'?'Koyu':'Açık'));await mode.click();await expect(mode).toHaveAttribute('aria-pressed','true');
  const expand=btn(p,lang==='en'?'Show preview':'Önizlemeyi göster'),collapsed=await expand.isVisible();if(collapsed)await expand.click();
  const sample=await p.locator('#rt-preview > .rt-chat').innerText();A(sample.trim());if(collapsed)await btn(p,lang==='en'?'Hide preview':'Önizlemeyi gizle').click();
  for(const [i,category] of names.entries()){
    const trigger=tab(p,labels[i]);await trigger.click();await expect(trigger).toHaveAttribute('aria-selected','true');const pane=p.getByRole('tabpanel');await expect(pane).toHaveAccessibleName(labels[i]);
    const initial=await snap(p);A.equal(initial.width,width);A.equal(initial.scheme,scheme);A(initial.foreground.trim());
    const take=async suffix=>{if(rep)await shot(p,`${scheme}-${category}${suffix}`)};
    if(category==='Layout'){const group=pane.locator('#layout-corners-borders');await reveal(group.locator(`input[aria-label="${lang==='en'?'Border width':'Kenarlık kalınlığı'}"]`));A(await group.locator('input[type=range]:visible').count())}
    if(category==='Reading'||category==='Accessibility'){const label=category==='Reading'?(lang==='en'?'Paragraph focus':'Paragraf odağı'):(lang==='en'?'System colors':'Sistem renkleri');await reveal(pane.locator(`[aria-label="${label}"]`).first())}
    await take('');if(width===320&&lang==='tr'&&scheme==='dark'&&category==='Layout')await shot(p,'320-tr-dark-Layout');
    const active=await snap(p);
    if(category==='Themes'&&rep){const file=pane.locator('input[type=file]');await expect(file).toHaveCount(1);const group=file.locator('xpath=ancestor::details[1]');extra['transfer-'+scheme]={initialGroup:await group.count()?(await group.getAttribute('open')===null?'closed':'open'):'none'};
      if(await group.count()){const summary=group.locator(':scope > summary');await summary.scrollIntoViewIfNeeded();await take('-transfer-initial');if(await group.getAttribute('open')===null)await summary.click()}else await file.scrollIntoViewIfNeeded();await take('-transfer');extra['transfer-'+scheme].buttons=await (await group.count()?group:pane.locator('section').filter({has:file})).getByRole('button').allTextContents();}
    // Expand actual controls for a separate census; the screenshot always precedes it.
    let expanded=null;const closed=pane.locator('details:not([open])');if(await closed.count()){await pane.evaluate(e=>{for(const d of e.querySelectorAll('details:not([open])')){d.dataset.qaExpanded='';d.querySelector(':scope > summary').click()}});expanded=await snap(p);await pane.evaluate(e=>{for(const d of [...e.querySelectorAll('[data-qa-expanded]')].reverse()){delete d.dataset.qaExpanded;if(d.open)d.querySelector(':scope > summary').click()}})}
    if(category==='Colors'){const color=pane.locator('[data-role=tableStripe]');await reveal(color);await color.click();const opacity=role(p,'slider',lang==='en'?'Opacity':'Opaklık');await expect(opacity).toBeVisible();await take('-picker');extra[key+'-picker']=await snap(p)}
    rows.push({key:key+'-'+category,category,width,lang,scheme,theme:'Beacon',sample:require('./polish-visual-host.cjs').sha(sample),initial,active,expanded});
    if(key==='320-tr-dark'&&category==='Layout'){
      const opacity=role(pane,'slider','Kenarlık opaklığı');
      await opacity.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      for(const control of [pane.locator('[aria-label="Kenarlık rengi"]:visible').first(),opacity,p.locator('footer')]){
        await expect(control).toBeInViewport({ratio:1});
        A(await control.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}),'Control or footer is obscured');
      }
      await shot(p,'320-tr-dark-Layout-scrolled');
    }
  }
  if(rep){await tab(p,'Themes').click();await btn(p,'Compare').click();const d=p.locator('.rt-preview-workspace .rt-compare-content');await expect(role(d,'combobox','Content source')).toHaveValue('sample');await expect(d.locator('.rt-compare-paper')).toHaveCount(2);for(const side of ['Saved','Draft'])A.equal(await role(d,'region',side).locator('.rt-chat').innerText(),sample);await shot(p,scheme+'-Compare');extra[scheme+'-compare']=await snap(p)}
}
async function flows({run,stage}){
  const old=require('./unified-browser-cases.cjs');for(const name of ['keyboard-search','compare-stock','type-scale-font','color-alpha-formats']){const probe=old.find(x=>x[0]===name)[2];await run(name,async p=>probe(p,expect,async()=>{}))}
  await run('compare-ReverseTab',async p=>{const trigger=p.locator('.rt-preview-bar #compare'),d=p.locator('.rt-preview-workspace .rt-compare-content'),themes=tab(p.locator('.inspector'),'Themes');await trigger.click();await expect(d).toBeVisible();await themes.focus();await p.keyboard.press('Shift+Tab');await expect(d.locator(':focus')).toHaveCount(1);await p.keyboard.press('Tab');await expect(themes).toBeFocused();await p.keyboard.press('Escape');await expect(d).toHaveCount(0);await expect(trigger).toBeFocused()});
  await run('range-reset',async p=>{await tab(p,'Layout').click();const group=p.locator('#layout-corners-borders'),slider=role(group,'slider','Border width');await reveal(group.locator('input[aria-label="Border width"]'));const before=await slider.inputValue();await slider.press('End');await expect(slider).toHaveValue('5');A.notEqual(before,'5');await btn(group,'Reset border').click();await expect(slider).toHaveValue(before)});
  await run('file-chooser',async p=>{await btn(p,'Beacon').click();await btn(p,'New theme').click();await role(p,'textbox','New theme name').fill('QA Look');await role(p,'textbox','New theme name').press('Enter');await btn(p,'QA Look').click();const file=p.locator('input[type=file]'),group=file.locator('xpath=ancestor::details[1]');if(await group.count()&&await group.getAttribute('open')===null)await group.locator(':scope > summary').click();const link=role(p,'link','Export selected look'),button=btn(p,'Export selected look');const [download]=await Promise.all([p.waitForEvent('download'),(await link.count()?link:button).click()]);const disk=await download.path(),doc=JSON.parse(fs.readFileSync(disk,'utf8'));A.equal(doc.format,'readmorph.saved-look');A.equal(doc.name,'QA Look');A(Object.keys(doc).every(k=>['format','version','name','draft','layout'].includes(k)));
    const opener=group.getByRole('button',{name:/import|choose/i});const native=await opener.count()===1;const [chooser]=await Promise.all([p.waitForEvent('filechooser',{timeout:4000}), (native?opener:file).click()]);await chooser.setFiles(disk);await expect(p.getByText('Name already in use.',{exact:true})).toBeVisible();await btn(p,'Keep both').click();await expect(btn(p,'QA Look (2)')).toBeVisible();return {diskChooser:true,nativeButton:native}});
}
module.exports={matrix,flows,names};
