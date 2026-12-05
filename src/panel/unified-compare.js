// Module-scope @part after panel/controls.js. Both views are read-only projections.
const unifiedCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;
const unifiedWorstPair=previewWorstPair;
const contrastRole=k=>uiText(allRoles.find(([key])=>key===k)?.[1]??k);
const contrastPairLabel=pair=>contrastRole(pair.ink)+' / '+contrastRole(pair.bg);
// Append beside colorsView(), not instead of it: the existing Fix all keeps its checks and handler.
function unifiedContrastView(api) {
  const {h,draft,side,openColor,refocus}=api, pair=unifiedWorstPair(draft,side,api.layoutDraft);

  const edit=pair&&unifiedCopy(api,'Edit color','Rengi düzenle');
  return h('section',{className:'rt-lowest','aria-label':unifiedCopy(api,'Advanced contrast','Gelişmiş kontrast')},h('h3',{},uiText('Lowest contrast')),
    h('p',{role:'status','aria-atomic':true},pair?pair.ratio.toFixed(2)+':1 · '+contrastPairLabel(pair):uiText('Contrast unavailable')),
    // Two rows: heading and action, then the measurement. The edited role stays in the button's name and tooltip.
    pair&&withTip(edit+' · '+contrastRole(pair.edit),h('button',{type:'button','aria-label':edit+' · '+contrastRole(pair.edit),...tipProps(edit+' · '+contrastRole(pair.edit)),onClick:()=>{openColor(pair.edit);refocus?.('.spectrum');}},edit)));
}

// Only shipped fixture variants are cached. Stable __html props keep the DOM
// (including reading targets and selections) intact while the inspector edits a draft.
const previewFixtures=new Map();
function previewFixture(tr,short,card){
  const key=[tr,short,card].join(':');
  if(!previewFixtures.has(key)){const html=v9Sample(tr,short);previewFixtures.set(key,{__html:card?html.replace(/id="rt-v9-(\w+)"/g,'data-rt-example="$1"'):html});}
  return previewFixtures.get(key);
}
function UnifiedPaper({api,kind,content,children}){
  const {h}=api,card=kind!=='preview',saved=kind==='saved',d=card?api[kind]:api.displayed;
  const layout=saved?normalizeLayout(api.appliedLayout):card?api.layoutDraft:api.previewLayout;
  const mode=saved?d.mode:card?api.mode:api.previewMode,scale=saved?api.scale:card?api.percent:api.previewScale,side=mode==='system'?api.appearance.resolvedMode:mode;
  const env={nativeMode:saved?side:api.nativeMode,resolvedMode:api.appearance.resolvedMode,tokensFor:saved?api.savedTokensFor:api.tokensFor,inheritedLine:api.inheritedLine};
  const valid=d.family==='Current'||validPreviewPalette(d[side]),pv=valid?nativePreviewModel(d,mode,scale,env):{},prefs=d.unified,prefsKey=JSON.stringify(prefs),spacing=d.readingLayout.spacing;
  const missing=!valid||(pv.native&&!pv.tokens&&(saved||api.nativeMissing)),html=content.sample&&!missing?previewFixture(api.t('sampleLocale')==='tr',api.short?.enabled,card):null;
  const [node,setNode]=useState(null),[clip,setClip]=useState(null);
  useEffect(()=>{if(node&&!api.busy)return unifiedGeometry.apply(node,prefs,spacing);},[node,prefsKey,spacing,api.busy]);
  useEffect(()=>{if(html)return bindSampleReading(node,prefs);
    // A source switch disposes the sample reader (and its marks). Plain text only needs the marks.
    if(node)for(const [key,attr] of [['systemColors','colors'],['highContrast','contrast'],['reduceMotion','motion']])node.toggleAttribute('data-rm-'+attr,!!prefs?.[key]);
  },[node,prefsKey,html]);
  useEffect(()=>{if(!clip)return;const align=()=>{const {x,y}=clip.getBoundingClientRect();clip.style.setProperty('--rt-origin-x',-x+'px');clip.style.setProperty('--rt-origin-y',-y+'px');};
    align();const observer=new ResizeObserver(align);observer.observe(clip);window.addEventListener('resize',align);document.addEventListener('scroll',align,true);
    return ()=>{observer.disconnect();window.removeEventListener('resize',align);document.removeEventListener('scroll',align,true);};},[clip]);
  const glass=pv.tokens&&!previewSystemColors(d)&&globalThis.document?.documentElement?.dataset.hermesGlassScope==='sidebar'&&document.documentElement.hasAttribute('data-hermes-glass');
  const chat={className:'chat rt-chat'+(spacing==='wide'?' wide-spacing':'')+(layout.messageBubble?' round-bubbles':'')+(layout.chatScrollbar?' show-scrollbar':''),style:pv.chatStyle};
  return h('section',{id:card?undefined:'rt-preview',ref:setNode,className:'preview'+(card?' rt-compare-paper':'')+(layout.sidebarEdges?' sidebar-styled':'')+(layout.menusDialogs?' menus-styled':''),'data-okuma-preview':'','data-layout-flags':Object.keys(layout).filter(k=>layout[k]).join(' '),'data-rt-codex':d.codexStyle?'true':undefined,
    style:pv.style},
    glass&&h('div',{className:'rt-surface-clip','aria-hidden':true,ref:setClip}),
    html?h('div',{...chat,'data-message-id':'readmorph-sample',onClick:api.sampleClick,dangerouslySetInnerHTML:html}):h('div',chat,missing?uiText('Original palette unavailable for this mode.'):h('p',{style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}},content.text)),children);
}

