'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the shipped CSS generator without a Desktop installation or a user profile.
const bundle = fs.readFileSync(path.join(__dirname, '../desktop/plugin.js'), 'utf8');
const layout = vm.runInNewContext(bundle.split(/^import /m)[0] + '\n;okumaDuzeni');
test('55ch prose and 125% code keep independent width and font-size rules', () => {
  const css = layout.css('.synthetic', { lineWidthCh: 55, codeSize: 125 });
  assert.ok(css.includes('max-width: min(100%, 55ch)'), 'prose must use actual font characters');
  assert.ok(css.includes('--rt-prose-width: 55ch'));
  assert.ok(css.includes('[data-slot="code-card"] { max-width: min(100%, var(--rt-prose-width))'));
  assert.ok(css.includes('pre code { font-size: 1.25em; }'));
  const unlimited = layout.css('.synthetic', { lineWidthCh: 'max', codeSize: 125 });
  assert.ok(!unlimited.includes('var(--rt-prose-width)'));
  assert.ok(unlimited.includes('pre code { font-size: 1.25em; }'));
});
