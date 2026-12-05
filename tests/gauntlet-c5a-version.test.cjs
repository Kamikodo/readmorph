'use strict';
// One version everywhere a package names it: VERSION, plugin.yaml, the bundle banner, the dashboard manifest,
// the third-party notices title and every Readmorph-<version>.zip the guides tell you to build or install.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {bundle}=require('./gauntlet-harness.cjs');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('VERSION, plugin.yaml, bundle banner, dashboard manifest, notices and ZIP names agree',()=>{
  const v=read('VERSION').trim();A.match(v,/^\d+\.\d+\.\d+$/);
  A.equal(/^version: (.+)$/m.exec(read('plugin.yaml'))?.[1],v,'plugin.yaml');
  A.equal(/^\/\/ Version: (.+)$/m.exec(bundle)?.[1],v,'bundle banner');
  A.match(bundle,/^\/\/ Version: .+\n\/\/ Build: [0-9a-f]{12}\n/m,'build id under the version');
  A.equal(JSON.parse(read('dashboard/manifest.json')).version,v,'dashboard/manifest.json');
  A.equal(/^Readmorph (\S+) — third-party notices$/m.exec(read('THIRD_PARTY_NOTICES'))?.[1],v,'THIRD_PARTY_NOTICES');
  for(const f of ['docs/INSTALL.md','DEVELOPMENT.md']){
    const names=[...read(f).matchAll(/Readmorph-(\d+\.\d+\.\d+)\.zip/g)].map(m=>m[1]);
    A.ok(names.length>0,f+' names a ZIP');A.deepEqual([...new Set(names)],[v],f);
  }
});
