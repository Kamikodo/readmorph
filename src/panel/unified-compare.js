// Module-scope @part after panel/controls.js. Both views are read-only projections.
const unifiedCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;
function unifiedPalette(d,side) {
  const p=d[side];
  if (!p || !yaziRenkleri.validate(p).canSave || ['highlight','selection','sidebar','tableStripe','tableLine'].some(k=>k in p&&!roleHex(k,p[k]))) return null;
  const {ground,rowInk}=palettePaint(p,d.family,side), fixed=fixedGraphite(d,side), dark=side==='dark', calm=d.family==='Calm';
  const band=dark?'#2B2E30':'#ECEEEF';
  return {p,ground,rowInk,card:fixed&&dark?graphiteRenkleri.codeCard:codeCardBg(p),
    body:calm&&p.text===themePart('Calm',side).text?rowInk:p.text,
    link:calm?(dark?'#A9C7D6':'#395B70'):p.textRoles.link,
    sidebar:fixed&&dark?(p.sidebar??'#181818'):sidebarTone(p),
    header:calm?band:p.surface,headerInk:calm?rowInk:p.textRoles.heading,
    stripe:p.tableStripe??(calm?band:mixHex(ground,fixed&&dark?'#FFFFFF':p.text,.05)),
    mark:highlightColor(p), selection:fixed?(dark?'#339CFF38':'#0285FF38'):(p.selection??p.accent),
    selectionInk:fixed?p.text:legibleInk(p.selection??p.accent),line:tableLineColor(p,fixed&&dark),error:colors(p).destructive};
}
// Only modeled text/background pairs. A decorative table hairline has no text minimum.
function unifiedWorstPair(d,side,layout) {
  if (d.family==='Current'||d.unified?.systemColors||d.unified?.highContrast||globalThis.matchMedia?.('(forced-colors: active)').matches) return null;
  const q=unifiedPalette(d,side); if(!q)return null;
  const {p,ground,card}=q;
  let worst=null;
  const add=(ink,bg,fg,fill,edit=ink)=>{const ratio=overlayRatio(fg,fill,ground);if(Number.isFinite(ratio)&&(!worst||ratio<worst.ratio))worst={ink,bg,ratio,edit};};
  add('text','bg',q.body,ground);
  add('text','bg',blend(p.text,ground,.94),ground);
  add('text','surface',blend(p.text,card,.94),card);
  for(const [k,c] of [['muted',p.muted],['heading',p.textRoles.heading],['label',p.textRoles.label],['link',q.link],['error',q.error]])add(k,'bg',c,ground);
  add('heading','surface',q.headerInk,q.header);
  const inline=isDark(p.bg)?mixHex(ground,'#FFFFFF',.07):mixHex(ground,'#141414',.05);
  add('inlineCode','surface',p.textRoles.inlineCode,fixedGraphite(d,side)&&side==='dark'?card:inline);
  if(d.codeColors!==false)for(const k of ['heading','label','link','inlineCode','muted'])add(k,'surface',p.textRoles[k]??p[k],card);
  add('text','sidebar',p.text,q.sidebar,'sidebar');
  add('text','highlight',p.text,q.mark,'highlight');
  if(layout?.stripedRows!==false)add('text','tableStripe',q.rowInk,q.stripe,'tableStripe');
  add('Selection text','selection',q.selectionInk,q.selection,'selection');
  add('Button text','accent',legibleInk(p.accent),p.accent,'accent');
  return worst;
}
// Append beside colorsView(), not instead of it: the existing Fix all keeps its checks and handler.
function unifiedContrastView(api) {
  const {h,draft,side,openColor,refocus}=api, pair=unifiedWorstPair(draft,side,api.layoutDraft);
  const label=k=>uiText(allRoles.find(([key])=>key===k)?.[1]??(k==='Selection text'?unifiedCopy(api,k,'Seçim metni'):unifiedCopy(api,k,'Düğme metni')));
  return h('section',{'aria-label':unifiedCopy(api,'Advanced contrast','Gelişmiş kontrast')},h('h3',{},uiText('Lowest contrast')),
    pair?h('p',{},pair.ratio.toFixed(2)+':1 · '+label(pair.ink)+' / '+label(pair.bg)):h('p',{},uiText('Contrast unavailable')),
    pair&&h('button',{type:'button',onClick:()=>{openColor(pair.edit);refocus?.('.spectrum');}},unifiedCopy(api,'Edit color','Rengi düzenle')+' · '+label(pair.edit)));
}

