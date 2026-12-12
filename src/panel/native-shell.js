// Module scope, after controls.js. No host state lives in the shell.
function nativeTabs(tab,pick,iconOnly=false){
  const count=tabNames.length,i=tabNames.indexOf(tab);
  // A lone modifier key after a click makes Chromium match :focus-visible; keep the ring for real keyboard use only.
  const pointer=(e,on)=>{if(on)e.currentTarget.dataset.pointer='';else delete e.currentTarget.dataset.pointer;};
  return h('div',{className:'tabs rt-tabs',role:'tablist','aria-label':uiText('Settings'),onPointerDown:e=>pointer(e,true),
    onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget))pointer(e,false);},onKeyDown:e=>{
    if(!['Shift','Control','Alt','Meta','CapsLock'].includes(e.key))pointer(e,false);
    const to={ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[e.key];
    if(to!=null){e.preventDefault();pick(tabNames[to]);const next=e.currentTarget.children[to];next.focus();next.scrollIntoView?.({block:'nearest',inline:'nearest'});}
  }},tabNames.map(n=>withTip(iconOnly&&uiText(n),h('button',{key:n,type:'button',role:'tab',id:'rt-tab-'+n,className:tab===n?'active':'','aria-label':uiText(n),...tipProps(iconOnly&&uiText(n)),'aria-selected':tab===n,'aria-controls':'rt-pane-'+n,tabIndex:tab===n?0:-1,onClick:()=>pick(n)},icon(tabIcons[n],{size:16}),h('span',{className:'rt-tab-label','aria-hidden':true},uiText(n))),n)));
}
const tabIcons={Themes:'palette',Typography:'type',Colors:'pipette',Layout:'layout',Sidebar:'sidebar'};
// The chosen tab is the visible title; the category's heading is kept for assistive technology only. A category that has its own reset ({label, disabled, run}) shows it as a small "Reset" text button (its full name is the accessible name and tooltip); Themes has none, and the open color editor keeps only its role reset.
const categoryReset=(api,tab)=>tab==='Layout'?layoutCategoryReset(api):tab==='Typography'?api.typographyReset?.()??null:tab==='Colors'&&!api.colorKey?api.colorsReset?.()??null:null;
// data-rt-category lets Search index the reset icon with its category. tools: controls that belong to the whole category (Themes' appearance mode), laid out where a reset would sit.
// V6.4: the reset says what it resets ("Reset typography"); Typography and Sidebar name their first group in this row (Reading, Style).
const categoryTitles={Typography:'Reading'};
function CategoryHead({tab,reset,tools,folded}){
  const title=!tools&&categoryTitles[tab];
  return h('div',{className:folded?'rt-category-head rt-head-folded':'rt-category-head','data-rt-category':tab},h('h2',{className:'rt-visually-hidden'},uiText(tab)),title&&h('h3',{className:'rt-category-title'},uiText(title)),tools,reset&&iconButton({icon:'reset',size:'xs',label:reset.label,className:'rt-reset',disabled:reset.disabled,onClick:reset.run}));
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
  const fixed=!native&&fixedGraphite(d,side),fixedDark=fixed&&side==='dark',calm=d.family==='Calm';
  const paint=native?null:palettePaint(p,d.family,side),ground=paint?.ground??(hex(tokens?.background)?chatGround({bg:tokens.background}):style['--bg']);
  const band=side==='dark'?'#2B2E30':'#ECEEEF',card=fixedDark?graphiteRenkleri.codeCard:!native?codeCardBg(p):hex(tokens?.background)&&hex(tokens?.card)?codeCardBg({bg:tokens.background,surface:tokens.card}):style['--card'];
  if(native)style['--rt-body-fill']='color-mix(in srgb,currentColor 94%,transparent)';
  else {
    if(calm&&p.text===themePart('Calm',side).text)style['--text']=paint.rowInk;
    style['--tablerows']=p.tableStripe??(calm?band:mixHex(ground,fixedDark?'#FFFFFF':p.text,.05));
    if(fixedDark)style['--sidebar']=p.sidebar??ground;
    if(fixed)style['--selection']=side==='dark'?'#339CFF38':'#0285FF38';
  }
  Object.assign(style,{colorScheme:side,'--rt-painted-bg':ground,'--rt-row-ink':paint?.rowInk??style['--text'],
    '--rt-code-card':card,'--rt-inline-bg':native?'var(--ui-inline-code-background,var(--card))':fixedDark?card:isDark(p.bg)?mixHex(ground,'#FFFFFF',.07):mixHex(ground,'#141414',.05),
    '--rt-header':calm?band:style['--card'],'--rt-header-ink':calm?paint.rowInk:style['--headings'],
    '--rt-selection-ink':native?(tokens?.midgroundForeground??'var(--dt-midground-foreground,HighlightText)'):fixed?p.text:legibleInk(style['--selection']),
    // Hermes' code card text is 0.7rem × the chat text scale in either shell, then the Code size share (reading-layout.js).
    '--rt-mono':previewFont(type.codeFont,true),'--rt-code-size':`calc(${0.7*16*scale/100}px * ${type.codeSize/100})`,'--rt-inline-size':'.9em','--rt-lig':type.ligatures==='off'?'none':'normal',
    '--rt-syntax':style['--code'],'--rt-keyword':style['--bold']});
  if(native||d.codeColors===false)Object.assign(style,{
    '--rt-syntax':'light-dark(#0a3069,#96d0ff)','--rt-keyword':'light-dark(#cf222e,#f47067)',
    '--rt-binding':'light-dark(#0550ae,#6cb6ff)','--rt-param':'light-dark(#953800,#f69d50)',
    '--rt-fn':'light-dark(#8250df,#dcbdfb)','--rt-plain':usePierreSample()?'light-dark(#1f2328,#d1d7e0)':'light-dark(#1f2328,#adbac7)',
    '--rt-comment':usePierreSample()?'light-dark(#59636e,#9198a1)':'light-dark(#57606a,#768390)','--rt-comment-style':'normal'});
  if(previewSystemColors(d))Object.assign(style,{'--bg':'Canvas','--rt-painted-bg':'Canvas','--card':'Canvas','--rt-code-card':'Canvas','--rt-inline-bg':'Canvas','--rt-header':'Canvas','--tablerows':'Canvas','--sidebar':'Canvas',
    '--text':'CanvasText','--secondary':'CanvasText','--headings':'CanvasText','--bold':'CanvasText','--code':'CanvasText','--rt-row-ink':'CanvasText','--rt-header-ink':'CanvasText','--rt-syntax':'CanvasText','--rt-keyword':'CanvasText','--rt-body-fill':'currentColor','--links':'LinkText','--accent':'Highlight','--selection':'Highlight','--rt-selection-ink':'HighlightText','--highlight':'Mark','--errors':'CanvasText','--tablelines':'CanvasText'});
  // Table cells under Rounded and roomy: the saved body size or Hermes' 13px, times the chat text scale (layout.js roundedRoomy).
  style['--rt-cell-size']=`calc(${type.bodyPx||13}px * ${scale/100})`;
  style['--rt-caption-size']=`calc(.75rem * ${scale/100})`;
  const chatStyle={fontSize:`calc(${(type.bodyPx||textBasePx())+'px'} * ${scale/100})`,lineHeight:type.lineHeight||inheritedLine,'--rt-preview-measure':type.lineWidthCh==='max'?'none':type.lineWidthCh+'ch',fontFamily:previewFont(type.bodyFont,false),'--pg':type.paragraphEm+'em',
    // The transcript uses the shared heading scale except for Kamikodo. Leave host themes alone.
    ...(!native&&d.family!=='Clarity'?{'--rt-h2-size':okumaDuzeni.headingScale[1]+'em','--rt-h3-size':okumaDuzeni.headingScale[2]+'em',
      '--rt-h2-line':4/3,'--rt-h3-line':1.6,'--rt-heading-weight':600}:{}),
    ...(calm?{'--rt-li-gap':'.25em','--rt-cell-padding':'.35em .5em',
      ...(type.paragraphEm===okumaDuzeni.defaults.paragraphEm?{'--rt-paragraph-margin':'.25em 0'}:{})}:{}),
    ...(d.family==='Clarity'?{fontWeight:kamikodoType.weight,'--rt-h2-size':kamikodoType.headingScale[1]+'em','--rt-h3-size':kamikodoType.headingScale[2]+'em','--rt-table-frame':p.tableLine??'color-mix(in srgb,var(--text) 30%,transparent)','--rt-li-gap':'.25em','--rt-strong-weight':kamikodoType.strong}:{'--rt-strong-weight':'initial'})};
  return {style,chatStyle,native,tokens};
}
// The system's forced colors (Windows High Contrast): the sample shows system inks, and the contrast checker gives no ratio.
function previewSystemColors(){return !!globalThis.matchMedia?.('(forced-colors: active)').matches;}
function validPreviewPalette(p){return !!p&&yaziRenkleri.validate(p).canSave&&['highlight','selection','sidebar','tableStripe','tableLine'].every(k=>!(k in p)||roleHex(k,p[k]));}
// Compare and the editor inspect the same paint tokens as the sample, not the palette seeds.
function previewWorstPair(d,side,layout,role,visit){
  if(d.family==='Current'||previewSystemColors(d)||!validPreviewPalette(d[side]))return null;
  const {style:s}=nativePreviewModel(d,side,d.scale,{}),ground=s['--rt-painted-bg'],card=s['--rt-code-card'],text=s['--text'];
  let worst=null;
  const add=(ink,bg,fg,fill,edit=ink)=>{
    if(role&&role!==ink&&role!==bg&&role!==edit)return;
    const ratio=overlayRatio(fg,fill,ground);
    if(!Number.isFinite(ratio))return;
    const pair={ink,bg,ratio,edit};visit?.(pair);if(!worst||ratio<worst.ratio)worst=pair;
  };
  add('text','bg',text,ground);
  add('text','bg',blend(d[side].text,ground,.94),ground);
  add('text','surface',blend(d[side].text,card,.94),card);
  for(const [k,v] of [['muted','--secondary'],['heading','--headings'],['label','--bold'],['link','--links'],['error','--errors']])add(k,'bg',s[v],ground);
  add('heading','surface',s['--rt-header-ink'],s['--rt-header']);
  add('inlineCode','Inline code background',s['--code'],s['--rt-inline-bg']);
  if(d.codeColors!==false){for(const [k,v] of [['heading','--headings'],['label','--bold'],['link','--links'],['inlineCode','--code'],['muted','--secondary']])add(k,'surface',s[v],card);}
  else for(const v of ['--rt-syntax','--rt-keyword'])add('Hermes syntax','surface',s[v],card,'surface');
  add('text','sidebar',text,s['--sidebar'],'sidebar');
  add('text','highlight',text,s['--highlight'],'highlight');
  if(layout?.stripedRows!==false)add('text','tableStripe',s['--rt-row-ink'],s['--tablerows'],'tableStripe');
  add('Selection text','selection',s['--rt-selection-ink'],s['--selection'],'selection');
  add('Button text','accent',legibleInk(s['--accent']),s['--accent'],'accent');
  // Decorative lines have a ratio in their own editor, never a text minimum.
  if(role==='tableLine')add(role,'bg',s['--tablelines'],ground);
  return worst;
}
function nativePane(api,tab){
  switch(tab){
    case 'Themes': return [api.themes(parts=>h(unifiedTransferControls,{...api,key:'transfer',...parts}))];
    case 'Typography': return api.typography();
    case 'Colors': return api.colorKey?api.pickerView():[api.colorsView(),h(unifiedContrastView,{...api,key:'contrast'})];
    case 'Layout': return api.layoutView(api.ui);
    case 'Sidebar': return sidebarControls(api);
    default: return null;
  }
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
      if(node.closest('[data-rt-category]')!==pane)continue; // a nested category (the head) indexes its own controls
      // The numeric editor and slider in a range change the same setting.
      if(node.type==='number'&&node.matches('.range .numeric input')&&node.closest('.range').querySelector(':scope > input[type=range]:enabled'))continue;
      const target=node.matches(controls)?node:node.querySelector(controls);
      if(!target)continue;
      const label=(node.getAttribute('aria-label')||node.labels?.[0]?.textContent||node.title||node.textContent||'').trim();
      if(label)rows.push({tab,label,node:target});
    }
  }
  return rows;
}
// V6.12: the top row's More (…) menu. Its one written item, Restore defaults…, asks first in a dialog (Cancel has the focus); nothing is
// restored by a single press. Escape, a press outside or Tab away close the menu and give the focus back to More.
// V6.12.1: while Short answers are on (their own stored setting), the menu also offers to turn them off; nothing changes until chosen.
// If the change cannot be confirmed, the item offers to read the setting again. Either way the focus goes back to More.
function RestoreMenu({layoutReset,sidebarReset,canRestore,onConfirm,short,onShortOff,onShortRead}){
  const [open,setOpen]=useState(false),[asking,setAsking]=useState(false),[trigger,setTrigger]=useState(null),[menu,setMenu]=useState(null);
  const close=(back=true)=>{setOpen(false);if(back)trigger?.focus?.({preventScroll:true});};
  useEffect(()=>{if(!open||!menu)return;menu.querySelector('[role=menuitem]')?.focus();const doc=menu.ownerDocument,away=e=>{if(!menu.contains(e.target)&&!trigger?.contains?.(e.target))setOpen(false);};
    doc.addEventListener('pointerdown',away,true);return ()=>doc.removeEventListener('pointerdown',away,true);},[open,menu,trigger]);
  const keys=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
    if(e.key==='Tab'){setOpen(false);return;}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return;
    e.preventDefault();e.stopPropagation();
    const items=Array.from(e.currentTarget.querySelectorAll('[role=menuitem]')),n=items.length;
    const i=items.indexOf(e.currentTarget.ownerDocument.activeElement);
    const next=e.key==='Home'?0:e.key==='End'?n-1:(i+n+(e.key==='ArrowDown'?1:-1))%n;
    items[next]?.focus();
  };
  return h('span',{className:'rt-more-wrap'},
    iconButton({icon:'more',label:'More actions',iconSize:16,className:'quiet rt-restore rt-more','aria-haspopup':'menu','aria-expanded':open,onClick:e=>{setTrigger(e.currentTarget);setOpen(!open);}}),
    open&&h('div',{ref:setMenu,role:'menu',className:'rt-menu','aria-label':uiText('More actions'),onKeyDown:keys},
      layoutReset&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-layout-reset','aria-disabled':layoutReset.disabled||undefined,onClick:()=>{if(layoutReset.disabled)return;close();layoutReset.run();}},uiText(layoutReset.label)),
      sidebarReset&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-sidebar-reset','aria-disabled':sidebarReset.disabled||undefined,onClick:()=>{if(sidebarReset.disabled)return;close();sidebarReset.run();}},sidebarReset.label),
      h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-restore-item','aria-disabled':!canRestore||undefined,onClick:()=>{if(!canRestore)return;setOpen(false);setAsking(true);}},uiText('Restore defaults…')),
      short?.enabled===true&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-short-off','aria-disabled':short.busy||undefined,onClick:()=>{if(short.busy)return;close();onShortOff?.();}},uiText('Turn off Short answers')),
      short?.error==='saveError'&&h('button',{type:'button',role:'menuitem',className:'rt-menu-item rt-short-read',onClick:()=>{close();onShortRead?.();}},uiText('Check Short answers again'))),
    asking&&h(NativeDialog,{title:'Restore defaults?',trigger,initialFocus:'.rt-cancel',onDismiss:()=>setAsking(false)},
      h('p',{className:'rt-dialog-text'},uiText('Theme, mode, text size and type edits go back to how they were before Readmorph. Saved themes are kept. Undo stays available for a few seconds.')),
      h('div',{className:'rt-dialog-actions'},sdkButton({label:'Cancel',className:'rt-cancel',variant:'ghost',onClick:()=>setAsking(false)}),
        sdkButton({label:'Restore defaults',className:'rt-confirm-restore',variant:'default',onClick:()=>{setAsking(false);onConfirm();}}))));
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
    h(typeof sdk!=='undefined'&&sdk.DialogHeader||'div',{className:'rt-dialog-head flex-row'},h('h2',{},uiText(title)),sdkButton({size:'icon-xs','aria-label':uiText('Close'),onClick:onDismiss,children:icon(16,'M18 6 6 18','m6 6 12 12')})),children);
}
// extra: settings that only the active category draws (its reset icon, Themes' mode), listed for every category; picking one opens it there.
function NativeSettingsSearch({root,pick,extra=[]}){
  const [query,setQuery]=useState(''),[rows,setRows]=useState([]),[at,setAt]=useState(0),[list,setList]=useState(null);
  useEffect(()=>{const found=searchableSettings(root);setRows([...found,...extra.filter(e=>!found.some(r=>r.tab===e.tab&&r.label===e.label))]);},[root]);
  useEffect(()=>{list?.querySelector?.('[data-active]')?.scrollIntoView?.({block:'nearest'});},[list,at,query]);
  const locale=panelLocale(),normalize=value=>value.normalize('NFC').toLocaleLowerCase(locale);
  const text=normalize(query.trim()), matches=rows.filter(r=>!text||normalize(r.label).includes(text)||normalize(uiText(r.tab)).includes(text));
  const Field=sdkKit().SearchField,cur=Math.min(at,matches.length-1),type=v=>{setQuery(v);setAt(0);};
  // Like Hermes' command palette: Up and Down move the chosen row (it wraps), Enter in the field opens it. The rows stay buttons, so Tab and a click work as before.
  const [moved,setMoved]=useState(false);
  const keys=e=>{
    if(e.nativeEvent?.isComposing||e.keyCode===229)return;
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&matches.length){e.preventDefault();setMoved(true);setAt((cur+(e.key==='ArrowDown'?1:matches.length-1))%matches.length);}
    else if(e.key==='Enter'&&e.target.tagName==='INPUT'&&matches.length){e.preventDefault();const m=matches[cur];pick(m.tab,m.label,m.node);}
  };
  return h('div',{onKeyDown:keys},Field?h(Field,{variant:'box',containerClassName:'rt-sdk-search','aria-label':uiText('Search settings'),placeholder:uiText('Search settings'),value:query,onChange:type}):h('input',{type:'search','aria-label':uiText('Search settings'),placeholder:uiText('Search settings'),value:query,onChange:e=>type(e.target.value)}),
    moved&&matches.length>0&&h('p',{role:'status',className:'rt-sr'},matches[cur].label+', '+uiText(matches[cur].tab)+' · '+(cur+1)+'/'+matches.length),
    matches.length?h('ul',{className:'rt-results',ref:setList},matches.map(({tab,label,node},i)=>h('li',{key:i},h('button',{type:'button','data-active':i===cur||undefined,'aria-current':i===cur?'true':undefined,onPointerMove:()=>{if(i!==cur)setAt(i);},onClick:()=>pick(tab,label,node)},label,h('small',{},uiText(tab)))))):h('p',{role:'status'},uiText('No matching settings')));
}
