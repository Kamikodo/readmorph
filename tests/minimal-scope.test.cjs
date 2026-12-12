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
for(const scheme of ['light','dark'])test('Compare uses host control ink; held it paints Saved and released the draft ('+scheme+')',async()=>{
  const browser=await launch();
  try{const {p,close}=await open(browser,{scheme});try{await compareInk(p);}finally{await close();}}finally{await browser.close();}
});
async function compareInk(p){
  await p.addStyleTag({content:hostInk});
  await p.getByRole('button',{name:'Beacon',exact:true}).click();
  // Compare is a hold button: no modal, no source picker. It keeps the panel's ink; held, the one preview paints Saved.
  const button=p.locator('#compare'),ink=()=>p.locator('#rt-preview > .rt-chat p').first().evaluate(n=>getComputedStyle(n).color);
  // V6.4: Compare is a text action in the panel's muted ink (not the host's UA ButtonText).
  assert.equal(await button.evaluate(el=>getComputedStyle(el).color),await p.locator('.rt-panel').evaluate(el=>{const s=document.createElement('span');s.style.color='var(--rt-text-muted)';el.append(s);const c=getComputedStyle(s).color;s.remove();return c;}));

  const draft=await ink(),r=await button.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
  await expect(p.getByRole('dialog')).toHaveCount(0);await expect(p.locator('.rt-preview-workspace [role=combobox]')).toHaveCount(0);await expect(p.locator('.rt-preview-workspace .preview')).toHaveCount(1);
  await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(1);const saved=await ink();assert.notEqual(saved,draft);
  await p.waitForTimeout(320);await p.mouse.up();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(0);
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
    // Mix the host chrome with the background seed. The reading paper must stay independent.
    const preview=surface('#rt-preview');document.documentElement.style.setProperty('--ui-bg-chrome','rgb(241, 242, 243)');
    document.documentElement.style.setProperty('--theme-background-seed','rgb(255, 255, 255)');
    const probe=document.createElement('div');probe.style.background='color-mix(in srgb,rgb(241,242,243) 40%,white)';
    document.body.append(probe);
    return [surface('.rt-panel')===getComputedStyle(probe).backgroundColor,surface('.rt-side'),surface('#rt-preview')===preview];
  });
  assert.deepEqual(colors,[true,'rgba(0, 0, 0, 0)',true]);
}));

test('Increased contrast uses full host ink for preference labels and the inspector border',()=>withPage(async p=>{
  await p.getByRole('tab',{name:'Layout',exact:true}).click();await p.emulateMedia({contrast:'more'});
  const measured=await p.locator('.rt-side .setting [role=switch]').first().evaluate(el=>{
    const side=el.closest('.rt-side');return [getComputedStyle(side).color,getComputedStyle(el.closest('.setting')).color,getComputedStyle(side).borderTopColor];
  });
  assert.equal(measured[1],measured[0]);assert.equal(measured[2],measured[0]);
}));

test('SDK preset selection has a non-color cue and a keyboard outline in forced colors',()=>withPage(async p=>{
  await openLayoutGroup(p,'shape');
  const soft=p.getByRole('button',{name:'Soft',exact:true});await soft.click();await expect(soft).toHaveAttribute('aria-pressed','true');
  await p.emulateMedia({forcedColors:'active'});await soft.press('Tab');await p.keyboard.press('Shift+Tab');await expect(soft).toBeFocused();
  const state=await soft.evaluate(el=>{const css=getComputedStyle(el);return [css.textDecorationLine,css.outlineStyle,css.boxShadow]});
  assert.deepEqual(state,['underline','solid','none']);
}));
