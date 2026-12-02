    // icon: a Codicon name for the Settings ▸ Plugins rail (Hermes shows a plug without it).
    ctx.registerSettingsPage?.({id:'ayarlar',title:'Readmorph',icon:'book',render:()=>h(Page)});
    // ⌘K rows (Hermes app/command-palette/contrib.ts): added through ctx, so Hermes takes them out when the plugin stops or reloads.
    // A host without the palette or titlebar areas gets only the themes and the settings page.
    // While the panel is open its draft owns the look, so the rows that save say so instead of changing it underneath.
    const quick=change=>{const ui=liveUi();if(!ui)return;if(!readingOn){try{host.notify?.({kind:'info',title:'Readmorph',message:uiText('Readmorph is off. Turn it on in Settings ▸ Plugins ▸ Readmorph.')});}catch{}return;}if(pageOpen){panelQuick?.(change);return;}quickApply(ui,change,failed=>host.notify?.({kind:'error',title:'Readmorph',message:failureText(fallbackText(),failed)}));};
    const ours=ui=>!!applied&&ui?.themeName===nameOf(applied.slot);
    const lookOf=ui=>ours(ui)?applied.draft:baseDraft(ui.themeName,ui.mode);
    const wide=()=>{const ui=liveUi();return !!ui&&lookOf(ui).readingLayout.lineWidthCh==='max';};
    const paletteRow=(id,data)=>typeof PALETTE_AREA==='string'&&ctx.register({id:'palette-'+id,area:PALETTE_AREA,data:{id:'okuma-temasi.'+id,...data,get label(){return uiText(data.label);}} });
    paletteRow('next',{label:'Readmorph: next theme',keywords:['reading','theme','palette'],detailVariant:'state',keepOpen:true,
      detail:()=>{const ui=liveUi();if(!ui)return '';if(ours(ui))return themeLabel(applied.draft.family);return ui.availableThemes?.find(t=>t.name===ui.themeName)?.label??ui.themeName??'';},
      run:()=>{const ui=liveUi(),at=ui&&ours(ui)?themeNames.indexOf(applied.draft.family):-1;quick({family:themeNames[(at+1)%themeNames.length]});}});
    // Toggle between the full chat and the regular reading column.
    paletteRow('wide',{label:'Readmorph: wide column',keywords:['reading','width','line','on','off'],detailVariant:'state',keepOpen:true,detail:()=>uiText(wide()?'on':'off'),run:()=>quick({layout:{lineWidthCh:wide()?75:'max'}})});
    paletteRow('open',{label:'Readmorph: open settings',keywords:['reading','theme','settings'],run:()=>host.navigate?.('/settings?tab=plugins&plugin=okuma-temasi')});
    // The "Aa" menu: each change is saved at once, the way Save applies it. Hermes unmounts the titlebar while Settings is open, so it never meets the panel's draft.
    // titleBar.center, not titleBar.right: Hermes hides its own titlebar buttons on another plugin's full page when titleBar.right has entries (titlebar-controls.tsx pageOwnsTitlebar).
    const layoutKey={font:'bodyFont',lineWidth:'lineWidthCh'},quickFonts=bodyFonts.filter(f=>f[0]!=='custom');
    function QuickMenu({onImmediate,onError}={}){
      const ui=useTheme();useLive(ui);const [,tick]=useState(0),redraw=()=>tick(n=>n+1);
      useEffect(()=>supported?settings.subscribe('chatTextScale',redraw):undefined,[]);
      const get=k=>k==='size'?readScale():k==='theme'?(ours(ui)?applied.draft.family:null):lookOf(ui).readingLayout[layoutKey[k]];
      const t=useShortText('okuma-temasi'),[error,setError]=useState('');
      const report=failed=>{setError(failureText(t,failed));onError?.(failed);};
      const set=(k,v)=>{if(!readingOn)return;setError('');if(onImmediate&&k==='theme'&&v==='Current'){onImmediate(k,v,report);redraw();return;}
        if(k==='size'){if(!supported){report([]);return;}if(!transaction((store,step)=>changeScale(store,step,v),report))return;}
        else if(!quickApply(ui,k==='theme'?{family:v}:{layout:{[layoutKey[k]]:v}},report))return;onImmediate?.(k,v);redraw();};
        const [open,setOpen]=useState(false);
        if(onImmediate){const select=(key,label,opts)=>{const value=get(key)??'Current',list=opts.some(([v])=>v===value)?opts:[[value,okumaDuzeni.customFontName(value)??String(value)],...opts];return h('label',{className:'setting'},uiText(label),h('select',{'aria-label':uiText(label),value,onChange:e=>{const option=list.find(([v])=>String(v)===e.target.value);if(option)set(key,option[0]);}},list.map(([v,n])=>h('option',{key:v,value:v},key==='font'&&v==='keep'||key==='lineWidth'&&v==='max'?uiText(n):n))));};return h('div',{},button('Aa',()=>setOpen(true),false,'quiet'),open&&h('dialog',{'aria-label':uiText('Quick access'),ref:el=>{if(el&&!el.open)el.showModal();},onKeyDown:e=>{if(e.key==='Escape')e.stopPropagation();},onClose:()=>setOpen(false)},h('div',{className:'sectionhead'},uiText('Quick access'),button('Close',()=>setOpen(false))),h('p',{className:'hint'},uiText('Changes save immediately.')),error&&h('p',{role:'alert'},error),select('size','Text size',scales.map(v=>[v,v+'%'])),select('font','Body font',[...quickFonts,['custom:Inter','Inter'],['serif','System Serif']]),select('lineWidth','Line width',lineWidths),select('theme','Theme',[['Current','Hermes'],...themeTiles])));}
      return hizliMenu.render(h,{text:uiText,get,set,error,sizes:scales,fonts:quickFonts,lineWidths,themes:themeTiles});
    }
    if(typeof TITLEBAR_AREAS==='object'&&TITLEBAR_AREAS?.center)ctx.register({id:'hizli-menu',area:TITLEBAR_AREAS.center,render:()=>h(QuickMenu)});
    // Hermes runs ctx.onDispose cleanups on disable/reload; a returned function alone left the width rule behind.
    const cleanup=()=>{stopFirst();stopScale?.();displayType(null);for(const id of [defaultWidthId,layoutId,scaleId])globalThis.document?.getElementById(id)?.remove();for(const stop of detach)stop();
      if(shortRequest){clearTimeout(shortRequest.timer);shortRequest=null;}
      for(const face of faces)globalThis.document?.fonts?.delete?.(face);
      // The panel's own short timers would otherwise fire into a page that is gone.
      for(const t of [sideTimer,deleteTimer,undoTimer,savedTimer])globalThis.clearTimeout?.(t);};
    ctx.onDispose?.(cleanup);
