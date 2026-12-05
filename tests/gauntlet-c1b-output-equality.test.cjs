'use strict';
// Output equality for the sweep speed-ups: the bundle built from src/ and the bundle at a base tag (default gauntlet-kabul-0)
// must leave the very same DOM in real Chrome (offline fixture host of tests/bench) after mount, a stream, a theme switch and a resize.
// RT_EQUALITY_BASE=<git ref> picks another base. Skipped when the base ref or the Chrome/Playwright runtime is missing.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),base=process.env.RT_EQUALITY_BASE||'gauntlet-kabul-0';
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});
let lib,baseBundle,skip=false;
try{lib=require('./bench/lib.cjs');baseBundle=git('show',`${base}:desktop/plugin.js`);}catch(e){skip=`needs ${base} and the bench runtime: ${String(e.message).split('\n')[0]}`;}

// Beyond the bench chat: a wide table (pinned first column), a hand-sized one, a reply with two cards (shared width), a card that fits, a clamped bubble.
const cells=(n,t)=>Array.from({length:n},(_,i)=>`<${t}>${t==='th'?'Heading':'value'} ${i} with some longer words</${t}>`).join('');
const extra=`<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="x1"><div data-slot="aui_assistant-message-content"><div class="aui-md prose">
<div class="aui-md-table"><table><thead><tr>${cells(10,'th')}</tr></thead><tbody><tr>${cells(10,'td')}</tr><tr>${cells(10,'td')}</tr></tbody></table></div>
<div class="aui-md-table"><table class="table-fixed"><colgroup><col style="width:30%"><col style="width:70%"></colgroup><thead><tr><th>Name</th><th>A long header text</th></tr></thead><tbody><tr><td>a</td><td>1</td></tr></tbody></table></div>
<div data-slot="code-card"><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code>short()</code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>
<div data-slot="code-card"><div data-slot="code-card-body"><div class="overflow-y-auto" style="max-height:121px;overflow-y:auto"><pre><code>${Array.from({length:20},(_,i)=>'const wider_line_number_'+i+' = 1;').join('\n')}</code></pre></div><div><button type="button" aria-expanded="false">Expand</button></div></div></div>
</div></div></div>
<div data-slot="aui_user-message-root"><div data-slot="aui_user-bubble-actions"><div data-context-menu-skip><button type="button" class="composer-human-message" aria-label="Edit"><div class="sticky-human-clamp" data-clamped="true" style="max-height:3.2lh;overflow:hidden"><div data-slot="aui_user-message-text">${'A clamped message line that keeps going. '.repeat(12)}</div></div></button><div class="absolute bottom-2"><time>13:00</time></div></div></div></div>`;

async function snapshots(browser,A0,bundle,chat){
  const A1={...A0,files:{...A0.files,'/plugin.js':bundle}},pg=await lib.openPage(browser,A1),out={};
  const snap=async name=>{await pg.p.evaluate(()=>bench.frames(3));await pg.p.waitForTimeout(100);out[name]=await pg.p.evaluate(()=>document.documentElement.outerHTML);};
  try{
    await pg.p.evaluate(()=>bench.load(true));
    await pg.p.waitForFunction(()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'));
    await pg.p.evaluate(()=>qa.openChat('A',1));
    await pg.p.evaluate(h=>bench.mountLong(h),chat.html+extra);await snap('mount');
    await pg.p.evaluate(lib.streamInPage,{steps:120});await snap('stream');
    await pg.p.evaluate(()=>qa.sdk.requestTheme('okuma-temasi-grafit'));await snap('theme');
    await pg.p.setViewportSize({width:1000,height:800});await snap('resize');
    if(pg.issues.length)throw Error('page issues: '+pg.issues.slice(0,3).join(' | '));
    return out;
  }finally{await pg.close();}
}

test(`sweeps leave the same DOM as ${base} after mount, stream, theme switch and resize`,{skip,timeout:240000},async()=>{
  const A0=lib.assets(),chat=lib.longChat(1000),browser=await lib.launch();
  const now=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8'});
  try{
    const before=await snapshots(browser,A0,baseBundle,chat),again=await snapshots(browser,A0,baseBundle,chat),after=await snapshots(browser,A0,now,chat);
    for(const k of Object.keys(before)){
      A.equal(again[k],before[k],`the base itself is not deterministic at ${k}; the comparison would mean nothing`);
      // Non-vacuous: the marks under test are in the page.
      if(k==='mount')for(const m of ['data-rt-pin','data-cs-code-fits','data-cs-code-fade','--rt-code-width','--rt-clamp-width','data-rt-bubble-tools','--rt-fixed-min'])A.ok(before[k].includes(m),`${m} missing at mount`);
      if(after[k]!==before[k]){let i=0;while(after[k][i]===before[k][i])i++;A.fail(`${k}: differs at ${i}: base …${before[k].slice(i-120,i+120)}… now …${after[k].slice(i-120,i+120)}…`);}
    }
  }finally{await browser.close();}
});
