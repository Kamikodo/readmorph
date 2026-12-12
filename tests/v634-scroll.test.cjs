'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const files = ['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps',
  'addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'];
const layout = Function(files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n')+'\nreturn appLayoutCSS')();
const css = layout({}), portal = layout({},true);
test('Portal skips duplicate Classic bubble matching',()=>{
  assert.match(css,/button:has\(> \.codicon\)/);
  assert.doesNotMatch(portal,/button:has\(> \.codicon\)|:has\(> button\.composer-human-message/);
  assert.match(portal,/button\[data-slot='tooltip-trigger'\]/);
});
test('Portal bubble tail preserves edit, restore and stop states', {skip:!fs.existsSync('/Applications/Google Chrome.app')},async()=>{
  const browser=await require('./polish-visual-host.cjs').launch();
  try {
    const p=await browser.newPage();
    await p.setContent(`<html data-shell="portal"><style>${portal}</style>
      <div data-slot="aui_user-bubble-actions"><div data-context-menu-skip>
      <button class="composer-human-message" aria-label="Edit"></button><span></span>
      <div class="bottom-2"><span data-rt-bubble-tools><button data-rt-bubble-tool="edit"></button></span>
      <button id="restore" data-slot="tooltip-trigger"><svg class="codicon"></svg></button>
      <button id="stop"></button></div></div></div></html>`);
    const edit=p.locator('[data-rt-bubble-tool]');
    assert.equal(await edit.isVisible(),true);
    await p.locator('.composer-human-message').evaluate(el=>el.removeAttribute('aria-label'));
    assert.equal(await edit.isVisible(),false);
    await p.locator('.composer-human-message').evaluate(el=>el.setAttribute('aria-label','Edit'));
    assert.equal(await edit.isVisible(),true);
    assert.equal(await p.locator('#restore').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
    assert.equal(await p.locator('#stop').evaluate(el=>getComputedStyle(el).width),'28px');
  } finally {await browser.close()}
});
