// Module-scope @part after panel/controls.js. Both views are read-only projections.
const unifiedCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;

// Only shipped fixture variants are cached. Stable __html props keep the DOM
// (including reading targets and selections) intact while the inspector edits a draft.
const previewFixtures=new Map();
function previewFixture(tr,short,compact){
  const key=[tr,short,compact].join(':');
  if(!previewFixtures.has(key))previewFixtures.set(key,{__html:compact&&short!==null&&!short?v9Compact(tr,compact):v9Sample(tr,short)});
  return previewFixtures.get(key);
}
// V6.4: the compact sample a category shows (Full example shows v9Sample). ctx: the setting in use (code, chat) or, in Colors, the open role.
const compactKind=(tab,ctx)=>tab==='Typography'?(ctx==='code'?'type-code':'type'):tab==='Layout'?(ctx==='code'?'layout-code':'layout'):tab==='Colors'?
  ({tableLine:'colors-table',tableStripe:'colors-table',selection:'colors-selection',error:'colors-error',highlight:'colors-highlight',surface:'colors-code',inlineCode:'colors-code'})[ctx]||'colors':'themes';
// One paper: the Draft, or the Saved look while Compare is held. Same element either way, so the scroll position stays.
function UnifiedPaper({api,saved,children}){
  const {h}=api,d=saved?api.saved:api.displayed;
  const layout=saved?normalizeLayout(api.appliedLayout):api.previewLayout;
  const mode=saved?d.mode:api.previewMode,scale=saved?api.scale:api.previewScale,side=mode==='system'?api.appearance.resolvedMode:mode;
  const env={nativeMode:saved?side:api.nativeMode,resolvedMode:api.appearance.resolvedMode,tokensFor:saved?api.savedTokensFor:api.tokensFor,inheritedLine:api.inheritedLine};
  const valid=d.family==='Current'||validPreviewPalette(d[side]),pv=valid?nativePreviewModel(d,mode,scale,env):{},prefs=d.unified,prefsKey=JSON.stringify(prefs),spacing=d.readingLayout.spacing;
  const compact=!api.full&&api.tab!=='Sidebar'&&compactKind(api.tab,api.previewContext);
  const missing=!valid||(pv.native&&!pv.tokens&&(saved||api.nativeMissing)),html=missing?null:previewFixture(api.t('sampleLocale')==='tr',api.short?.enabled,compact);
  const [node,setNode]=useState(null),[clip,setClip]=useState(null);
  useEffect(()=>{if(node&&!api.busy)return unifiedGeometry.apply(node,prefs,spacing);},[node,prefsKey,spacing,api.busy]);
  useEffect(()=>{if(!clip)return;let frame=0,last='';const now=()=>{frame=0;const {x,y}=clip.getBoundingClientRect(),key=x+','+y;if(key===last)return;last=key;clip.style.setProperty('--rt-origin-x',-x+'px');clip.style.setProperty('--rt-origin-y',-y+'px');};
    const align=()=>{if(!frame)frame=requestAnimationFrame(now);};
    now();const observer=new ResizeObserver(align);observer.observe(clip);window.addEventListener('resize',align);document.addEventListener('scroll',align,{capture:true,passive:true});
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',align);document.removeEventListener('scroll',align,{capture:true});};},[clip]);
  const glass=pv.tokens&&!previewSystemColors(d)&&globalThis.document?.documentElement?.dataset.hermesGlassScope==='sidebar'&&document.documentElement.hasAttribute('data-hermes-glass');
  // Every chat preview (all categories but Sidebar, which previews the sidebar) shows the chat tab strip above the reply, so the sample starts at the same height in each (no status row: Save and Discard stay level with the composer), painted from
  // the same draft palette. Decorative only (aria-hidden); the values are fixed sample text, not live Hermes data.
  const workspace=api.tab!=='Sidebar'&&!compact,T=(en,tr)=>unifiedCopy(api,en,tr);
  const wsTabs=workspace&&h('div',{className:'rt-ws-tabs','aria-hidden':true},[T('Reading notes','Okuma notları'),T('Release plan','Sürüm planı'),T('Weekly review','Haftalık özet')].map((n,i)=>h('span',{key:i,className:i===0?'active':undefined},n)));
  const chat={className:'chat rt-chat'+(spacing==='wide'?' wide-spacing':'')+(layout.messageBubble?' round-bubbles':'')+(layout.chatScrollbar?' show-scrollbar':''),style:pv.chatStyle};
  return h('section',{id:'rt-preview',ref:setNode,className:'preview'+(layout.sidebarEdges?' sidebar-styled':'')+(layout.menusDialogs?' menus-styled':''),'data-okuma-preview':'','data-rt-saved':saved||undefined,'data-rt-compact':compact||(api.tab==='Sidebar'?'sidebar':undefined),'data-layout-flags':Object.keys(layout).filter(k=>layout[k]).join(' '),'data-rt-codex':d.codexStyle?'true':undefined,'data-rt-family':d.family==='Clarity'?'Clarity':undefined,
    style:pv.style},
    glass&&h('div',{className:'rt-surface-clip','aria-hidden':true,ref:setClip}),
    wsTabs,
    // The Sidebar category previews a sidebar sample instead of the reply; Compare still swaps Draft and Saved.
    api.tab==='Sidebar'?h(SidebarSample,{api,d,side,view:api.sbView}):html?h('div',{...chat,'data-message-id':'readmorph-sample',onClick:api.sampleClick,dangerouslySetInnerHTML:html}):h('div',chat,uiText('Original palette unavailable for this mode.')),
    // The composer shows with the full example and in Layout (where its corners are a setting).
    api.tab==='Sidebar'||compact&&!compact.startsWith('layout')?null:children);
}

// Must equal the single-column breakpoint in host-panel.css: @container rt-panel (max-width:760px).
const narrowPanel=760;
const holdKey=e=>e.key===' '||e.key==='Enter';
function unifiedCompareView(api) {
  const {h,root,dirty}=api,[mobile,setMobile]=useState(false),[expanded,setExpanded]=useState(true),[held,setHeld]=useState(false),[full,setFull]=useState(false),[sbView,setSbView]=useState('sidebar');
  useEffect(()=>{if(!root||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(([entry])=>setMobile(entry.contentRect.width<=narrowPanel));observer.observe(root);return ()=>observer.disconnect();},[root]);
  // A hold must never stick: leaving the window ends it, and so does a save or discard that leaves nothing to compare.
  useEffect(()=>{if(!held)return;const win=root?.ownerDocument?.defaultView,release=()=>setHeld(false);win?.addEventListener('blur',release);return ()=>win?.removeEventListener('blur',release);},[held,root]);
  useEffect(()=>{if(!dirty)setHeld(false);},[dirty]);
  const visible=!mobile||expanded,saved=held&&!!dirty,press=()=>{setExpanded(true);setHeld(true);},release=()=>setHeld(false);
  const label=unifiedCopy(api,'Saved','Kayıtlı'),idle=!dirty&&unifiedCopy(api,'No unsaved changes to compare','Karşılaştıracak kaydedilmemiş değişiklik yok');
  return h('section',{className:'rt-preview-workspace','aria-label':uiText('Live preview'),'data-expanded':visible},
    h('div',{className:'rt-preview-bar',role:'group','aria-label':uiText('Live preview')},
      h('h2',{className:'rt-preview-title'},uiText('Preview')),
      // Sidebar: which sample (the chat list or the right panel's Overview header); elsewhere the compact sample or the full example.
      api.tab==='Sidebar'?h('div',{className:'rt-view-seg',role:'group','aria-label':uiText('Preview view')},[['sidebar','Sidebar'],['overview','Overview']].map(([v,l])=>h('button',{key:v,type:'button','aria-pressed':sbView===v,onClick:()=>setSbView(v)},uiText(l)))):
        h('button',{type:'button',className:'rt-text-action rt-full-toggle','aria-pressed':full,onClick:()=>setFull(!full)},uiText('Full example')),
      !api.readingEnabled&&h('span',{className:'modebadge'},uiText('Readmorph off: Hermes appearance')),
      mobile&&iconButton({icon:expanded?'eyeOff':'eye',className:'rt-preview-collapse','aria-expanded':expanded,onClick:()=>setExpanded(!expanded),label:expanded?unifiedCopy(api,'Hide preview','Önizlemeyi gizle'):unifiedCopy(api,'Show preview','Önizlemeyi göster')}),
      // The wrapper carries the disabled reason (a disabled button gets no hover). The tag keeps its width while empty, so nothing moves.
      h('span',{className:'rt-compare-hold',title:idle||undefined},
        h('span',{className:'rt-saved-tag','data-label':label},h('span',{role:'status'},saved?label:'')),
        h('button',{type:'button',id:'compare',className:'rt-compare-toggle','aria-pressed':saved,'aria-description':idle||undefined,disabled:!dirty,
          onPointerDown:e=>{if(e.button)return;e.currentTarget.setPointerCapture?.(e.pointerId);press();},
          onPointerUp:release,onPointerCancel:release,onLostPointerCapture:release,onBlur:release,onContextMenu:e=>e.preventDefault(),
          onKeyDown:e=>{if(holdKey(e)){e.preventDefault();if(!e.repeat)press();}},onKeyUp:e=>{if(holdKey(e)){e.preventDefault();release();}}},icon('compare',{size:16}),unifiedCopy(api,'Hold to compare','Basılı tutup karşılaştır')))),
    visible&&h(UnifiedPaper,{api:{...api,full,sbView},saved},api.composer));
}
