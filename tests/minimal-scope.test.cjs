'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'), path=require('node:path');
const {host,launch,expect}=require('./polish-visual-host.cjs');

// Offline renderer with SDK components and a mock host, not an installed Desktop.
const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
const open=host(bundle,true);
async function withPage(check){
  const browser=await launch();
  try{const {p,close}=await open(browser);try{await check(p);}finally{await close();}}finally{await browser.close();}
}

// V8.2 Layout: eight sibling groups (#layout-<id>); only Chat starts open.
async function openLayoutGroup(p,id){
  await p.getByRole('tab',{name:'Layout',exact:true}).click();
  const group=p.locator('#layout-'+id);await expect(group).not.toHaveAttribute('open');
  await group.locator(':scope > summary').click();await expect(group).toHaveAttribute('open');
}

test('Layout: the SDK Visibility menu and its items keep their native geometry outside the panel',()=>withPage(async p=>{
  await openLayoutGroup(p,'scrollbar');
  await p.getByRole('switch',{name:'Customize scrollbar'}).click();
  await p.getByRole('combobox',{name:'Visibility'}).click();
  const menu=p.getByRole('listbox');await expect(menu).toBeVisible();
  const {enabled,native,outside}=await menu.evaluate(el=>{
    const layout=document.querySelector('style[id$="-duzen"]').sheet;
    const paint=()=>[el,el.querySelector('[role=option]')].map(n=>[getComputedStyle(n).borderRadius,getComputedStyle(n).boxShadow]);
    const enabled=paint();layout.disabled=true;const native=paint();layout.disabled=false;
    return {enabled,native,outside:!el.closest('.rt-panel')};
  });
  assert.ok(outside);assert.deepEqual(enabled,native);
  await p.getByRole('option',{name:'Always',exact:true}).click();
  await expect(p.getByRole('combobox',{name:'Visibility'})).toHaveText('Always');
}));

// The offline host has no Tailwind, so SelectTrigger's own `text-foreground` painted nothing and the control fell back to UA ButtonText.
// Hermes styles.css: `@theme inline{--color-foreground:var(--dt-foreground)}`; load that one rule so the SDK control is measured with the host's ink.
const hostInk=':root{--color-foreground:var(--dt-foreground)}@layer utilities{.text-foreground{color:var(--color-foreground)}}';
for(const scheme of ['light','dark'])test('Compare uses host control ink while its two papers and live preview retain draft paint ('+scheme+')',async()=>{
  const browser=await launch();
  try{const {p,close}=await open(browser,{scheme});try{await compareInk(p);}finally{await close();}}finally{await browser.close();}
});
async function compareInk(p){
  await p.addStyleTag({content:hostInk});
  await p.getByRole('button',{name:'Beacon',exact:true}).click();
  await p.getByRole('button',{name:'Compare',exact:true}).click();
  // Inline Compare: no modal, so the source control is the SDK Select and the single preview steps aside.
  const compare=p.locator('.rt-preview-workspace .rt-compare-content'), papers=compare.locator('.rt-compare-paper');await expect(papers).toHaveCount(2);
  await expect(p.getByRole('dialog')).toHaveCount(0);await expect(p.locator('#rt-preview')).toHaveCount(0);
  const select=compare.getByRole('combobox',{name:'Content source'});await expect(select).toHaveText('Built-in sample');
  const control=await select.evaluate(el=>getComputedStyle(el).color);
  assert.equal(control,await p.locator('.rt-panel').evaluate(el=>getComputedStyle(el).color));
  // Peer: the same host class on a control outside the panel, so no panel rule may repaint the SDK trigger.
  const peer=await p.evaluate(()=>{const b=document.createElement('button');b.className='text-foreground';document.body.append(b);const ink=[getComputedStyle(b).color,getComputedStyle(document.documentElement).getPropertyValue('--dt-foreground')];b.remove();return ink});
  assert.equal(control,peer[0]);assert.match(peer[1],/^#[0-9a-f]{6}$/i);await expect(select).toHaveClass(/(^| )text-foreground( |$)/);
  const [saved,draft]=await papers.evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n.querySelector('.rt-chat p')).color));
  assert.notEqual(saved,draft);
  await p.keyboard.press('Escape');await expect(compare).toHaveCount(0);await expect(p.locator('#compare')).toBeFocused();
  assert.equal(await p.locator('#rt-preview > .rt-chat p').first().evaluate(n=>getComputedStyle(n).color),draft);
}

