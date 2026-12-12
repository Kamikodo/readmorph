const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

test('The install package includes exactly the offline README images', t => {
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'readmorph-package-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const out = path.join(root, 'stage');
  const build = (...args) => execFileSync(process.execPath, [path.resolve(__dirname,'../scripts/build.mjs'), ...args, out]);
  build();
  build('--check');
  const md = fs.readFileSync(path.join(out, 'README.md'), 'utf8');
  const refs = new Set([...md.matchAll(/(?:src="|!\[[^\]]*\]\()([^")]+\.png)/g)].map(m => m[1]));
  assert.ok(refs.size);
  const files = fs.readdirSync(out, {recursive:true, withFileTypes:true})
    .filter(entry => entry.isFile()).map(entry => path.relative(out,path.join(entry.parentPath,entry.name)).split(path.sep).join('/'));
  assert.deepEqual(new Set(files.filter(f => f.startsWith('assets/'))), refs);
  assert.ok(!files.some(f => /^(src|scripts|tests)\//.test(f)));
});
