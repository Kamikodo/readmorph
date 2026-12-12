'use strict';
// Typography preview vs Hermes' own chat, in real Chrome. One offline page: the plugin (built from src/ in memory) in the fixture host
// with Hermes' built CSS (apps/desktop/dist/assets/*.css, read only) on top, Kamikodo applied with the reading values below, and next to
// it a reply drawn with Hermes' markup (class lists as the installed Desktop renders them: markdown-text.tsx, markdown-table.tsx,
// code-card) carrying the preview's own synthetic text. Nothing is written outside the caller's output directory.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const {host,launch}=require('./polish-visual-host.cjs');
const root=path.join(__dirname,'..'),desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),dist=path.join(desktop,'dist/assets');
const available=()=>fs.existsSync(dist)&&fs.existsSync('/Applications/Google Chrome.app')&&fs.readdirSync(dist).some(f=>/^main-.*\.css$/.test(f));
const bundleFromSrc=()=>execFileSync(process.execPath,[path.join(root,'scripts/build.mjs'),'--print-js'],{cwd:root,encoding:'utf8',maxBuffer:1e8});
// The built app's sheets, main last as Desktop links it; fonts and images are not loaded offline.
const hermesCSS=()=>{const all=fs.readdirSync(dist).filter(f=>f.endsWith('.css')).sort((a,b)=>(a.startsWith('main-')-b.startsWith('main-'))||a.localeCompare(b));
  return all.map(f=>fs.readFileSync(path.join(dist,f),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none')).join('\n');};
// Run the installed Desktop highlighter, including its token-to-HTML mapping.
async function highlightSample(lang,code){
  const engine='src/components/chat/highlight-engine.ts';
  if(fs.existsSync(path.join(desktop,engine))){
    const req=require('node:module').createRequire(path.join(desktop,'package.json'));
    const {outputFiles}=await req('esbuild').build({absWorkingDir:desktop,entryPoints:[engine],
      bundle:true,platform:'node',format:'esm',write:false,plugins:[{
        name:'installed-highlights',setup(build){
          build.onResolve({filter:/^@pierre\/highlights/},({path})=>({
            path:require('node:url').pathToFileURL(req.resolve(path)).href,external:true
          }));
        }
      }]});
    const mod=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
    return mod.highlightToHtml(lang,code);
  }
  const {codeToHtml}=await import(require.resolve('shiki',{paths:[desktop]}));
  return codeToHtml(code,{lang,themes:{dark:'github-dark-dimmed',light:'github-light-default'},
    defaultColor:'light-dark()',colorReplacements:{'github-light-default':{'#6e7781':'#57606a'}}});
}

// The user's settings under test: Text size 14.2 px (Classic base 13 px × chat text scale), line 1.3, paragraph .75em, 75ch, code 100%.
const SETTINGS={px:14.2,line:1.3,para:0.75,width:'75ch',code:100};

// Hermes markup, synthetic text: the same words the preview's full sample shows (sample.js v9Sample, English), plus an h3.
const T={h2:'Make your notes easier to scan',p1:'Use short sections, clear headings and examples that support the text.',
  li:['Use headings to find the main ideas.','Keep explanations short and concrete.','Put examples next to the relevant text.'],
  h3:'Check the result',p3:'Read only the headings once more and fix the ones that do not say what follows.'};
const md='aui-md prose w-full min-w-0 max-w-none overflow-hidden text-[length:var(--conversation-text-font-size)] leading-(--dt-line-height) text-foreground prose-p:leading-(--dt-line-height) prose-li:leading-(--dt-line-height) prose-headings:text-foreground prose-strong:text-foreground prose-pre:text-foreground prose-a:break-words prose-p:[overflow-wrap:anywhere] prose-li:marker:text-muted-foreground/70 prose-code:rounded-[0.25rem] prose-code:px-[0.1875rem] prose-code:py-px prose-code:font-mono prose-code:text-[0.9em] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&>*+*]:mt-(--paragraph-gap)';
const P=html=>`<p class="wrap-anywhere leading-(--dt-line-height)">${html}</p>`,LI=html=>`<li class="leading-(--dt-line-height)">${html}</li>`;
const strong=t=>`<span class="font-semibold" data-streamdown="strong">${t}</span>`,code=t=>`<code dir="ltr">${t}</code>`;
const copySvg='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" data-icon-set="pixel" data-pixel-icon="copy" focusable="false" class="size-3"><path d="M4 2h12v2H4v12H2V4a2 2 0 0 1 2-2Zm4 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm0 2v12h12V8H8Z"/></svg>';
const codeLines=['const notes = "Reading guide";','const ready = notes !== ""; // Keep each section focused on a single idea.','const outline = notes.split(" ")','  .map(word => word.trim().normalize("NFC"))','  .filter(word => word.length > 0)','  .join(" · ");'];
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const codeCard=`<div class="group/code relative min-w-0 max-w-full overflow-hidden rounded-[0.625rem] bg-(--ui-bg-editor) [--expandable-fade-from:var(--ui-bg-editor)] text-[length:var(--conversation-tool-font-size)] text-muted-foreground" data-slot="code-card"><button class="inline-flex items-center py-0.5 text-[0.75rem] text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40 absolute right-4 top-1.5 z-10 h-5 gap-0 rounded-md px-1 opacity-0 transition-opacity group-hover/code:opacity-100 focus-visible:opacity-100" type="button" aria-label="Copy" data-state="closed" data-slot="tooltip-trigger">${copySvg}</button><div class="font-mono text-[length:calc(0.7rem*var(--conversation-text-scale,1))] leading-relaxed text-foreground/90 [&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:scrollbar-overlay [&_pre]:bg-transparent! [&_pre]:font-mono [&_pre]:leading-relaxed [&_pre]:px-3 [&_pre]:py-2.5" data-slot="code-card-body"><div class="relative"><div class="scrollbar-overlay overflow-y-auto overflow-x-auto max-h-[7.5rem]"><pre class="aui-shiki m-0 overflow-hidden bg-transparent p-0"><div class="rs-root not-prose" data-testid="shiki-container"><pre class="shiki shiki-themes github-dark-dimmed github-light-default" tabindex="0"><code>${codeLines.map(l=>`<span class="line"><span>${esc(l)}</span></span>`).join('\n')}</code></pre></div></pre></div></div></div></div>`;
const th=t=>`<th class="relative px-2.5 py-1.5 text-left align-middle text-[length:var(--conversation-caption-font-size)] font-medium text-muted-foreground [&:last-child_[data-md-col-handle]]:hidden"><span class="block overflow-hidden text-ellipsis whitespace-nowrap">${t}</span><span aria-hidden="true" class="group/mdcol absolute inset-y-0 -end-1 z-10 w-2 cursor-col-resize select-none" data-md-col-handle="true"><span class="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-(--ui-stroke-secondary) opacity-0 transition-opacity duration-100 group-hover/mdcol:opacity-100 [[data-md-col-active]_&]:opacity-100"></span></span></th>`;
const td=t=>`<td class="px-2.5 py-1.5 align-top text-[length:var(--conversation-text-font-size)] leading-snug">${t}</td>`;
const tr=cells=>`<tr class="border-border" data-streamdown="table-row">${cells}</tr>`;
const table=`<div class="aui-md-table my-2 max-w-full overflow-x-auto rounded-[0.375rem] border border-(--ui-stroke-tertiary)"><table class="m-0 w-full min-w-[18rem] border-collapse text-[length:var(--conversation-text-font-size)] [&_tr]:border-b [&_tr]:border-(--ui-stroke-tertiary) last:[&_tr]:border-0"><thead class="m-0 bg-muted/35 text-muted-foreground">${tr(['Pass','What to read','Time','What you keep'].map(th).join(''))}</thead><tbody class="divide-y divide-border" data-streamdown="table-body">${[['First','Headings and first sentences','1 min','Shape of the answer'],['Second','Bold labels and list items','2 min','Main steps']].map(r=>tr(r.map(td).join(''))).join('')}</tbody></table></div>`;
const reply=`<div class="${md}" data-status="complete"><h2 class="my-1 font-semibold text-[1.15em] tracking-tight">${T.h2}</h2>${P(T.p1)}${P(`${strong('Try this:')} follow the <a class="ref wrap-anywhere" href="#">reading guide</a> and use ${code('formatNotes()')} for consistent notes.`)}<ul class="my-1 gap-0" dir="auto">${T.li.map(LI).join('')}</ul>${codeCard}${table}<h3 class="my-1 font-semibold text-[1.075em]">${T.h3}</h3>${P(T.p3)}</div>`;
const referenceDom=()=>`<div id="rt-ref" data-chat-surface="" data-session-anchor="workspace" data-composer-target="main" class="relative isolate flex min-w-0 flex-col overflow-hidden bg-(--ui-chat-surface-background)">
<div data-slot="aui_thread-viewport" class="size-full overflow-x-hidden overflow-y-auto overscroll-contain"><div data-slot="aui_thread-content" class="relative mx-auto flex min-h-full w-full max-w-(--composer-width) min-w-0 flex-col px-6">
<div data-slot="aui_assistant-message-root" data-role="assistant" data-message-id="ref-1" class="flex w-full min-w-0 max-w-full flex-col gap-0 self-start overflow-hidden"><div data-slot="aui_assistant-message-content" class="wrap-anywhere min-w-0 max-w-full overflow-hidden text-pretty text-[length:var(--conversation-text-font-size)] leading-(--dt-line-height) text-foreground">${reply}</div></div>
</div></div></div>`;
// The preview gets the same h3 paragraph only if its sample has one; it is measured when present.

// Hermes' applyTheme (src/themes/context.tsx) paints these beside the colors the fixture host paints: the per-mode mixes, the theme's
// fonts and the chat text scale (store/chat-text-scale.ts). Copied values, not computed by Hermes here.
function paintHost(scheme){
  const dark=scheme==='dark',r=document.documentElement;
  for(const [k,v] of Object.entries({'--theme-mix-chrome':dark?'74%':'92%','--theme-mix-sidebar':'100%','--theme-mix-card':dark?'38%':'22%','--theme-mix-elevated':dark?'46%':'28%','--theme-mix-bubble':dark?'46%':'0%'}))r.style.setProperty(k,v);
  r.dataset.hermesMode=scheme;r.dataset.customSkin='';
}
// Kamikodo's typography.fontSans (theme-css.js clarity.font), which applyTheme writes to --dt-font-sans.
const KAMIKODO_SANS='-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// Pairs measured on both sides: [name, preview selector, reference selector].
const PAIRS=[
  ['h2','.preview .chat h2','#rt-ref h2'],
  ['h3','.preview .chat h3','#rt-ref h3'],
  ['p','.preview .chat > h2 + p','#rt-ref h2 + p'],
  ['bold','.preview .chat > p b','#rt-ref [data-streamdown="strong"]'],
  ['link','.preview .chat > p a','#rt-ref a.ref'],
  ['inline code','.preview .chat > p code','#rt-ref p code'],
  ['list','.preview .chat > ul','#rt-ref ul'],
  ['list item 2','.preview .chat > ul > li:nth-child(2)','#rt-ref ul > li:nth-child(2)'],
  ['code block','.preview .chat > pre','#rt-ref [data-slot="code-card"]'],
  ['code text','.preview .chat > pre','#rt-ref pre.shiki'],
  ['copy icon','#rt-v9-copyCode svg','#rt-ref [data-slot="code-card"] button svg'],
  ['table','.preview .chat .tablewrap','#rt-ref .aui-md-table'],
  ['th','.preview .chat thead th','#rt-ref thead th'],
  ['td','.preview .chat tbody td','#rt-ref tbody td'],
  ['body row','.preview .chat tbody tr','#rt-ref tbody tr'],
];
const PROPS=['webkitFontSmoothing','webkitTextStrokeWidth','textShadow','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','marginTop','marginBottom','paddingTop','paddingRight','paddingBottom','paddingLeft','borderBottomWidth','borderBottomColor','borderTopLeftRadius','textDecorationLine','listStyleType'];
function measureInPage({pairs,props}){
  const one=sel=>{const el=document.querySelector(sel);if(!el)return null;const s=getComputedStyle(el),r=el.getBoundingClientRect(),o={};
    for(const k of props)o[k]=s[k];o.height=+r.height.toFixed(2);o.width=+r.width.toFixed(2);
    // The used line pitch: a block's height over its lines for text, a code line's own box for code.
    if(el.matches('pre,pre.shiki')){const lines=(el.innerText.match(/\n/g)||[]).length+1;o.lines=lines;}
    if(el.tagName==='LI'||el.tagName==='UL')o.marker=getComputedStyle(el.tagName==='UL'?el.firstElementChild:el,'::marker').color;
    if(el.tagName==='svg'){o.iconColor=s.color;o.opacity=s.opacity;}
    // The text fill the preview may override (-webkit-text-fill-color) is what is painted.
    o.fill=s.webkitTextFillColor;
    // Where the first text starts inside the box (code text inset from its card) and, for a list, the item pitch and the text indent.
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.data.trim()&&!n.parentElement.closest('button')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP});
    const t=walker.nextNode();if(t){const range=document.createRange();range.selectNodeContents(t);const q=range.getClientRects()[0];if(q){o.textLeft=+(q.left-r.left).toFixed(2);o.textTop=+(q.top-r.top).toFixed(2);}}
    if(el.tagName==='UL'){const li=el.children;o.pitch=+(li[1].getBoundingClientRect().top-li[0].getBoundingClientRect().top).toFixed(2);}
    return o;};
  const out={};for(const [n,a,b] of pairs)out[n]={preview:one(a),reference:one(b)};
  const ref=document.querySelector('#rt-ref .aui-md'),prev=document.querySelector('.preview .chat');
  out._width={preview:prev&&+prev.getBoundingClientRect().width.toFixed(1),reference:ref&&+ref.getBoundingClientRect().width.toFixed(1)};
  return out;
}

// Opens the page: Hermes CSS, the plugin's settings page, Kamikodo applied with SETTINGS, and the reference reply beside it.
async function open(browser,bundle,{scheme='dark',width=1440}={}){
  const f=await host(bundle,true)(browser,{scheme,width});
  const {p}=f;p.setDefaultTimeout(8000);
  await p.evaluate(({css,scheme})=>{const s=document.createElement('style');s.id='hermes-dist-css';s.textContent=css;document.head.prepend(s);
    document.documentElement.classList.toggle('dark',scheme==='dark');},{css:hermesCSS(),scheme});
  await p.evaluate(paintHost,scheme);
  await p.locator('.rt-tile[aria-label="Kamikodo"]').click();
  await p.getByRole('tab',{name:'Typography',exact:true}).click();
  const num=async(label,v)=>{const i=p.getByRole('spinbutton',{name:label,exact:true});await i.fill(String(v));await i.press('Enter');};
  await num('Text size value',SETTINGS.px);await num('Line height value',SETTINGS.line);await num('Paragraph gap value',SETTINGS.para);
  await p.getByRole('button',{name:SETTINGS.width,exact:true}).click();
  // Code size stays at its default (100%), which the Code group shows folded.
  const codeSize=await p.evaluate(()=>document.querySelector('[aria-label="Code size value"]')?.value??null);
  if(codeSize!==null&&+codeSize!==SETTINGS.code)throw Error('code size is not '+SETTINGS.code+'%: '+codeSize);
  await p.getByRole('button',{name:'Save',exact:true}).click();
  await p.waitForFunction(()=>document.documentElement.dataset.hermesTheme?.startsWith('okuma-temasi-'));
  // Hermes paints the chat text scale and the theme's fonts (applyTheme: --dt-font-sans = typography.fontSans).
  await p.evaluate(font=>{const r=document.documentElement,scale=window.qa.sdk.host.settings.get('chatTextScale');r.style.setProperty('--chat-text-scale',String(scale/100));
    r.style.setProperty('--dt-font-sans',font);},KAMIKODO_SANS);
  // The reference column is as wide as the preview's chat, so both wrap the same text at the same width.
  const highlighted=await highlightSample('javascript',codeLines.join('\n'));
  await p.evaluate(({dom,highlighted})=>{const box=document.createElement('div');box.id='rt-ref-box';box.innerHTML=dom;
    box.querySelector('pre.shiki').outerHTML=highlighted;document.body.append(box);},{dom:referenceDom(),highlighted});
  await p.evaluate(()=>{const w=document.querySelector('.preview .chat').getBoundingClientRect().width,box=document.getElementById('rt-ref-box');
    // px-6 on the thread content: add its 48px so the reply column equals the preview's chat box.
    box.style.cssText=`position:absolute;left:0;top:0;width:${w+48}px;z-index:5`;
    // Then match the text column exactly (the preview chat keeps a scrollbar gutter and a few px of end padding).
    const col=s=>document.querySelector(s).getBoundingClientRect().width;
    box.style.width=`${w+48+col('.preview .chat > h2 + p')-col('#rt-ref h2 + p')}px`;});
  return f;
}
const measure=page=>page.evaluate(measureInPage,{pairs:PAIRS,props:PROPS});

module.exports={available,bundleFromSrc,open,measure,SETTINGS,PAIRS,PROPS,referenceDom,T,highlightSample};
