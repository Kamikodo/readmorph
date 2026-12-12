'use strict';
const A=require('node:assert/strict');
const {question,first,turns}=require('./electron.cjs');

module.exports=function controls(p,ex){
  const panel=p.locator('.rt-panel:visible'), role=(r,n)=>panel.getByRole(r,{name:n,exact:true});
  const btn=n=>role('button',n),tab=n=>role('tab',n).click(),sw=n=>role('switch',n);
  const go=route=>p.evaluate(r=>{location.hash=r},route);
  const editor=p.locator('[data-slot="composer-rich-input"]:visible').first();
  const replies=p.locator('[data-slot="aui_assistant-message-content"]:visible').filter({hasText:first});
  const msg=replies.last(),para=msg.locator('p').first(),preview=panel.locator('#rt-preview .rt-chat p').first();
  const css=(loc,k)=>loc.evaluate((e,k)=>getComputedStyle(e)[k],k);
  const width=()=>para.evaluate(e=>e.getBoundingClientRect().width);
  const set=async(n,v)=>{if(await sw(n).getAttribute('aria-checked')!==String(v))await sw(n).click();await ex(sw(n)).toHaveAttribute('aria-checked',String(v))};
  const records=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('hermes.plugin.okuma-temasi.')).sort().map(k=>[k,localStorage.getItem(k)])));
  async function noQuick(){
    await ex(p.locator('.rt-hm,.rt-hm-box,.rt-quick,[aria-label="Readmorph quick settings"],[aria-label="Quick access"]')).toHaveCount(0);
    // Theme swatches legitimately contain decorative Aa; only interactive labels count.
    await ex(p.locator('button,summary,[role=button],[tabindex],a').filter({hasText:/^\s*Aa\s*$/})).toHaveCount(0);
    await ex(p.getByRole('button',{name:'Aa',exact:true,includeHidden:true})).toHaveCount(0);
  }
  async function open(){await go('/settings?tab=plugins');const item=p.getByRole('button',{name:/^Readmorph(?:$|\s)/}).first();await item.click();await panel.waitFor();await tab('Themes');}
  async function send(enabled){const n=turns.length, count=await replies.count();await editor.fill(question);await editor.press('Enter');await ex.poll(()=>turns.length,{timeout:30000}).toBe(n+1);A.equal(turns[n],enabled);await ex(replies).toHaveCount(count+1,{timeout:30000});await ex(msg.locator('pre')).toContainText('const example');return p.evaluate(()=>location.hash.slice(1)||'/');}
  async function flip(portal){await go('/settings?tab=config:appearance&page=window-layout');const toggle=p.getByRole('switch',{name:'Redesigned interface',exact:true});await toggle.waitFor();if(await toggle.getAttribute('aria-checked')!==String(portal))await toggle.click();await ex.poll(()=>p.locator('html').getAttribute('data-shell')).toBe(portal?'portal':null);}
  async function save(){await btn('Save').click();await ex(panel.locator('.rt-foot [aria-live]')).toHaveText('Saved');}
  async function layout(){await tab('Layout');for(const fold of await panel.locator('details').all())if(!await fold.evaluate(e=>e.open))await fold.locator('summary').click();}
  const px=async percent=>String(+(await p.evaluate(()=>document.documentElement.dataset.shell==='portal'?14:13)*percent/100).toFixed(2));
  async function type(font,size){await tab('Typography');const body=role('combobox','Body font');await body.focus();await body.fill(font);await body.press('Enter');const num=role('spinbutton','Text size value');await num.fill(await px(size));await num.press('Enter');await btn('55').click();}
  async function color(k,value){await tab('Colors');await panel.locator(`[data-role="${k}"]`).click();const f=panel.locator('.hexrow input');await f.fill(value);await f.press('Enter');await btn('Back to colors').click();}
  async function nameLook(n){await tab('Themes');await btn('New theme').click();const f=role('textbox','New theme name');await f.fill(n);await f.press('Enter');await ex(btn(n)).toBeVisible();}
  async function seed(){await open();await btn('Beacon').click();await btn('Dark').click();await type('Georgia',110);await color('text','#CED8DA');await save();await nameLook('Legacy QA');await layout();await set('Short answers',true);}
  async function snapshot(n,font,size,ink){
    await open();await ex(btn(n)).toBeVisible();await ex(btn('Dark')).toHaveAttribute('aria-pressed','true');await tab('Typography');await ex(role('combobox','Body font')).toHaveValue(font);await ex(role('spinbutton','Text size value')).toHaveValue(await px(size));await ex(btn('55')).toHaveAttribute('aria-pressed','true');await ex.poll(()=>css(preview,'color')).toBe(ink);await layout();await ex(sw('Short answers')).toHaveAttribute('aria-checked','true');
    const r=await records();A(Object.keys(r).some(k=>k.endsWith('.uygulanan')));return r;
  }
  async function inventory(){
    await noQuick();await ex(sw('Enable Readmorph')).toBeVisible();for(const n of ['System','Light','Dark','Hermes original','Beacon','Velvet','New theme','Restore defaults','Compare','Discard','Save'])await ex(btn(n)).toBeVisible();
    const themes=role('tab','Themes');await themes.focus();await themes.press('ArrowRight');await ex(role('tab','Typography')).toBeFocused();await ex(role('tab','Typography')).toHaveAttribute('aria-selected','true');
    const code=panel.locator('#rt-pane-Typography details');if(!await code.evaluate(d=>d.open))await code.locator('summary').click();
    for(const n of ['Body font','Code font'])await ex(role('combobox',n)).toBeVisible();for(const n of ['Text size','Line height','Paragraph gap','Code size'])await ex(role('spinbutton',n+' value')).toBeVisible();for(const n of ['55','65','75','Max'])await ex(btn(n)).toBeVisible();await ex(sw('Ligatures')).toBeVisible();
    const scale=role('spinbutton','Text size value');for(const size of [await px(80),await px(175)]){await scale.fill(size);await scale.press('Enter');await ex(scale).toHaveValue(size);}
    for(const [label,font] of [['Body font','System Sans'],['Code font','QA Mono']]){const f=role('combobox',label);await f.click();if(label==='Body font')await role('option',font).click();else{await f.fill(font);await f.press('Enter');}await ex(f).toHaveValue(font);}
    await tab('Colors');for(const k of ['bg','surface','sidebar','tableLine','tableStripe','text','muted','heading','label','link','inlineCode','accent','highlight','selection','error'])await ex(panel.locator(`[data-role="${k}"]`)).toBeVisible();await ex(role('group','Code colors')).toBeVisible();
    const stripe=panel.locator('[data-role="tableStripe"]');await stripe.press('Enter');const opacity=panel.getByRole('slider',{name:/opacity/i});await opacity.focus();const before=await opacity.inputValue();await opacity.press(before==='100'?'ArrowLeft':'ArrowRight');await ex(opacity).not.toHaveValue(before);await ex(panel.locator('#ratio')).toContainText(/\d/);await opacity.press('Escape');await ex(stripe).toBeFocused();await btn('Discard').click();
    await layout();await ex(role('group','Content spacing')).toBeVisible();for(const n of ['Rounded messages','Rounded composer','Compact images','Left-align reply details','Round code cards','Wrap code','Copy tables','Scroll wide tables','Separate table rows','Stripe table rows','Sidebar styling','Chat scrollbar','Menus & dialogs','Short answers'])await ex(sw(n)).toBeVisible();
  }
  async function live(font,ink){await ex.poll(()=>css(para,'fontFamily')).toMatch(new RegExp('^'+font+'\\b'));await ex.poll(()=>css(para,'webkitTextFillColor')).toBe(ink);return {px:await css(para,'fontSize'),theme:await p.locator('html').getAttribute('data-hermes-theme'),width:await width()};}
  async function exercise({chat,name,hex,ink,previousInk,shot}){
    await go(chat);await para.waitFor();await noQuick();await open();await inventory();await tab('Themes');await btn('Beacon').click();await btn('Light').click();await ex.poll(()=>css(preview,'color')).toBe('rgb(13, 17, 23)');await btn('Dark').click();await ex.poll(()=>css(preview,'color')).not.toBe('rgb(13, 17, 23)');
    await type('Arial',120);await color('text',hex);await layout();for(const n of ['Rounded composer','Stripe table rows','Copy tables','Wrap code'])await set(n,true);
    await ex.poll(()=>css(preview,'color')).toBe(ink);await btn('Compare').click();await role('combobox','Content source').click();await p.getByRole('option',{name:'Built-in sample',exact:true}).click();await ex.poll(()=>css(panel.locator('[data-rt-side="saved"] .rt-chat p').first(),'color')).toBe(previousInk);await btn('Compare').click();await ex.poll(()=>css(preview,'color')).toBe(ink);await save();await nameLook(name);await btn('Velvet').click();await ex.poll(()=>css(preview,'color')).not.toBe(ink);await btn(name).click();await ex.poll(()=>css(preview,'color')).toBe(ink);if(await btn('Save').isEnabled())await save();await shot('panel');
    await go(chat);await para.waitFor();await live('Arial',ink);const narrow=await width(),composer=p.locator('[data-slot="composer-surface"]:visible').first(),radius=await css(composer,'borderTopLeftRadius');await editor.fill('QA draft');await ex(editor).toContainText('QA draft');await editor.fill('');
    await open();await tab('Typography');await btn('Max').click();await layout();await set('Rounded composer',false);await save();await go(chat);await ex.poll(width).toBeGreaterThan(narrow+2);await ex.poll(()=>css(composer,'borderTopLeftRadius')).not.toBe(radius);const max=await width();
    await open();await tab('Typography');await btn('55').click();await layout();await set('Rounded composer',true);await save();await go(chat);await ex.poll(width).toBe(narrow);await ex.poll(()=>css(composer,'borderTopLeftRadius')).toBe(radius);
    const table=msg.locator('table'),pre=msg.locator('pre').first();await ex(table.locator('tbody tr')).toHaveCount(2);await table.hover();await ex(msg.locator('[data-rt-table-tools] button').first()).toBeVisible();const rows=table.locator('tbody tr');A.notEqual(await css(rows.nth(1),'backgroundColor'),await css(rows.first(),'backgroundColor'));A.equal(await css(pre,'whiteSpace'),'pre-wrap');A.equal(await css(pre,'overflowWrap'),'anywhere');await shot('chat');
    for(const wanted of [false,true]){await open();await layout();await set('Short answers',wanted);await go(chat);await send(wanted);}
    return {width55:narrow,widthMax:max,radius,...await live('Arial',ink)};
  }
  return {go,editor,open,flip,send,seed,snapshot,live,exercise,noQuick};
};