function unifiedColumn(api,kind,content) {
  const {h}=api,d=api[kind],saved=kind==='saved',label=saved?unifiedCopy(api,'Saved look','Kayıtlı görünüm'):unifiedCopy(api,'Draft','Taslak');
  const mode=saved?d.mode:api.mode??d.mode,side=mode==='system'?api.appearance?.resolvedMode:mode,original=d.family==='Current';
  const q=!original&&unifiedPalette(d,side),missing=()=>h('section',{key:kind},h('h3',{},label),uiText('Original palette unavailable for this mode.'));
  if(!['dark','light'].includes(side)||(!original&&!q))return missing();
  const type=d.readingLayout,layout=normalizeLayout(saved?api.appliedLayout:api.layoutDraft),scale=(saved?api.scale:api.percent)??d.scale;
  const {style,chatStyle:body,tokens}=nativePreviewModel(d,mode,scale,{nativeMode:side,resolvedMode:side,tokensFor:api.tokensFor,inheritedLine:api.inheritedLine});if(original&&!tokens)return missing();
  const paint={...style,...(q?{'--text':q.body,'--links':q.link,'--tablerows':q.stripe,'--sidebar':q.sidebar,'--selection':q.selection}:{}),colorScheme:side,
    '--rt-selection-ink':q?.selectionInk??tokens?.midgroundForeground,'--rt-header':q?.header??'var(--card)','--rt-header-ink':q?.headerInk??'var(--headings)',
    '--rt-code-card':q?.card??'var(--card)','--ink':'var(--text)','--muted':'var(--secondary)','--panel':'var(--card)','--line':'var(--tablelines)',
    color:'var(--text)',height:'auto',minHeight:0,maxHeight:'none'};
  const flags=Object.keys(layout).filter(key=>layout[key]).join(' '), chat={className:'chat rt-chat'+(type.spacing==='wide'?' wide-spacing':'')+(layout.messageBubble?' round-bubbles':'')+(layout.chatScrollbar?' show-scrollbar':''),style:body};
  // This HTML branch accepts ONLY the shipped bilingual fixture. Real text is always a React child.
  const article=content.sample?h('div',{...chat,onClick:api.sampleClick,dangerouslySetInnerHTML:{__html:v9Sample(api.t?.('sampleLocale')==='tr',api.short?.enabled).replace(/id="rt-v9-([\w]+)"/g,'data-rt-example="$1"')}}):
    h('div',chat,content.text.split(/(?<=\n\n)/).map((s,i)=>h('p',{key:i,style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}},s)));
  const scrollMode=d.unified?.scrollVisibility==='scroll';let detach;
  return h('section',{key:kind,'aria-label':label},h('h3',{},saved?unifiedCopy(api,'Saved','Kayıtlı'):label),
    h('div',{className:'preview rt-compare-paper'+(layout.sidebarEdges?' sidebar-styled':'')+(layout.menusDialogs?' menus-styled':''),'data-okuma-preview':'','data-rm-colors':d.unified?.systemColors?'':undefined,'data-layout-flags':flags,'data-rt-codex':d.codexStyle?'true':undefined,style:paint,
    ref:scrollMode?node=>{detach?.();if(node)detach=unifiedGeometry.apply(node,d.unified,type.spacing);}:undefined},
    !scrollMode&&h('style',{},unifiedGeometry.css('preview',d.unified,type.spacing)),article));
}

