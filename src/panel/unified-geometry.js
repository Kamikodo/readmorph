// Top-level @part, after addons/unified-geometry.js. No draft writes on mount.
// The Layout category reset the shell shows by the title: {label, disabled, run}. Short answers and reading flags stay.
function layoutCategoryReset({draft,change,layout,changeLayout,layoutDraft,setLayoutDraft}) {
  const g=unifiedGeometry;
  const owned=['uiOverview','radius','borderWidth','borderColor','borderOpacity','shadowBlur','shadowDistance','shadowOpacity','inner','outer',...g.scrollKeys];
  return {label:'Reset layout',disabled:JSON.stringify(normalizeLayout(layoutDraft))===JSON.stringify(normalizeLayout())&&layout.spacing==='normal'&&!owned.some(k=>Object.hasOwn(draft.unified||{},k)),
    run:()=>{setLayoutDraft(normalizeLayout());changeLayout('spacing','normal');const next={...draft.unified};for(const key of owned)delete next[key];change('unified',next);}};
}
// LA-01: five groups (Chat, Code & tables, Spacing, Shape, Scrollbar); every setting and stored key stays, only the grouping changed.
// LA-02: no per-field or group-end resets. Each group has one reset icon in its open header (draft only, Save applies it); the tab reset stays by the title.
function unifiedLayoutControls({h,t,ui,draft,change,current,layout,changeLayout,layoutDraft,setLayoutDraft,say,codexSaved=false}) {
  const g=unifiedGeometry, v=g.normalize(draft.unified), tr=t?.('sampleLocale')==='tr';
  const text=(en,turkish)=>tr?turkish:en;
  const border=['borderWidth','borderColor','borderOpacity'], shadow=['shadowBlur','shadowDistance','shadowOpacity'];
  const density=['inner','outer'];
  const has=keys=>keys.some(k=>Object.hasOwn(v,k));
  function update(values,remove=[]) {
    const checked=g.normalize(values);
    if (Object.keys(checked).length!==Object.keys(values).length) return;
    const next={...draft.unified,...checked};for(const key of remove) delete next[key];
    change('unified',next);
  }
  const set=(key,value)=>update({[key]:value});
  // A group's reset: its switches back to their defaults, its unified keys removed, Content spacing back to Normal. Disabled when all are at default.
  const defaults=normalizeLayout();
  const groupReset=(en,turkish,{flags=[],keys=[],spacing=false})=>({label:text(en,turkish),
    disabled:flags.every(k=>layoutDraft[k]===defaults[k])&&!has(keys)&&!(spacing&&layout.spacing!=='normal'),
    run:()=>{say('');if(flags.some(k=>layoutDraft[k]!==defaults[k]))setLayoutDraft(l=>({...l,...Object.fromEntries(flags.map(k=>[k,defaults[k]]))}));
      if(spacing&&layout.spacing!=='normal')changeLayout('spacing','normal');if(has(keys))update({},keys);}});
  const group=(id,label,reset,...children)=>ui.group({id:'layout-'+id,label,children,open:id==='chat',reset});
  const switchLabel=key=>({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??t(key);
  // LA-05: Chat scrollbar only works with sidebar styling. It sits right under it and stays visible, dimmed with a one-line reason while that is off; its value is kept.
  const needsSidebar=key=>key==='chatScrollbar'&&!layoutDraft.sidebarEdges;
  const legacy=key=>ui.switch({label:switchLabel(key),checked:layoutDraft[key],disabled:needsSidebar(key)||undefined,
    ...(needsSidebar(key)&&{hint:text('Turn on Sidebar styling to use this.','Kullanmak için Kenar çubuğu biçimini açın.'),describedBy:'rt-hint-chatScrollbar'}),
    onChange:on=>{say('');setLayoutDraft(l=>({...l,[key]:on}));}});
  function range(key,en,turkish) {
    const [min,max,step,initial]=g.ranges[key], value=v[key]??initial, label=text(en,turkish);
    return ui.range({label,value,min,max,step,unit:key.endsWith('Opacity')?'%':'px',onChange:n=>set(key,n)});
  }
  function color(key,en,turkish) {
    const label=text(en,turkish);return ui.color({label,value:v[key]??g.colors[key],onChange:hex=>set(key,hex)});
  }
  const options=rows=>rows.map(([value,en,turkish])=>({value,label:text(en,turkish)}));
  const presets=(name,shown,label,value,rows,onChange)=>h('div',{className:'setting rt-'+name+'-presets'},shown,ui.segment({label,value,options:options(rows),onChange}));
  const spacing=[[6,12,'Compact','Sıkı'],[12,20,'Default','Varsayılan'],[16,26,'Comfortable','Rahat'],[20,32,'Spacious','Ferah']];
  const vis=text('Visibility','Görünürlük'), track=text('Show track','Rayı göster'), advanced=has(g.scrollKeys);
  const chatFlags=['messageBubble','composer','smallImages','replyFooter','menusDialogs'], codeFlags=['wrapCode','tableLines','stripedRows','tableCopy','wideTables'];
  // LA-07: Codex style is a switch where it can be turned back on. It shows for a look that has it (now or as saved); it is not offered to every look.
  const codex=!current&&(draft.codexStyle===true||codexSaved)&&ui.switch({label:text('Codex style','Codex biçimi'),checked:draft.codexStyle===true,onChange:on=>{say('');change('codexStyle',on);}});
  return h('div',{className:'rt-layout'},
    group('chat','Chat',groupReset('Reset chat','Sohbeti sıfırla',{flags:chatFlags}),...chatFlags.map(legacy)),
    group('code-tables',text('Code & tables','Kod ve tablolar'),groupReset('Reset code & tables','Kod ve tabloları sıfırla',{flags:codeFlags}),legacy('wrapCode'),codex,legacy('tableLines'),legacy('stripedRows'),legacy('tableCopy'),legacy('wideTables')),
    group('spacing','Spacing',groupReset('Reset spacing','Aralığı sıfırla',{keys:density,spacing:true}),
      h('div',{className:'setting'},uiText('Content spacing'),ui.segment({label:'Content spacing',value:layout.spacing,
        options:spacings.map(([value,label])=>({value,label})),onChange:n=>changeLayout('spacing',n)})),
      presets('density',text('Density','Yoğunluk'),text('Interface density presets','Arayüz yoğunluğu seçenekleri'),spacing.find(([i,o])=>(v.inner??g.ranges.inner[3])===i&&(v.outer??g.ranges.outer[3])===o)?.[0],
        spacing.map(([i,,en,turkish])=>[i,en,turkish]),inner=>{const pair=spacing.find(([i])=>inner===i);if(pair)update({inner,outer:pair[1]});}),
      // V6.12: the presets first; the two values behind them in a fold.
      ui.group({id:'layout-spacing-fine',label:text('Fine adjustments','İnce ayarlar'),children:[range('inner','Padding','İç boşluk'),range('outer','Outer spacing','Dış boşluk')]})),
    group('shape',text('Shape','Şekil'),groupReset('Reset shape','Şekli sıfırla',{flags:['roundedRoomy'],keys:['radius',...border,...shadow]}),legacy('roundedRoomy'),
      presets('geometry',text('Corners','Köşeler'),text('Corner radius presets','Köşe yarıçapı seçenekleri'),v.radius??'original',
        [['original','Original','Özgün'],[0,'Square','Kare'],[6,'Soft','Yumuşak'],[14,'Rounded','Yuvarlak']],n=>n==='original'?update({},['radius']):set('radius',n)),
      ui.group({id:'layout-shape-fine',label:text('Fine adjustments','İnce ayarlar'),children:[
      range('radius','Corner radius','Köşe yarıçapı'),range('borderWidth','Border width','Kenarlık kalınlığı'),color('borderColor','Border color','Kenarlık rengi'),range('borderOpacity','Border opacity','Kenarlık opaklığı'),
      range('shadowBlur','Shadow blur','Gölge bulanıklığı'),range('shadowDistance','Shadow distance','Gölge mesafesi'),range('shadowOpacity','Shadow opacity','Gölge opaklığı')]})),
    group('scrollbar',text('Scrollbar','Kaydırma çubuğu'),groupReset('Reset scrollbar','Kaydırma çubuğunu sıfırla',{flags:['sidebarEdges','chatScrollbar'],keys:g.scrollKeys}),legacy('sidebarEdges'),legacy('chatScrollbar'),
      ui.switch({label:text('Customize scrollbar','Kaydırma çubuğunu özelleştir'),checked:advanced,onChange:on=>on?set('scrollVisibility','hover'):update({},g.scrollKeys)}),
      advanced && range('scrollWidth','Scrollbar width','Çubuk genişliği'),advanced && color('scrollThumb','Thumb color','Tutamak rengi'),
      advanced && range('scrollRadius','Thumb radius','Tutamak yarıçapı'),advanced && range('scrollOpacity','Thumb opacity','Tutamak opaklığı'),
      advanced && ui.switch({label:track,checked:v.trackVisible===true,onChange:on=>set('trackVisible',on)}),
      advanced && v.trackVisible && color('scrollTrack','Track color','Ray rengi'),
      advanced && ui.select({label:vis,value:v.scrollVisibility??'hover',onChange:mode=>set('scrollVisibility',mode),
        options:options([['always','Always','Her zaman'],['hover','On hover','Üzerine gelince'],['scroll','On scroll','Kaydırırken']])})),
    ui.switch({label:text('Compact Overview','Sıkı Genel Bakış'),checked:draft.unified?.uiOverview===true,
      hint:text('Condense the agent header and lists in the right panel.','Sağ paneldeki ajan başlığını ve listeleri sıkıştırır.'),describedBy:'rt-hint-uiOverview',
      onChange:on=>{const next={...draft.unified};if(on)next.uiOverview=true;else delete next.uiOverview;change('unified',next);}}),
    // V6.12.1: Short answers are not a Layout row at all. Their own stored setting and the agent's behavior are unchanged; while they
    // are on, the More (…) menu offers to turn them off.
  );
}
