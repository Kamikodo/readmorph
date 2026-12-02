// Module scope, after controls.js. No host state lives in the shell.
function nativeTabs(tab,pick){
  const count=tabNames.length,i=tabNames.indexOf(tab);
  return h('div',{className:'tabs rt-tabs',role:'tablist','aria-label':uiText('Settings'),onKeyDown:e=>{
    const to={ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[e.key];
    if(to!=null){e.preventDefault();pick(tabNames[to]);e.currentTarget.children[to].focus();}
  }},tabNames.map(n=>h('button',{key:n,type:'button',role:'tab',id:'rt-tab-'+n,className:tab===n?'active':'','aria-selected':tab===n,'aria-controls':'rt-pane-'+n,tabIndex:tab===n?0:-1,onClick:()=>pick(n)},uiText(n))));
}
const previewFont=(v,mono)=>({arial:'Arial',georgia:'Georgia',serif:'serif','menlo-system':'Menlo',courier:'Courier New',system:mono?'monospace':'system-ui'})[v]??(okumaDuzeni.customFontName(v)?JSON.stringify(okumaDuzeni.customFontName(v))+','+(mono?'monospace':'sans-serif'):mono?'var(--dt-font-mono,monospace)':'var(--dt-font-sans,system-ui)');
function nativePreviewModel(d,mode,scale,{nativeMode,resolvedMode,tokensFor,inheritedLine}){
  const native=d.family==='Current',side=native?nativeMode:mode==='system'?resolvedMode:mode,p=d[side],tokens=native&&tokensFor(side),type=d.readingLayout;
  const color=k=>{
    if(native){const token=liveToken[k],value=tokens?.[token];
      if(k==='label'&&p?.textRoles?.label)return p.textRoles.label;
      if(k==='bg'&&!value)return 'var(--theme-background-seed,Canvas)';
      return value||(tokens?(k==='sidebar'?tokens.background:k==='highlight'||k==='selection'?tokens.ring:tokens.foreground):`var(--dt-${token.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())},CanvasText)`);
    }
    if(isTextRole(k))return p.textRoles[k];
    return p[k]??{sidebar:sidebarTone(p),tableLine:tableLineColor(p,side==='dark'&&fixedGraphite(d,side)),tableStripe:stripeColor(p),highlight:highlightColor(p),selection:p.accent,error:colors(p).destructive}[k];
  };
  const names=['bg','card','sidebar','tablelines','tablerows','text','secondary','headings','bold','links','code','accent','highlight','selection','errors'];
  const style=Object.fromEntries(allRoles.map(([k],i)=>['--'+names[i],color(k)]));
  if(native)style['--rt-body-fill']='color-mix(in srgb,currentColor 94%,transparent)';
  if(hex(tokens?.background))style['--rt-painted-bg']=chromePaint(tokens.background);
  if(!native){const paint=palettePaint(p,d.family,side);style['--rt-painted-bg']=paint.ground;style['--rt-row-ink']=paint.rowInk;}
  Object.assign(style,{'--rt-mono':previewFont(type.codeFont,true),'--rt-code-size':type.codeSize*.88+'%','--rt-inline-size':type.codeSize*.91+'%','--rt-lig':type.ligatures==='off'?'none':'normal','--rt-syntax':d.codeColors===false?(side==='dark'?'#8ada99':'#19653b'):'var(--code)','--rt-keyword':d.codeColors===false?(side==='dark'?'#79baff':'#175a9a'):'var(--links)'});
  const chatStyle={fontSize:`calc(${type.bodyPx?type.bodyPx+'px':'var(--conversation-text-base-size,13px)'} * ${scale/100})`,lineHeight:type.lineHeight||inheritedLine,'--rt-preview-measure':type.lineWidthCh==='max'?'none':type.lineWidthCh+'ch',fontFamily:previewFont(type.bodyFont,false),'--pg':type.paragraphEm+'em'};
  return {style,chatStyle,native,tokens};
}
function NativeReadingPane(api){return unifiedReadingControls(api,api.tab);}
function nativePane(api,tab){
  switch(tab){
    case 'Themes': return [api.themes(),h(unifiedTransferControls,{...api,key:'transfer'})];
    case 'Typography': return api.typography();
    case 'Colors': return api.colorKey?api.pickerView():[api.colorsView(),h(unifiedContrastView,{...api,key:'contrast'})];
    case 'Layout': return [api.layoutView('Conversation'),h(unifiedLayoutControls,{...api,key:'geometry'}),api.layoutView('Behavior'),api.layoutView('actions')];
    default: return h(NativeReadingPane,{...api,tab});
  }
}
function bindSampleReading(root,prefs){
  if(!root||!['nav','focus','systemColors','highContrast','reduceMotion'].some(k=>prefs?.[k]===true))return;
  const chat=root.querySelector(':scope > .rt-chat');if(!chat)return;
  // This adapter can see only the shipped example; the session adapter is separate.
  const owner=createUnifiedReading(root,prefs,{rows:()=>[{id:'readmorph-sample',el:chat,parts:[chat]}],
    text:(el,limit)=>el.innerText.slice(0,limit),live:el=>chat.contains(el)&&el.getClientRects().length>0,
    valid:()=>root.isConnected&&chat.isConnected,busy:()=>false});
  return ()=>owner.dispose();
}
function revealSetting(target){
  const closed=[];
  for(let d=target.closest('details');d;d=d.parentElement.closest('details'))if(!d.open)closed.unshift(d);
  for(const d of closed){d.querySelector(':scope > summary').click();d.open=true;}
  target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});
}
// Index only settings controls (never preview text). Re-resolve after the selected pane commits.
function searchableSettings(root){
  const rows=[];
  for(const pane of root.querySelectorAll('[data-rt-category]')){
    const tab=pane.dataset.rtCategory;
    const controls='summary,button:not(:disabled),input:not(:disabled),select:not(:disabled),a[download]';
    for(const node of pane.querySelectorAll(controls+',section[aria-label],[role="group"][aria-label]')){
      const hidden=node.closest('[hidden]');if(hidden&&hidden!==pane)continue;
      // The numeric editor and slider in a range change the same setting.
      if(node.type==='number'&&node.matches('.range .numeric > input')&&node.closest('.range').querySelector(':scope > input[type=range]:enabled'))continue;
      const target=node.matches(controls)?node:node.querySelector(controls);
      if(!target)continue;
      const label=(node.getAttribute('aria-label')||node.labels?.[0]?.textContent||node.title||node.textContent||'').trim();
      if(label)rows.push({tab,label,node:target});
    }
  }
  return rows;
}
function NativeDialog({title,onDismiss,trigger,children,initialFocus}){
  const [node,setNode]=useState(null);
  useEffect(()=>{if(!node)return;node.showModal();if(initialFocus)node.querySelector(initialFocus)?.focus();return ()=>{node.close();if(trigger?.isConnected)trigger.focus({preventScroll:true});};},[node,trigger,initialFocus]);
  function wrapTab(e){
    // Redesigned handles Escape on window and prevents the browser's native dialog cancel.
    if(e.key==='Escape'){e.stopPropagation();return;}
    if(e.key!=='Tab'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
    const stops=Array.from(node.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')).filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[hidden],[inert],[aria-hidden="true"]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
    const first=stops[0],last=stops.at(-1),edge=e.shiftKey?first:last;
    if(edge&&node.ownerDocument.activeElement===edge){e.preventDefault();(e.shiftKey?last:first).focus();}
  }
  return h('dialog',{className:'rt-dialog',ref:setNode,'aria-modal':true,'aria-label':uiText(title),onKeyDown:wrapTab,onCancel:e=>{e.preventDefault();onDismiss();}},
    h(typeof sdk!=='undefined'&&sdk.DialogHeader||'div',{className:'rt-dialog-head flex-row'},h('h2',{},uiText(title)),button('Close',onDismiss)),children);
}
function NativeSettingsSearch({root,pick}){
  const [query,setQuery]=useState(''),[rows,setRows]=useState([]);
  useEffect(()=>{setRows(searchableSettings(root));},[root]);
  const locale=panelLocale(),normalize=value=>value.normalize('NFC').toLocaleLowerCase(locale);
  const text=normalize(query.trim()), matches=rows.filter(r=>!text||normalize(r.label).includes(text)||normalize(uiText(r.tab)).includes(text));
  return h('div',{},h('input',{type:'search','aria-label':uiText('Search settings'),placeholder:uiText('Search settings'),value:query,onChange:e=>setQuery(e.target.value)}),
    matches.length?h('ul',{className:'rt-results'},matches.map(({tab,label,node},i)=>h('li',{key:i},h('button',{type:'button',onClick:()=>pick(tab,label,node)},label,h('small',{},uiText(tab)))))):h('p',{role:'status'},uiText('No matching settings')));
}
