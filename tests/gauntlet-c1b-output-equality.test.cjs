'use strict';
// Output equality for the sweep speed-ups: the bundle built from src/ and the bundle at a base tag (default gauntlet-kabul-0)
// must leave the very same DOM in real Chrome (offline fixture host of tests/bench) after mount, a stream, a theme switch and a resize.
// RT_EQUALITY_BASE=<git ref> picks another base. Skipped when the base ref or the Chrome/Playwright runtime is missing.
const test=require('node:test'),A=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {canon}=require('./selector-canon.cjs');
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

// gauntlet-c3a moved the text-role layer out of the theme's customCSS into the plugin's own sheet (its computed-style test proves the look is the same).
// Only that move is taken out of the comparison: the new sheet, the four layer blocks of the base's customCSS and the var line per mode that replaced them.
const LAYER_SHEET=/<style id="okuma-temasi-yazi-katmani">[\s\S]*?<\/style>/;
function withoutLayerMove(html){
  let out='',i=0,blocks=0;const key='@layer okuma-yazi-renkleri {';
  for(;;){const j=html.indexOf(key,i);if(j<0){out+=html.slice(i);break}out+=html.slice(i,j);let d=0,k=j;for(;k<html.length;k++){if(html[k]==='{')d++;else if(html[k]==='}'&&!--d){k++;break}}blocks++;i=k;}
  const sheets=(out.match(LAYER_SHEET)||[]).length,vars=(out.match(/^:scope(?::not\(\.dark\)|\.dark) \{--rt-yr-[^}\n]*\}$/gm)||[]).length;
  return {html:out.replace(LAYER_SHEET,'').replace(/^:scope(?::not\(\.dark\)|\.dark) \{--rt-yr-[^}\n]*\}$/gm,'').replace(/\n{2,}/g,'\n'),blocks,sheets,vars};
}

