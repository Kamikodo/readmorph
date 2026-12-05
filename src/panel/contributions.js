    // icon: a Codicon name for the Settings ▸ Plugins rail (Hermes shows a plug without it).
    ctx.registerSettingsPage?.({id:'ayarlar',title:'Readmorph',icon:'book',render:()=>h(Page)});
    if(typeof PALETTE_AREA==='string')ctx.register({id:'palette-open',area:PALETTE_AREA,data:{id:'okuma-temasi.open',
      get label(){return uiText('Readmorph: open settings');},keywords:['reading','theme','settings'],run:()=>host.navigate?.('/settings?tab=plugins&plugin=okuma-temasi')}});
    // Hermes runs ctx.onDispose cleanups on disable/reload; a returned function alone left the width rule behind.
    // A step that throws (a host unsubscribe, an addon stop) must not skip the rest; the first error is thrown after all ran.
    // Once only: the value returned is also an onDispose callback, and a late call must not touch the next register().
    let disposed=false;
    const cleanup=()=>{if(disposed)return;disposed=true;let failure;const run=f=>{try{f();}catch(e){failure??=e;}};
      run(()=>globalThis.window?.removeEventListener('storage',storageChanged));run(()=>themeObserver?.disconnect());run(()=>unifiedChat.dispose());run(stopFirst);run(()=>stopScale?.());
      for(const sheet of Object.values(ownSheets))sheet.remove();for(const stop of detach)run(stop);
      if(shortRequest){clearTimeout(shortRequest.timer);shortRequest=null;}
      for(const face of faces)run(()=>globalThis.document?.fonts?.delete?.(face));
      // The panel's own short timers would otherwise fire into a page that is gone.
      for(const t of [sideTimer,deleteTimer,undoTimer,savedTimer])globalThis.clearTimeout?.(t);
      if(failure)throw failure;};
    ctx.onDispose?.(cleanup);