test('Graphite selection belongs to chat, not Settings text or another plugin',()=>withPage(async p=>{
  await p.getByRole('button',{name:'Graphite',exact:true}).click();await p.getByRole('button',{name:'Save',exact:true}).click();
  await expect(p.locator('.rt-foot [aria-live]')).toHaveText('Saved');
  const selection=el=>getComputedStyle(el,'::selection').backgroundColor;
  const panel=await p.locator('.rt-panel h1').evaluate(selection);
  const sibling=await p.evaluate(()=>{const el=document.createElement('span');document.body.append(el);const color=getComputedStyle(el,'::selection').backgroundColor;el.remove();return color});
  await p.evaluate(()=>qa.openChat());const chat=await p.locator('#fixture-A .prose p').first().evaluate(selection);
  assert.notEqual(chat,'rgba(0, 0, 0, 0)');assert.equal(sibling,'rgba(0, 0, 0, 0)');assert.equal(panel,sibling);
}));

test('Calm: matching notice and code-card markup is painted only in a chat surface',()=>withPage(async p=>{
  await p.getByRole('button',{name:'Calm',exact:true}).click();await p.getByRole('button',{name:'Save',exact:true}).click();
  await expect(p.locator('.rt-foot [aria-live]')).toHaveText('Saved');await p.evaluate(()=>qa.openChat());
  const sides=await p.evaluate(()=>{
    // billing-banner.tsx and code-card.tsx use these same public DOM shapes.
    const read=root=>{const block=document.createElement('section');block.style.color='rgb(11, 22, 33)';
      block.innerHTML='<span class="truncate"><span class="text-muted-foreground/80">Notice</span></span><div data-slot="code-card"></div>';
      root.append(block);const paint=[getComputedStyle(block.querySelector('span > span')).color,getComputedStyle(block.lastElementChild).borderRadius];block.remove();return paint;};
    return [read(document.body),read(document.querySelector('#fixture-A'))];
  });
  assert.deepEqual(sides[0],['rgb(11, 22, 33)','0px']);assert.deepEqual(sides[1],['rgb(89, 93, 96)','12px']);
}));

test('Settings chrome uses host surface tokens without recoloring the reading paper',()=>withPage(async p=>{
  const colors=await p.evaluate(()=>{
    const surface=sel=>getComputedStyle(document.querySelector(sel)).backgroundColor;
    const preview=surface('#rt-preview');document.documentElement.style.setProperty('--ui-bg-editor','rgb(241, 242, 243)');
    return [surface('.rt-side'),surface('#rt-preview')===preview];
  });
  assert.deepEqual(colors,['rgb(241, 242, 243)',true]);
}));

test('Increased contrast uses full host ink for preference labels and the inspector border',()=>withPage(async p=>{
  await p.getByRole('tab',{name:'Accessibility',exact:true}).click();await p.emulateMedia({contrast:'more'});
  const measured=await p.getByRole('switch',{name:'System colors'}).evaluate(el=>{
    const side=el.closest('.rt-side');return [getComputedStyle(side).color,getComputedStyle(el.closest('.setting')).color,getComputedStyle(side).borderTopColor];
  });
  assert.equal(measured[1],measured[0]);assert.equal(measured[2],measured[0]);
}));

test('SDK preset selection has a non-color cue and a keyboard outline in forced colors',()=>withPage(async p=>{
  await openLayoutGroup(p,'corners-borders');
  const soft=p.getByRole('button',{name:'Soft',exact:true});await soft.click();await expect(soft).toHaveAttribute('aria-pressed','true');
  await p.emulateMedia({forcedColors:'active'});await soft.press('Tab');await p.keyboard.press('Shift+Tab');await expect(soft).toBeFocused();
  const state=await soft.evaluate(el=>{const css=getComputedStyle(el);return [css.textDecorationLine,css.outlineStyle,css.boxShadow]});
  assert.deepEqual(state,['underline','solid','none']);
}));