// No history reads: an invalid/ambiguous identity is not a request to display another response.
function unifiedSnapshot(chat){
  const s=chat?.snapshot();
  if(typeof s?.sessionKey!=='string'||!s.sessionKey||!Array.isArray(s.responses)||typeof s.selection!=='string')return null;
  const ids=new Set();for(const r of s.responses){if(typeof r?.id!=='string'||!r.id||ids.has(r.id)||typeof r.text!=='string')return null;ids.add(r.id);}
  return s;
}
function unifiedCompareView(api) {
  const {h}=api,[opened,setOpened]=useState(null);
  const open=e=>{
    const snap=unifiedSnapshot(api.unifiedChat);
    const last=snap?.responses.at(-1),passage=snap?.selection||'',owners=passage?snap.responses.filter(r=>r.text.includes(passage)):[];
    setOpened({trigger:e.currentTarget,initial:{key:snap?.sessionKey,source:passage?'selection':last?'r:'+last.id:'sample',passage,owner:owners.length===1?owners[0].id:null}});
  };
  return h('div',{className:'rt-compare-launch'},h('button',{type:'button',id:'compare',className:'quiet','aria-haspopup':'dialog',onMouseDown:e=>e.preventDefault(),onClick:open},uiText('Compare')),
    opened&&h(NativeDialog,{title:'Compare',trigger:opened.trigger,onDismiss:()=>setOpened(null)},h(UnifiedCompareContent,{...api,initial:opened.initial})));
}
// Only the modal owns the selected content; unmounting it releases the transient passage.
function UnifiedCompareContent(api) {
  const {h,unifiedChat}=api,snap=unifiedSnapshot(unifiedChat),[,refresh]=useState(0),[choice,setChoice]=useState(api.initial);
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
  return h('div',{className:'rt-compare-content'},
    api.ui.select({label:unifiedCopy(api,'Content source','İçerik kaynağı'),value:content?source:'unavailable',options,onChange:v=>{if(v!=='unavailable')setChoice({...choice,source:v});}}),
    !live&&h('p',{role:'status'},unifiedCopy(api,'Focused conversation unavailable.','Odaktaki sohbet kullanılamıyor.')),
    !content&&live&&h('p',{role:'status'},unifiedCopy(api,'Selected content is no longer available.','Seçilen içerik artık kullanılamıyor.')),
    content&&h('div',{className:'rt-compare-grid'},['saved','draft'].map(k=>unifiedColumn(api,k,content))),
    h('style',{},`@scope (.rt-panel) { .rt-dialog:has(.rt-compare-content){width:min(96vw,64rem)} }
      @scope (.rt-compare-content) {
        .rt-compare-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:8px;margin-top:12px}
        .rt-compare-grid>section{min-width:0}.rt-compare-grid>section>h3{color:var(--ink);font-size:12px;font-weight:600;margin:0 0 6px}
      }
      @scope (.rt-compare-paper) {
        :scope{--rt-painted-bg:var(--bg);--rt-body-fill:currentColor;--rt-row-ink:var(--text);padding:12px;border:1px solid var(--tablelines);background-color:var(--rt-painted-bg)}
        :scope .chat {max-width:var(--rt-preview-measure)!important;max-height:55vh;overflow:auto}
        :scope .chat table{min-width:0;overflow-wrap:anywhere}
        :scope .chat th{background:var(--rt-header);color:var(--rt-header-ink)} :scope .chat pre{background:var(--rt-code-card);white-space:pre-wrap;overflow-wrap:anywhere}
        :scope .chat .examples span:nth-child(2){color:var(--rt-selection-ink)} :scope .chat button {background:var(--card);color:var(--text)}
        :scope:not([data-layout-flags~=tableCopy]) [data-rt-example=copyTable]{display:none}
        :where(:scope[data-rt-codex]) .chat :is(pre,.question){border-radius:.75rem} :where(:scope[data-rt-codex]) .tablewrap{border-radius:.5rem}
        :where(:scope[data-rt-codex]) .tablewrap :is(th,td){padding:.7em 1em} :where(:scope[data-rt-codex]) .composer{border-radius:1.25rem}
      }`));
}