// No history reads: an invalid/ambiguous identity is not a request to display another response.
function unifiedSnapshot(chat){
  const s=chat?.snapshot();
  if(typeof s?.sessionKey!=='string'||!s.sessionKey||!Array.isArray(s.responses)||typeof s.selection!=='string')return null;
  const ids=new Set();for(const r of s.responses){if(typeof r?.id!=='string'||!r.id||ids.has(r.id)||typeof r.text!=='string')return null;ids.add(r.id);}
  return s;
}
// Must equal the single-column breakpoint in host-panel.css: @container rt-panel (max-width:760px).
const narrowPanel=760;
function unifiedCompareView(api) {
  const {h,comparing,setComparing,root}=api,[mobile,setMobile]=useState(false),[expanded,setExpanded]=useState(true);
  useEffect(()=>{if(!root||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(([entry])=>setMobile(entry.contentRect.width<=narrowPanel));observer.observe(root);return ()=>observer.disconnect();},[root]);
  const visible=!mobile||expanded;
  const toggle=e=>{
    setExpanded(true);
    if(comparing){setComparing(null);e.currentTarget.focus();return;}
    const snap=unifiedSnapshot(api.unifiedChat);
    const last=snap?.responses.at(-1),passage=snap?.selection||'',owners=passage?snap.responses.filter(r=>r.text.includes(passage)):[];
    e.currentTarget.focus();setComparing({trigger:e.currentTarget,key:snap?.sessionKey,source:passage?'selection':last?'r:'+last.id:'sample',passage,owner:owners.length===1?owners[0].id:null});
  };

  return h('section',{className:'rt-preview-workspace','aria-label':uiText('Live preview'),'data-expanded':visible},
    h('div',{className:'rt-preview-bar',role:'group','aria-label':uiText('Live preview')},
      !api.readingEnabled&&h('span',{className:'modebadge'},uiText('Theme disabled')),
      mobile&&h('button',{type:'button',className:'rt-preview-collapse','aria-expanded':expanded,onClick:()=>setExpanded(!expanded)},expanded?unifiedCopy(api,'Hide preview','Önizlemeyi gizle'):unifiedCopy(api,'Show preview','Önizlemeyi göster')),
      h('button',{type:'button',id:'compare',className:'rt-compare-toggle','aria-pressed':!!comparing,onMouseDown:e=>e.preventDefault(),onClick:toggle},uiText('Compare'))),
    comparing?h(UnifiedCompareContent,{...api,initial:comparing,visible}):visible&&h(UnifiedPaper,{api,kind:'preview',content:{sample:true}},api.composer));
}
// Source identity is ephemeral and separate from the look's save/export model.
function UnifiedCompareContent(api) {
  const {h,unifiedChat}=api,snap=unifiedSnapshot(unifiedChat),[,refresh]=useState(0),[choice,setChoice]=useState(api.initial),[active,setActive]=useState('draft');
  useEffect(()=>{
    const update=()=>refresh(v=>v+1),stops=[];
    for(const key of ['focusedStoredSessionId','focusedSessionId','focusedSessionOwner','activeSessionId','busyBySession']){
      const atom=api.host?.state?.[key];if(atom?.listen)stops.push(atom.listen(update));else if(atom?.subscribe)stops.push(atom.subscribe(update));
    }
    globalThis.window?.addEventListener('focus',update);globalThis.window?.addEventListener('hashchange',update);
    return ()=>{for(const stop of stops)stop?.();globalThis.window?.removeEventListener('focus',update);globalThis.window?.removeEventListener('hashchange',update);};
  },[api.host]);
  const live=snap&&snap.sessionKey===choice.key?snap:null;
  const passage=live&&choice.passage&&(live.selection===choice.passage||live.responses.some(r=>r.id===choice.owner&&r.text.includes(choice.passage)));
  const source=choice?.source,sample=source==='sample',value=source==='selection'?(passage?choice.passage:null):live?.responses.find(r=>'r:'+r.id===source)?.text;
  const content=sample?{sample:true}:typeof value==='string'?{text:value}:null;
  const options=[...(!content?[{value:'unavailable',label:unifiedCopy(api,'Unavailable','Kullanılamıyor')}]:[]),
    {value:'sample',label:unifiedCopy(api,'Built-in sample','Yerleşik örnek')},...(passage?[{value:'selection',label:unifiedCopy(api,'Selected passage','Seçili pasaj')}]:[]),
    ...(live?.responses??[]).map((r,i)=>({value:'r:'+r.id,label:unifiedCopy(api,'Response','Yanıt')+' '+(i+1)}))];
  return h('div',{className:'rt-compare-content',style:api.visible?undefined:{display:'none'}},
    api.ui.select({label:unifiedCopy(api,'Content source','İçerik kaynağı'),value:content?source:'unavailable',options,onChange:v=>{if(v!=='unavailable')setChoice({...choice,source:v});}}),
    !sample&&!live&&h('p',{role:'status'},unifiedCopy(api,'Focused conversation unavailable.','Odaktaki sohbet kullanılamıyor.')),
    !content&&live&&h('p',{role:'status'},unifiedCopy(api,'Selected content is no longer available.','Seçilen içerik artık kullanılamıyor.')),
    content&&h('div',{className:'rt-compare-sides',role:'group','aria-label':uiText('Compare')},['saved','draft'].map(k=>h('button',{type:'button',key:k,'aria-pressed':active===k,onClick:()=>setActive(k)},k==='saved'?unifiedCopy(api,'Saved','Kayıtlı'):unifiedCopy(api,'Draft','Taslak')))),
    content&&h('div',{className:'rt-compare-grid'},['saved','draft'].map(k=>{const label=k==='saved'?unifiedCopy(api,'Saved','Kayıtlı'):unifiedCopy(api,'Draft','Taslak');return h('section',{key:k,'data-rt-side':k,'data-rt-active':active===k,'aria-label':label},h('h3',{},label),h(UnifiedPaper,{api,kind:k,content}));})));
}
