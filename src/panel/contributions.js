    // icon: a Codicon name for the Settings ▸ Plugins rail (Hermes shows a plug without it).
    ctx.registerSettingsPage?.({id:'ayarlar',title:'Readmorph',icon:'book',render:()=>h(Page)});
    if(typeof PALETTE_AREA==='string')ctx.register({id:'palette-open',area:PALETTE_AREA,data:{id:'okuma-temasi.open',
      get label(){return uiText('Readmorph: open settings');},keywords:['reading','theme','settings'],run:()=>host.navigate?.('/settings?tab=plugins&plugin=okuma-temasi')}});