// 1.2.0 added rules for Hermes' redesigned shell only (the Layout copy under :root[data-shell='portal'] and the composer rules keyed on
// [data-redesigned-composer] / [data-portal-composer]). The fixture is Classic markup, so none can match; they are taken out of the
// comparison only after proving they are present and that every selector in them carries one of those Redesign-only keys.
const PORTAL_COPY=/\/\* Redesigned shell: Hermes prefixes[^\n]*\*\/\n[\s\S]*?(?=\/\* Let content receive)/g;
const COMPOSER_RULE=/^[^\n{}]*\[data-(?:redesigned|portal)-composer\][^\n{}]*\{[^{}]*\}\n/gm;
const topLevel=list=>{const out=[];let d=0,cur='';for(const ch of list){if(ch==='('||ch==='[')d++;else if(ch===')'||ch===']')d--;if(ch===','&&!d){out.push(cur);cur='';}else cur+=ch;}return [...out,cur];};
// 1.3.0 adds the message-action toolbar rules for the redesigned shell, one marked block per Readmorph theme; same proof, same removal.
const MESSAGE_ACTIONS=/\/\* Redesigned shell: message actions \*\/\n[\s\S]*?\/\* End of message actions \*\/\n?/g;
function withoutRedesignRules(html){
  const actions=html.match(MESSAGE_ACTIONS)||[];
  for(const c of actions)for(const [,prelude] of c.replace(/^\/\*[^\n]*\*\/\n/,'').replace(/\/\*[^\n]*\*\/\n?$/,'').matchAll(/(?:^|[{}])\s*([^{}]+)\{/g))
    if(!prelude.trim().startsWith('@'))for(const s of topLevel(prelude))A.ok(s.includes("[data-shell='portal']"),'message actions selector: '+s.trim());
  html=html.replace(MESSAGE_ACTIONS,'');
  const copies=html.match(PORTAL_COPY)||[];
  let selectors=0;
  for(const c of copies)for(const [,prelude] of c.replace(/^\/\*[^\n]*\*\/\n/,'').matchAll(/(?:^|\})\s*([^{}]+)\{/g))
    if(!prelude.trim().startsWith('@'))for(const s of topLevel(prelude)){selectors++;A.ok(s.includes("[data-shell='portal']"),'portal copy selector: '+s.trim());}
  const out=html.replace(PORTAL_COPY,'');
  return {html:out.replace(COMPOSER_RULE,''),copies:copies.length,selectors,composer:(out.match(COMPOSER_RULE)||[]).length,actions:actions.length};
}

// The 1.3.1 local build moves the time/action row up under the user's bubble: the row's own margin is 1px (was 9px) and the bubble
// takes no bottom margin. Both are plain declaration changes on two rules that already existed; they are put back to the base's text
// only after proving each is present, so any other difference still fails.
function withoutBubbleGap(html,k){
  const row=/(margin-inline-start: auto !important;\n\s*margin-top: )0\.0625rem( !important;\n\s*justify-content: flex-end !important;)/g;
  const bubble=/(> \.composer-human-message\s*\{\s*padding-right: 0\.875rem !important;) margin-block-end: 0 !important;/g;
  A.ok((html.match(row)||[]).length>=1,`${k}: the row margin is 1px`);A.ok((html.match(bubble)||[]).length>=1,`${k}: the bubble has no bottom margin`);
  const line=/position: static !important;\n  min-height: 0\.875rem;\n  display: flex !important;/g;
  A.ok(line.test(html), 'reserve the Classic action row while distant buttons are absent');
  return html.replace(line,'position: static !important;\n  display: flex !important;').replace(row,'$10.5625rem$2').replace(bubble,'$1');
}

// V6 chat tokens: the shared Layout sheet reads a family's corners, gaps and widths through var(--rt-…, value) hooks whose fallback is the
// value the base wrote, adds a forced-colors frame to the bubble and the code card, and an always-on timeline mark hook (fallback auto).
// Only Kamikodo sets the hooks; the fixture never shows it. Each hook is proved present, then put back to the base's text.
const V6_HOOKS=['--rt-card-radius','--rt-composer-radius','--rt-composer-row-radius','--rt-menu-radius','--rt-menu-row-radius','--rt-meta-mix','--rt-timeline-width'];
function withoutV6Chat(html,k){
  let s=html;
  const forced=/\n@media \(forced-colors: active\) \{\n[^{}\n]*\{\n  border: 1px solid CanvasText(?: !important)?;\n\}\n\}/g;
  A.equal((s.match(forced)||[]).length,2,`${k}: forced-colors frames for the bubble and the code card (the Redesign copy is already taken out)`);s=s.replace(forced,'');
  const gap=/\n  margin-block-end: var\(--rt-status-gap, 0px\);/g;A.ok((s.match(gap)||[]).length>=1,`${k}: status gap hook`);s=s.replace(gap,'');
  const tick='min-inline-size:var(--rt-timeline-target, auto);';A.ok(s.includes(tick),`${k}: timeline mark hook`);s=s.split(tick).join('');
  for(const v of V6_HOOKS){const parts=s.split(`var(${v}, `);A.ok(parts.length>1,`${k}: ${v}`);
    s=parts.map((x,i)=>{if(!i)return x;const j=x.indexOf(')');return x.slice(0,j)+x.slice(j+1);}).join('');}
  return s;
}

// V6.19 adds one Portal palette sheet. Pin its full text so even one unscoped rule fails.
const palette=':root[data-shell="portal"] .hermes-floating-surface[role="dialog"] > [cmdk-root]';
const PALETTE_SHEET=`<style id="okuma-temasi-palette-type">
        ${palette} [cmdk-list] {scroll-padding-block:4px}
        ${palette} [cmdk-item] {font-size:0.8125rem;border-radius:6px;gap:0.5rem;padding-inline:0.5rem}
        ${palette} [cmdk-item] > :is(svg,i)[class~="size-3.5"]:first-child,
        ${palette} > :has(> [cmdk-input]) > svg:first-child {width:0.875rem;height:0.875rem}
        ${palette} [cmdk-item][aria-selected=true] {background-color:var(--portal-nav-fill-selected,var(--portal-surface-floating-hover))}
        @media (hover:hover) and (pointer:fine) {
          ${palette} [cmdk-item] {min-height:calc(1.9375rem - 2 * var(--portal-row-trim,0px))}
        }
        @media (prefers-contrast:more),(forced-colors:active) {
          ${palette} [cmdk-item][aria-selected=true] {outline:2px solid currentColor;outline-offset:-2px}
        }
        ${palette} [cmdk-item] > span[class~="-ml-1"] {font-size:0.75rem}
        ${palette} [cmdk-group-heading] {padding-inline:0.5rem;font-size:0.75rem;letter-spacing:normal;text-transform:none}
      </style>`;
const {withoutDensity}=require('./portal-density-contract.cjs');
function withoutPalette(html,k){
  A.doesNotMatch(html,/^<html[^>]* data-shell="portal"/,`${k}: Classic fixture`);
  A.ok(html.includes(PALETTE_SHEET),`${k}: exact Portal-only palette sheet`);
  return html.replace(PALETTE_SHEET,'');
}

async function snapshots(browser,A0,bundle,chat){
  const A1={...A0,files:{...A0.files,'/plugin.js':bundle}},pg=await lib.openPage(browser,A1),out={};
  const snap=async name=>{await pg.p.evaluate(()=>bench.frames(3));await pg.p.waitForTimeout(100);out[name]=await pg.p.evaluate(current=>{
    if(!current){
      // The new JSON painter coalesces punctuation and whitespace. Apply that
      // exact grouping to the historical snapshot while retaining all text.
      const clone=document.documentElement.cloneNode(true);
      for(const token of clone.querySelectorAll('code[data-rt-json] > .rt-j-punct')){
        while(token.nextSibling){
          const next=token.nextSibling;
          if(!(next.nodeType===3 && !next.data.trim()) && !next.matches?.('span.rt-j-punct')) break;
          token.append(next.textContent);
          next.remove();
        }
      }
      return clone.outerHTML;
    }
    // Check the new marker against every fade before comparing the historical DOM.
    const clone=document.documentElement.cloneNode(true);
    for(const card of clone.querySelectorAll('[data-chat-surface] [data-slot="code-card"]')){
      if(card.hasAttribute('data-cs-code-expandable')!==!!card.querySelector('[data-cs-code-fade]'))throw Error('wrong expandable marker');
      card.removeAttribute('data-cs-code-expandable');
    }
    return clone.outerHTML;
  },bundle.includes('data-cs-code-expandable'));};
  try{
    // Force the eager fallback for this byte-exact historical snapshot.
    // The default lazy path is exercised by scroll623 and v623-tools.
    await pg.p.evaluate(()=>{window.IntersectionObserver=undefined;});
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
      // The base holds the layer in its customCSS (4 blocks), this bundle in its own sheet with a var line per mode; nothing else may differ.
      const rb=withoutRedesignRules(before[k]),rn=withoutRedesignRules(withoutDensity(withoutPalette(after[k],k),'snapshot'));
      A.deepEqual([rb.copies,rb.composer],[0,0],`${k}: base has no Redesign rules`);
      A.deepEqual([rn.copies,rn.composer],[1,3],`${k}: one Redesign Layout copy and three composer rules now`);A.equal(rn.selectors,0,`${k}: Classic omits the redundant Portal rules (perf-shell)`);A.equal(rb.actions,0,`${k}: base has no message-action rules`);A.ok(rn.actions>=1,`${k}: message-action rules present`);
      const b=withoutLayerMove(rb.html),n=withoutLayerMove(withoutBubbleGap(withoutV6Chat(rn.html,k),k));
      A.deepEqual([b.blocks,b.sheets,b.vars],[4,0,0],`${k}: base layer blocks`);A.deepEqual([n.blocks,n.sheets,n.vars],[4,1,2],`${k}: one layer sheet and two var lines now`);
      // V6.4.1 wrote some selectors as lists (tests/selector-canon.cjs): style texts compared up to that rewrite, bodies byte-exact.
      const {withPierreColors,withFramelessTables}=require('./v623-layout-delta.cjs');
      const bh=canon(withPierreColors(withFramelessTables(b.html))),nh=canon(require('./v623-layout-delta.cjs').withoutFooterScope(n.html,1));
      if(nh!==bh){let i=0;while(nh[i]===bh[i])i++;A.fail(`${k}: differs at ${i}: base …${bh.slice(i-120,i+120)}… now …${nh.slice(i-120,i+120)}…`);}
    }
  }finally{await browser.close();}
});
