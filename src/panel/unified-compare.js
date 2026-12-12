// Module-scope @part after panel/controls.js. Both views are read-only projections.
const unifiedCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;

// Only shipped fixture variants are cached. Stable __html props keep the DOM
// (including reading targets and selections) intact while the inspector edits a draft.
const previewFixtures=new Map();
// V6.13 earlier: while a Scrollbar setting is in use, the conversation's earlier turn comes first, so the paper scrolls in a tall window too.
function previewFixture(tr,short,compact,earlier=false,showWrap=false){
  const key=[tr,short,compact,earlier,showWrap].join(':');
  if(!previewFixtures.has(key))previewFixtures.set(key,{__html:compact&&short!==null&&!short?v9Compact(tr,compact):(earlier?v9Compact(tr,'type')+v9Compact(tr,'layout'):'')+v9Sample(tr,short,showWrap)});
  return previewFixtures.get(key);
}
// V6.4: the compact sample a category shows (V6.11: unused by the panel, which always shows the full example; kept for its callers). ctx: the setting in use (code, chat) or, in Colors, the open role.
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
  const missing=!valid||(pv.native&&!pv.tokens&&(saved||api.nativeMissing)),html=missing?null:previewFixture(api.t('sampleLocale')==='tr',api.short?.enabled,compact,api.tab==='Layout'&&api.previewContext==='scrollbar',api.tab==='Layout');
  const [node,setNode]=useState(null),[clip,setClip]=useState(null);
  useEffect(()=>{if(node&&!api.busy)return unifiedGeometry.apply(node,prefs,spacing);},[node,prefsKey,spacing,api.busy]);
  useEffect(()=>{if(!clip)return;let frame=0,last='';const now=()=>{frame=0;const {x,y}=clip.getBoundingClientRect(),key=x+','+y;if(key===last)return;last=key;clip.style.setProperty('--rt-origin-x',-x+'px');clip.style.setProperty('--rt-origin-y',-y+'px');};
    const align=()=>{if(!frame)frame=requestAnimationFrame(now);};
    now();const observer=new ResizeObserver(align);observer.observe(clip);window.addEventListener('resize',align);document.addEventListener('scroll',align,{capture:true,passive:true});
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',align);document.removeEventListener('scroll',align,{capture:true});};},[clip]);
  const glass=pv.tokens&&!previewSystemColors(d)&&globalThis.document?.documentElement?.dataset.hermesGlassScope==='sidebar'&&document.documentElement.hasAttribute('data-hermes-glass');
  const chat={'data-typography':api.tab==='Typography'?'':undefined,className:'chat rt-chat'+(spacing==='wide'?' wide-spacing':'')+(layout.messageBubble?' round-bubbles':'')+(!layout.sidebarEdges||layout.chatScrollbar?' show-scrollbar':''),style:pv.chatStyle};
  return h('section',{id:'rt-preview',ref:setNode,className:'preview'+(layout.sidebarEdges?' sidebar-styled':'')+(layout.menusDialogs?' menus-styled':''),'data-okuma-preview':'','data-rt-saved':saved||undefined,'data-rt-compact':compact||(api.tab==='Sidebar'?'sidebar':undefined),'data-layout-flags':Object.keys(layout).filter(k=>layout[k]).join(' '),'data-rt-codex':d.codexStyle?'true':undefined,'data-rt-family':d.family==='Clarity'?'Clarity':undefined,
    style:pv.style},
    glass&&h('div',{className:'rt-surface-clip','aria-hidden':true,ref:setClip}),
    // The Sidebar category previews a sidebar sample instead of the reply; Compare still swaps Draft and Saved.
    api.tab==='Sidebar'?h(SidebarSample,{api,d,side}):html?h('div',{...chat,'data-message-id':'readmorph-sample',onClick:api.sampleClick,dangerouslySetInnerHTML:html}):h('div',chat,uiText('Original palette unavailable for this mode.')),
    // V6.13: Round menus and dialogs has nothing to show in a reply: while a Chat setting in Layout is in use, a small message menu
    // (decorative, aria-hidden) floats above the composer, as Hermes' menus do.
    api.readingEnabled&&api.tab==='Layout'&&api.previewContext==='chat'&&h('div',{className:'rt-menu-sample','aria-hidden':true},[unifiedCopy(api,'Copy','Kopyala'),unifiedCopy(api,'Retry','Yeniden dene'),unifiedCopy(api,'Branch from here','Buradan dallandır')].map((n,i)=>h('span',{key:i},n))),
    // The composer shows with the full example and in Layout (where its corners are a setting).
    api.tab==='Sidebar'||compact&&!compact.startsWith('layout')?null:children);
}

// Must equal the single-column breakpoint in host-panel.css: @container rt-panel (max-width:760px).
const narrowPanel=760;
const holdKey=e=>e.key===' '||e.key==='Enter';
function unifiedCompareView(api) {
  const {h,root,dirty}=api,[mobile,setMobile]=useState(false),[expanded,setExpanded]=useState(true),[held,setHeld]=useState(false),full=true;
  useEffect(()=>{if(!root||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(([entry])=>setMobile(entry.contentRect.width<=narrowPanel));observer.observe(root);return ()=>observer.disconnect();},[root]);
  // The shell uses the viewport, independent of the panel's own column breakpoint.
  const [wide,setWide]=useState(()=>globalThis.matchMedia?.('(min-width: 64rem)')?.matches!==false);
  useEffect(()=>{
    if(api.tab!=='Sidebar')return;
    const media=(root?.ownerDocument?.defaultView??globalThis).matchMedia?.('(min-width: 64rem)');
    if(!media)return;
    const sync=()=>setWide(media.matches);
    sync();media.addEventListener?.('change',sync);
    return ()=>media.removeEventListener?.('change',sync);
  },[root,api.tab]);
  // A short click pins the saved paper. Holding the pointer or Space is temporary.
  const [pinned,setPinned]=useState(false),[gesture]=useState(()=>({start:null,skip:false}));
  const visible=!mobile||expanded,saved=(held||pinned)&&!!dirty;
  // Keep the compare target under the pointer until release. A pinned comparison follows the saved layout.
  const single=d=>wide&&d?.unified?.uiUnified===true;
  const sidebarSingle=single(saved?api.saved:api.displayed);
  const press=()=>{setExpanded(true);setHeld(true);},release=()=>setHeld(false);
  const cancel=()=>{gesture.skip=true;gesture.start=null;release();setPinned(false);};
  const toggle=()=>{setExpanded(true);setPinned(v=>!v);};
  useEffect(()=>{
    if(!held&&!pinned)return;
    const win=root?.ownerDocument?.defaultView,escape=e=>{if(e.key==='Escape')cancel();};
    win?.addEventListener('blur',cancel);win?.addEventListener('keydown',escape);
    return ()=>{win?.removeEventListener('blur',cancel);win?.removeEventListener('keydown',escape);};
  },[held,pinned,root]);
  useEffect(()=>{if(!dirty)cancel();},[dirty]);
  const hint=unifiedCopy(api,'Click to toggle the saved view, or hold to peek. Escape returns to the draft.','Kayıtlı görünüm için tıkla veya basılı tut. Esc ile taslağa dön.');
  const label=unifiedCopy(api,'Saved','Kayıtlı'),idle=!dirty&&unifiedCopy(api,'No unsaved changes to compare','Karşılaştıracak kaydedilmemiş değişiklik yok');
  return h('section',{className:'rt-preview-workspace','aria-label':uiText('Live preview'),'data-expanded':visible},
    h('div',{className:'rt-preview-bar','data-sidebar':api.tab==='Sidebar'?(single(pinned&&dirty?api.saved:api.displayed)?'single':'double'):undefined,role:'group','aria-label':uiText('Live preview')},
      h('h2',{className:'rt-preview-title'},uiText('Preview')),
      !api.readingEnabled&&!saved&&h('span',{className:'modebadge'},uiText('Readmorph off: Hermes appearance')),
      mobile&&iconButton({icon:expanded?'eyeOff':'eye',className:'rt-preview-collapse','aria-expanded':expanded,onClick:()=>setExpanded(!expanded),label:expanded?unifiedCopy(api,'Hide preview','Önizlemeyi gizle'):unifiedCopy(api,'Show preview','Önizlemeyi göster')}),
      // The wrapper carries the disabled reason (a disabled button gets no hover). The tag keeps its width while empty, so nothing moves.
      h('span',{className:'rt-compare-hold',title:idle||undefined},
        h('span',{className:'rt-saved-tag','data-label':label},h('span',{role:'status'},saved?label:'')),
        h('button',{type:'button',id:'compare',className:'rt-compare-toggle','aria-pressed':saved,'aria-description':idle||undefined,disabled:!dirty,
          title:dirty?hint:undefined,
          onPointerDown:e=>{if(e.button||e.isPrimary===false)return;gesture.start=e.timeStamp;gesture.skip=false;e.currentTarget.setPointerCapture?.(e.pointerId);press();},
          onPointerUp:e=>{if(e.button||e.isPrimary===false)return;
            const r=e.currentTarget.getBoundingClientRect?.();
            gesture.skip=gesture.start==null||e.timeStamp-gesture.start>=300||!!r&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);
            gesture.start=null;release();},
          onClick:e=>{if(!e.detail||!gesture.skip)toggle();},
          onPointerCancel:cancel,onLostPointerCapture:()=>{if(gesture.start!=null)cancel();},onBlur:cancel,onContextMenu:e=>e.preventDefault(),
          onKeyDown:e=>{if(holdKey(e)){e.preventDefault();if(!e.repeat){if(e.key==='Enter')toggle();else press();}}},
          onKeyUp:e=>{if(holdKey(e)){e.preventDefault();release();}}},icon('compare',{size:16}),unifiedCopy(api,'Compare','Karşılaştır')))),
    visible&&h(UnifiedPaper,{api:{...api,full,sidebarSingle},saved},api.composer));
}
