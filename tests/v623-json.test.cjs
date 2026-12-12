'use strict';
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const req=require('node:module').createRequire(path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/package.json'));
const {JSDOM}=req('jsdom');
const src=name=>fs.readFileSync(path.join(__dirname,'../src/addons',name+'.js'),'utf8');
const colors=Function(src('dom-sweeps')+'\n'+src('color-extras')+'\nreturn renkEkleri;')();
const dense=n=>'['+'0,'.repeat(n-1)+'0]';

test('JSON parts cap includes punctuation, strings and one node per whitespace run',()=>{
  const limit=dense(511)+' '.repeat(100000);
  const tokens=colors.jsonTokens(limit);
  A.equal(tokens.length,1024);
  A.equal(tokens.map(([,value])=>value).join(''),limit);
  for(const text of [dense(512),dense(4096),dense(99999),'['+'"x",'.repeat(4095)+'"x"]','{}\n'.repeat(3000),'['+'/*x*/'.repeat(8191)+']'])
    A.equal(colors.jsonTokens(text),null);
  for(const text of ['{"k": -1.23e-5, "s":"a:b","a":[true,false,null]}','[1,/*note*/]\n','{}\n[2]','['+' '.repeat(199998)+']'])
    A.equal(colors.jsonTokens(text).map(([,raw])=>raw).join(''),text);
  A.equal(colors.jsonTokens('['+' '.repeat(199999)+']'),null);
});

test('a recycled code block keeps original dense content, recolors small JSON and restores host nodes',async t=>{
  const {window:w}=new JSDOM('<section data-chat-surface><div class="aui-md"><div data-slot="code-card"><code></code></div></div></section>');
  t.after(()=>w.close());
  const d=w.document,code=d.querySelector('code'),huge=d.createElement('span'),small=d.createElement('span');
  huge.textContent=dense(99999);small.textContent='{"key": 1}';
  const jobs=new Map();let id=0;
  w.setTimeout=w.requestAnimationFrame=fn=>{jobs.set(++id,fn);return id;};
  w.clearTimeout=w.cancelAnimationFrame=k=>jobs.delete(k);
  const drain=async()=>{for(let i=0;i<10;i++){
    await new Promise(setImmediate);if(!jobs.size)return;
    for(const [k,fn] of [...jobs]){jobs.delete(k);fn();}
  }A.fail('did not settle');};
  code.append(huge);
  const stop=colors.attach(d);
  await drain();
  A.equal(code.firstChild,huge);A.equal(code.dataset.rtJson,undefined);
  code.replaceChildren(small);await drain();
  A.equal(code.querySelector('.rt-j-key').textContent,'"key"');
  code.replaceChildren(huge);await drain();
  A.equal(code.firstChild,huge);A.equal(code.dataset.rtJson,undefined);
  code.replaceChildren(small);await drain();
  A.equal(code.dataset.rtJson,'1');
  stop();await drain();
  A.equal(code.firstChild,small);A.equal(code.dataset.rtJson,undefined);
});
