// Top-level @part, after addons/unified-geometry.js. No draft writes on mount.
// The Layout category reset the shell shows by the title: {label, disabled, run}. Short answers and reading flags stay.
function layoutCategoryReset({draft,change,layout,changeLayout,layoutDraft,setLayoutDraft}) {
  const g=unifiedGeometry, v=g.normalize(draft.unified);
  const owned=['radius','borderWidth','borderColor','borderOpacity','shadowBlur','shadowDistance','shadowOpacity','inner','outer',...g.scrollKeys];
  return {label:'Reset layout',disabled:JSON.stringify(normalizeLayout(layoutDraft))===JSON.stringify(normalizeLayout())&&layout.spacing==='normal'&&!owned.some(k=>Object.hasOwn(v,k)),
    run:()=>{setLayoutDraft(normalizeLayout());changeLayout('spacing','normal');const next={...draft.unified};for(const key of owned)delete next[key];change('unified',next);}};
}
function unifiedLayoutControls({h,t,ui,draft,change,current,layout,changeLayout,layoutDraft,setLayoutDraft,say,shortAnswers}) {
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
  const reset=(keys,label)=>ui.button({label,className:'rt-geometry-reset',disabled:!has(keys),onClick:()=>update({},keys)});
  const group=(id,label,...children)=>ui.group({id:'layout-'+id,label,children,open:id==='chat'});
  // Chat scrollbar only works with sidebar styling: hidden while that is off, its value kept.
  const legacy=key=>!(key==='chatScrollbar'&&!layoutDraft.sidebarEdges)&&ui.switch({label:({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??t(key),
    checked:layoutDraft[key],...(key==='sidebarEdges'&&{hint:t('sidebarHint'),describedBy:'rt-hint-sidebarEdges'}),
    onChange:on=>{say('');setLayoutDraft(l=>({...l,[key]:on}));}});
  const field=(key,label,control)=>{
    const name=text('Reset: ','Sıfırla: ')+label;
    return h('div',{className:'rt-geometry-field'},control,ui.button({label:name,reset:true,className:'rt-geometry-reset',disabled:!has([key]),onClick:()=>update({},[key])}));
  };
  function range(key,en,turkish) {
    const [min,max,step,initial]=g.ranges[key], value=v[key]??initial, label=text(en,turkish);
    return field(key,label,ui.range({label,value,min,max,step,unit:key.endsWith('Opacity')?'%':'px',onChange:n=>set(key,n)}));
  }
  function color(key,en,turkish) {
    const label=text(en,turkish);return field(key,label,ui.color({label,value:v[key]??g.colors[key],onChange:hex=>set(key,hex)}));
  }
  const options=rows=>rows.map(([value,en,turkish])=>({value,label:text(en,turkish)}));
  const presets=(name,shown,label,value,rows,onChange)=>h('div',{className:'setting rt-'+name+'-presets'},shown,ui.segment({label,value,options:options(rows),onChange}));
  const spacing=[[6,12,'Compact','Sıkı'],[12,20,'Default','Varsayılan'],[16,26,'Comfortable','Rahat'],[20,32,'Spacious','Ferah']];
  const vis=text('Visibility','Görünürlük'), track=text('Show track','Rayı göster'), advanced=has(g.scrollKeys);
  return h('div',{className:'rt-layout'},
    group('chat','Chat',legacy('messageBubble'),legacy('composer'),legacy('smallImages'),legacy('replyFooter')),
    group('code','Code',legacy('wrapCode'),!current&&draft.codexStyle&&ui.button({label:'Disable Codex style',onClick:()=>change('codexStyle',false)})),
    group('tables','Tables',legacy('tableLines'),legacy('stripedRows'),legacy('tableCopy'),legacy('wideTables')),
    group('app','App',legacy('sidebarEdges'),legacy('menusDialogs')),
    group('spacing','Spacing',
      h('div',{className:'setting'},uiText('Content spacing'),ui.segment({label:'Content spacing',value:layout.spacing,
        options:spacings.map(([value,label])=>({value,label})),onChange:n=>changeLayout('spacing',n)})),
      presets('density',text('Density','Yoğunluk'),text('Interface density presets','Arayüz yoğunluğu seçenekleri'),spacing.find(([i,o])=>(v.inner??g.ranges.inner[3])===i&&(v.outer??g.ranges.outer[3])===o)?.[0],
        spacing.map(([i,,en,turkish])=>[i,en,turkish]),inner=>{const pair=spacing.find(([i])=>inner===i);if(pair)update({inner,outer:pair[1]});}),
      range('inner','Padding','İç boşluk'),range('outer','Outer spacing','Dış boşluk'),reset(density,text('Reset spacing','Aralığı sıfırla'))),
    group('corners-borders',text('Corners & borders','Köşeler ve kenarlıklar'),legacy('roundedRoomy'),
      presets('geometry',text('Corners','Köşeler'),text('Corner radius presets','Köşe yarıçapı seçenekleri'),v.radius??'original',
        [['original','Original','Özgün'],[0,'Square','Kare'],[6,'Soft','Yumuşak'],[14,'Rounded','Yuvarlak']],n=>n==='original'?update({},['radius']):set('radius',n)),
      range('radius','Corner radius','Köşe yarıçapı'),range('borderWidth','Border width','Kenarlık kalınlığı'),color('borderColor','Border color','Kenarlık rengi'),range('borderOpacity','Border opacity','Kenarlık opaklığı'),reset(border,text('Reset border','Kenarlığı sıfırla'))),
    group('shadows',text('Shadows','Gölgeler'),range('shadowBlur','Shadow blur','Gölge bulanıklığı'),range('shadowDistance','Shadow distance','Gölge mesafesi'),range('shadowOpacity','Shadow opacity','Gölge opaklığı'),reset(shadow,text('Reset shadow','Gölgeyi sıfırla'))),
    group('scrollbar',text('Scrollbar','Kaydırma çubuğu'),legacy('chatScrollbar'),
      ui.switch({label:text('Customize scrollbar','Kaydırma çubuğunu özelleştir'),checked:advanced,onChange:on=>on?set('scrollVisibility','hover'):update({},g.scrollKeys)}),
      advanced && range('scrollWidth','Scrollbar width','Çubuk genişliği'),advanced && color('scrollThumb','Thumb color','Tutamak rengi'),
      advanced && range('scrollRadius','Thumb radius','Tutamak yarıçapı'),advanced && range('scrollOpacity','Thumb opacity','Tutamak opaklığı'),
      advanced && ui.switch({label:track,checked:v.trackVisible===true,onChange:on=>set('trackVisible',on)}),
      advanced && v.trackVisible && color('scrollTrack','Track color','Ray rengi'),
      advanced && field('scrollVisibility',vis,ui.select({label:vis,value:v.scrollVisibility??'hover',onChange:mode=>set('scrollVisibility',mode),
        options:options([['always','Always','Her zaman'],['hover','On hover','Üzerine gelince'],['scroll','On scroll','Kaydırırken']])}))),
    h('div',{className:'immediate'},shortAnswers),
    h('div',{className:'layout-reset'},h('p',{className:'rt-hint'},text('Hermes updates may affect layout compatibility.','Hermes güncellemeleri düzen uyumluluğunu etkileyebilir.'))));
}
