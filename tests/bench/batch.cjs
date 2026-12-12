'use strict';
// One offline run. Keep timing passes serial and separate from the regression suite.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {root,median,sha}=require('./lib.cjs');
const replay=process.argv[2]==='--summary';
const out=replay?path.resolve(process.argv[3]):fs.mkdtempSync(path.join(os.tmpdir(),'readmorph-chat-'));
const bundle=sha(fs.readFileSync(path.join(root,'desktop/plugin.js'),'utf8'));
const run=(...args)=>execFileSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:32<<20});
console.log(out);
run('scripts/build.mjs','--check');
const summaries=[];
for(const mode of ['mixed','plain']){
  const file=path.join(out,mode+'.jsonl');
  if(!replay)fs.writeFileSync(file,run('tests/bench/paired625.cjs',...(mode==='mixed'?['--activity']:[])),{flag:'wx'});
  const [meta,...rows]=fs.readFileSync(file,'utf8').trim().split('\n').map(s=>JSON.parse(s));
  assert.equal(meta.current,bundle);
  assert.equal(meta.mixed,mode==='mixed');
  assert.equal(rows.length,8);
  assert.equal(new Set(rows.map(r=>r.hash)).size,1);
  assert.equal(new Set(rows.map(r=>r.theme)).size,1);
  for(const key of ['before','after']){
    const values=rows.filter(r=>r.key===key);
    assert.deepEqual(values.map(r=>r.pair),[1,2,3,4]);
    const result={mode,key};
    for(const name of ['task','script','layout','p95']){
      assert.ok(values.every(r=>Number.isFinite(r[name])));
      result[name]=Number(median(values.map(r=>r[name])).toFixed(3));
    }
    result.longtasks=values.reduce((sum,r)=>sum+r.longtasks,0);
    summaries.push(result);
  }
}
console.table(summaries);
if(!replay){
  const files=fs.readdirSync(path.join(root,'tests')).filter(n=>n.endsWith('.test.cjs')).map(n=>'tests/'+n);
  const fd=fs.openSync(path.join(out,'tests.log'),'wx');
  try{execFileSync(process.execPath,['--test','--test-concurrency=4',...files],{cwd:root,stdio:['ignore',fd,fd]});}
  finally{fs.closeSync(fd);console.log(fs.readFileSync(path.join(out,'tests.log'),'utf8').slice(-600));}
}
