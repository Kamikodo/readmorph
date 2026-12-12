'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const parts=['addons/text-colors.js','addons/reading-layout.js','addons/codex-style.js','addons/layout.js','addons/table-code.js','addons/graphite-colors.js','model.js','addons/sidebar-v6.js','theme-css.js','picker.js','panel/messages.js','panel/native-controls.js','panel/icons.js','panel/controls.js','panel/native-shell.js','panel/unified-compare.js','panel/contrast-view.js'];
const h=(type,props,...children)=>({type,props:props??{},children:children.flat(Infinity)});
const nodes=n=>n?.type?[n,...n.children.flatMap(nodes)]:[];
const load=(result,env={})=>Function(...Object.keys(env),parts.map(src).join('\n')+'\n'+result)(...Object.values(env));
const {preset,model,worst,fixPalette,codeCardBg,allRoles}=load('return {preset,model:nativePreviewModel,worst:previewWorstPair,fixPalette,codeCardBg,allRoles}');
test('Integrated view: announced minimum and edit action use the same role in both code modes',()=>{
  const view=Function('h',parts.map(src).join('\n')+'\nreturn unifiedContrastView')(h);
  const d=preset('Calm');d.light.textRoles.link='#F8F8F8';
  for(const codeColors of [undefined,false]){d.codeColors=codeColors;let target;
    const tree=nodes(view({h,draft:d,side:'light',openColor:k=>target=k}));
    const text=n=>typeof n==='string'?n:[].concat(n?.children??[]).flat(Infinity).map(text).join('');
    // V6 CO-04: a setting row; the pair, then "ratio · level"; the failing ratio is marked; one secondary Edit color button.
    assert.equal(text(tree.find(n=>n.props.role==='status')),'Links / Background 1.00:1 · Below AA');
    assert.equal(tree.find(n=>n.props.className==='rt-ratio').props['data-pass'],'false');
    // V6.4: Edit color is a text action at the end of the one-line pair row; its name keeps the role.
    const edit=tree.filter(n=>n.type==='button');assert.equal(edit.length,1);assert.match(edit[0].props.className,/\brt-contrast-edit\b/);assert.match(edit[0].props.className,/\brt-text-action\b/);
    assert.equal(edit[0].props['aria-label'],'Edit color · Links');

    edit[0].props.onClick();assert.equal(target,'link');
  }
});
const paint=(d,side='light',scale=100)=>model(d,side,scale,{nativeMode:side,resolvedMode:side,inheritedLine:1.5});
for(const mode of ['Theme','Hermes'])test('Calm light: '+mode+' code colors do not hide an unreadable edited link',()=>{
  const d=preset('Calm',100,'light');if(mode==='Hermes')d.codeColors=false;
  d.light.textRoles.link='#F8F8F8';const s=paint(d).style;
  assert.equal(s['--links'],s['--rt-painted-bg']);
  const p=worst(d,'light');assert.equal(p.ratio,1);assert.deepEqual([p.ink,p.bg,p.edit],['link','bg','link']);
  for(const k of ['link',undefined]){const q={...d,light:fixPalette(d.light,k,d.family,'light')};assert.ok(worst(q,'light').ratio>=4.5);}
});
test('Beacon painted code card, inline size and chat scale follow their separate controls',()=>{
  const d=preset('Beacon');for(const side of ['light','dark']){
    assert.equal(paint(d,side).style['--rt-code-card'],codeCardBg(d[side]));
    assert.notEqual(codeCardBg(d[side]),d[side].surface);
    d.readingLayout.codeSize=80;const a=paint(d,side);d.readingLayout.codeSize=125;const b=paint(d,side);
    assert.equal(a.style['--rt-inline-size'],b.style['--rt-inline-size']);assert.notEqual(a.style['--rt-code-size'],b.style['--rt-code-size']);
    assert.notEqual(b.chatStyle.fontSize,paint(d,side,175).chatStyle.fontSize);
  }
});
test('forced colors: system inks belong to their own model; Original and invalid paint have no numeric minimum',()=>{
  const saved=preset('Beacon');
  globalThis.matchMedia=()=>({matches:true});
  try{assert.equal(worst(saved,'dark'),null);assert.equal(paint(saved,'dark').style['--links'],'LinkText');assert.equal(paint(saved,'dark').style['--rt-code-card'],'Canvas');}finally{delete globalThis.matchMedia;}
  assert.equal(paint(saved,'dark').style['--links'],saved.dark.textRoles.link);
  // The retired opt-in switches no longer switch the sample to system inks.
  for(const flag of ['systemColors','highContrast'])assert.equal(paint({...saved,unified:{[flag]:true}},'dark').style['--links'],saved.dark.textRoles.link);
  assert.equal(worst({family:'Current'},'light'),null);saved.light.highlight='red';assert.equal(worst(saved,'light'),null);
});
test('stripe alpha reads once on Calm paper; decorative hairline is never a text failure',()=>{
  const d=preset('Calm');d.light.tableStripe='#000000D0';d.light.tableLine='#00000000';
  const p=worst(d,'light');assert.deepEqual([p.ink,p.bg,p.edit],['text','tableStripe','tableStripe']);
  assert.equal(p.ratio.toFixed(2),'1.02');assert.equal(worst(d,'light',{},'tableLine').ratio,1);
  assert.notEqual(worst(d,'light',{stripedRows:false}).edit,'tableStripe');
  assert.equal(worst(d,'light',{stripedRows:false},'tableStripe'),null);
});
const pickerEnv=(k,d,extra={})=>({h,draft:d,side:'light',family:d.family,current:d.family==='Current',colorKey:k,roleColor:()=> '#F8F8F8',previousColor:'#224466',hexDraft:null,opacityDraft:null,colorFormat:'HEX',pickState:null,paletteBase:null,hardToRead:[],layoutDraft:{},surfacesFor:()=>[],say(){},closeColor(){},setColorFormat(){},section:(title,c)=>h('header',{},title,c),...extra});
function picker(env){return nodes(load(src('panel/color-picker.js')+'\nreturn pickerView()',{lucideRotateCCW:[],...env}));}
test('picker shows the same 1:1 as the minimum pair, with one split sample naming both colors',()=>{
  const d=preset('Calm');d.light.textRoles.link='#F8F8F8';const tree=picker(pickerEnv('link',d,{hardToRead:['light:link']}));
  assert.deepEqual(tree.find(n=>n.props.id==='ratio').children,['1.00:1']);
  // V6 CO-06: no Previous/Current row; the two halves of one sample keep both names and values as text.
  assert.deepEqual(tree.filter(n=>n.props.role==='img').map(n=>[n.props.id,n.props['aria-label']]),[['previousSwatch','Previous color: #224466'],['currentSwatch','Current color: #F8F8F8']]);
  assert.ok(!tree.some(n=>n.props.className==='rt-picker-swatches'));
  // V6 CO-05: one header row, Back (with the tab name) / role name.
  assert.ok(tree.some(n=>n.props.id==='closePicker'&&n.props['aria-label']==='Back to colors'));assert.ok(tree.some(n=>n.props.className==='rt-crumb'));
  assert.ok(tree.some(n=>n.type==='button'&&n.children.includes('Fix')));
});
test('all fifteen Original inspectors are read-only except Bold',()=>{
  assert.equal(allRoles.length,15);
  for(const [k] of allRoles){const tree=picker(pickerEnv(k,{family:'Current'}));
    assert.equal(tree.find(n=>n.props['aria-label']==='HEX color').props.readOnly,k!=='label');
    assert.equal(tree.some(n=>n.props.className==='spectrum'),k==='label');
  }
});
test('opacity is present and editable at 100% only for the three alpha roles',()=>{
  const d=preset('Calm');for(const [k] of allRoles)for(const theme of [d,{family:'Current'}]){
    const tree=picker(pickerEnv(k,theme)),controls=tree.filter(n=>['Opacity','Opacity (%)'].includes(n.props['aria-label']));
    assert.equal(controls.length,theme===d&&['highlight','tableStripe','tableLine'].includes(k)?2:0,k);
    for(const c of controls){assert.equal(c.props.value,100);assert.ok(!c.props.disabled);}
    assert.ok(!tree.some(n=>n.children.includes('This role requires an opaque color.')));
  }
});
test('invalid hex or opacity blocks Save, while allowed alpha and valid format round trips pass',()=>{
  const check=load('return pickerDraftProblem');
  for(const k of ['highlight','tableStripe','tableLine'])for(const alpha of ['00','38','80','FE','FF']){
    const c='#476B99'+alpha;for(const f of ['HEX','RGB','HSL']){
      const raw=load('return formatColor(c,f)',{c,f});assert.equal(check(k,raw,null),'');
    }
  }
  assert.ok(check('link','#F8F8F880',null));assert.ok(check('highlight','#12345Z',null));
  for(const x of ['',-1,101])assert.ok(check('tableStripe',null,x));assert.equal(check(null,null,101),'');
});
test('offline inspector: painted Calm link, aligned swatches, invalid Save and both repair actions',async t=>{
  const {host,launch,expect}=require('./polish-visual-host.cjs');
  const bundle=require('node:child_process').execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
  const browser=await launch();let close;t.after(async()=>{try{await close?.();}finally{await browser.close();}});
  const fixture=await host(bundle,true)(browser),p=fixture.p;close=fixture.close;
  const btn=name=>p.getByRole('button',{name,exact:true}),link=p.locator('#rt-preview .chat a').first();
  await btn('Calm').click();await p.getByRole('tab',{name:'Colors'}).click();await expect(p.locator('[data-role]')).toHaveCount(15);
  const inspector=p.locator('aside #picker'),field=inspector.getByRole('textbox');
  await p.locator('[data-role="link"]').click();await field.fill('#12345Z');await expect(btn('Save')).toBeDisabled();await expect(field).toHaveAttribute('aria-invalid','true');
  await expect(inspector).toContainText('Contrast unavailable');await expect(inspector.locator('#ratio')).toHaveCount(0);
  const status=p.locator('.rt-foot [role=status]');await expect(status).toHaveAttribute('aria-live','polite');
  await expect(field).toHaveAccessibleDescription('Enter a valid color.');await expect(p.getByText('Enter a valid color.',{exact:true})).toHaveCount(1);
  await inspector.getByRole('alert').focus();await expect(inspector.getByRole('alert')).toBeFocused();
  const a=await inspector.locator('#previousSwatch').boundingBox(),b=await inspector.locator('#currentSwatch').boundingBox();
  assert.ok(a&&b&&a.height===28&&a.y===b.y&&Math.abs(a.width-b.width)<1&&Math.abs(a.x+a.width-b.x)<1&&Math.abs(a.width+b.width-28)<1,JSON.stringify([a,b]));
  for(const action of ['Fix','Fix all']){
    if(action==='Fix all'){await btn('Back to colors').click();await btn('Hermes').click();await p.locator('[data-role="link"]').click();}
    await field.fill('#F8F8F8');await field.press('Enter');await expect(link).toHaveCSS('color','rgb(248, 248, 248)');
    await expect(p.locator('#rt-preview')).toHaveCSS('background-color','rgb(248, 248, 248)');await expect(inspector.locator('#ratio')).toHaveText('1.00:1');
    await expect(inspector.locator('.contrast')).toContainText('Links / Background');assert.equal((await inspector.innerText()).match(/\d+\.\d+:1/g).length,2);
    if(action==='Fix all'){
      await btn('Back to colors').click();await expect(p.getByRole('region',{name:'Advanced contrast'}).getByRole('status')).toHaveText('Links / Background 1.00:1 · Below AA');
      // V6.12: the Lowest contrast fold opens by itself on failure, with the ratio and level in its summary.
      const fold=p.locator('section.rt-lowest details#colors-contrast-fail');await expect(fold).toHaveAttribute('open','');await expect(fold.locator(':scope>summary')).toContainText('Lowest contrast · 1.00:1 · Below AA');
      await p.locator('[data-role="tableLine"]').click();await expect(inspector.locator('.contrast')).toContainText('Table lines / Background');await expect(inspector).toContainText('Decorative line · no minimum');
      assert.notEqual(await inspector.locator('#ratio').innerText(),'1.00:1');assert.equal((await inspector.innerText()).match(/\d+\.\d+:1/g).length,1);await btn('Back to colors').click();
    }
    await btn(action).press('Enter');await expect(link).not.toHaveCSS('color','rgb(248, 248, 248)');
    if(action==='Fix'){await expect(field).toBeFocused();await expect(inspector.locator('#contrastHint')).toHaveCount(0);}
    else await expect(p.locator('.pane.active .rolegrid [data-role]:focus')).toBeVisible();
  }
  const before=await p.evaluate(()=>qa.stored());await btn('Save').press('Enter');await expect(status).toHaveText('Saved');
  const saved=await p.evaluate(()=>qa.stored());assert.notEqual(saved,before);
  // V6.12: Restore is More → 'Restore defaults…' → a confirmation dialog (Cancel focused); nothing is restored before the confirm.
  const more=btn('More actions');await expect(more).toHaveAttribute('aria-haspopup','menu');await more.press('Enter');
  await p.locator('.rt-menu[role=menu] .rt-menu-item[role=menuitem]').press('Enter');
  const dialog=p.locator('dialog.rt-dialog');await expect(dialog).toHaveAttribute('aria-label','Restore defaults?');await expect(dialog.locator('.rt-cancel')).toBeFocused();
  assert.equal(await p.evaluate(()=>qa.stored()),saved,'opening the dialog restores nothing');
  await dialog.locator('.rt-confirm-restore').press('Enter');await expect(status).toHaveText('Restored');await expect(btn('Undo')).toBeFocused();
  await btn('Undo').press('Enter');await expect(more).toBeFocused();assert.deepEqual(await p.evaluate(()=>JSON.parse(qa.stored())),JSON.parse(saved));
  await expect(p.locator('.rt-panel .rt-foot .rt-byline')).toHaveText('Designed by Kamikodo');
  await p.locator('[data-role="link"]').click();await field.fill('#003377');await field.press('Enter');await btn('Discard').press('Enter');
  await expect(btn('Save')).toBeDisabled();assert.deepEqual(await p.evaluate(()=>JSON.parse(qa.stored())),JSON.parse(saved));
  await p.getByRole('tab',{name:'Themes'}).click();await btn('Beacon').click();
  // V6.4: the code card is in the full example; the compact Themes sample has none.
  /* V6.11: the full example shows without a toggle. */await expect(p.locator('.rt-preview-bar .rt-full-toggle')).toHaveCount(0);

  const cardSelector='.chat pre', bg=el=>getComputedStyle(el).backgroundColor;

  const liveCard=await p.locator('#rt-preview '+cardSelector).first().evaluate(bg);
  const expected=codeCardBg(preset('Beacon').light).slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ');
  assert.equal(liveCard,`rgb(${expected})`);
});
