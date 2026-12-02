// Top-level @part, after addons/unified-geometry.js. No draft writes on mount.
function unifiedLayoutControls({h,t,draft,change}) {
  const g=unifiedGeometry, v=g.normalize(draft.unified), tr=t?.('sampleLocale')==='tr';
  const text=(en,turkish)=>tr?turkish:en;
  const border=['borderWidth','borderColor','borderOpacity'], shadow=['shadowBlur','shadowDistance','shadowOpacity'];
  const geometry=['radius',...border,...shadow], density=['inner','outer'];
  const has=keys=>keys.some(k=>Object.hasOwn(v,k));
  function update(values,remove=[]) {
    const checked=g.normalize(values);
    if (Object.keys(checked).length!==Object.keys(values).length) return;
    const next={...draft.unified,...checked};for(const key of remove) delete next[key];
    change('unified',next);
  }
  const set=(key,value)=>update({[key]:value});
  const button=(label,onClick,pressed,disabled)=>h('button',{key:label,type:'button',onClick,'aria-pressed':pressed,disabled,className:pressed?'active':undefined},label);
  const reset=(keys,en,turkish)=>button(text(en,turkish),()=>update({},keys),undefined,!has(keys));
  const group=(id,title,...children)=>h('details',{className:'rt-v9-fold','data-rt-geometry-group':id},h('summary',{},title),...children);
  const row=(label,input,after)=>h('label',{className:'rt-row'},h('span',{},label),input,after);
  function range(key,en,turkish) {
    const [min,max,step,initial]=g.ranges[key], value=v[key]??initial, label=text(en,turkish);
    const units=key.endsWith('Opacity')?'%':'px', display=`${value} ${units}`;
    return row(label,h('input',{type:'range',min,max,step,value,'aria-label':label,'aria-valuetext':display,
      onChange:e=>set(key,Number(e.target.value))}),h('output',{},display));
  }
  function color(key,en,turkish) {
    const label=text(en,turkish);return row(label,h('input',{type:'color','aria-label':label,value:v[key]??g.colors[key],onChange:e=>set(key,e.target.value)}));
  }
  const check=(label,checked,setChecked)=>row(label,h('input',{type:'checkbox','aria-label':label,checked,onChange:e=>setChecked(e.target.checked)}));
  const vis=text('Visibility','Görünürlük'), advanced=has(g.scrollKeys);
  return h('div',{className:'rt-layout'},
    group('radius',text('Corner Radius','Köşe yarıçapı'),
      h('div',{className:'seg'},button(text('Original','Özgün'),()=>update({},geometry),!has(geometry)),
        [[0,'Square','Kare'],[6,'Soft','Yumuşak'],[14,'Rounded','Yuvarlak']].map(([n,en,turkish])=>button(text(en,turkish),()=>set('radius',n),v.radius===n))),
      range('radius','Corner radius','Köşe yarıçapı')),
    group('border',text('Border Control','Kenarlık ayarları'),range('borderWidth','Border width','Kenarlık kalınlığı'),color('borderColor','Border color','Kenarlık rengi'),range('borderOpacity','Border opacity','Kenarlık opaklığı'),reset(border,'Reset border','Kenarlığı sıfırla')),
    group('shadow',text('Shadow Control','Gölge ayarları'),range('shadowBlur','Shadow blur','Gölge bulanıklığı'),range('shadowDistance','Shadow distance','Gölge mesafesi'),range('shadowOpacity','Shadow opacity','Gölge opaklığı'),reset(shadow,'Reset shadow','Gölgeyi sıfırla')),
    group('density',text('Interface Density','Arayüz yoğunluğu'),
      h('div',{className:'seg'},[[6,12,'Compact','Sıkı'],[12,20,'Default','Varsayılan'],[16,26,'Comfortable','Rahat'],[20,32,'Spacious','Ferah']].map(([inner,outer,en,turkish])=>
        button(text(en,turkish),()=>update({inner,outer}),v.inner===inner && v.outer===outer))),
      range('inner','Padding','İç boşluk'),range('outer','Outer spacing','Dış boşluk'),reset(density,'Reset spacing','Aralığı sıfırla')),
    group('scrollbar',text('Advanced Scrollbar','Gelişmiş kaydırma çubuğu'),
      check(text('Customize scrollbar','Kaydırma çubuğunu özelleştir'),advanced,on=>on?set('scrollVisibility','hover'):update({},g.scrollKeys)),
      advanced && range('scrollWidth','Scrollbar width','Çubuk genişliği'),advanced && color('scrollThumb','Thumb color','Tutamak rengi'),
      advanced && range('scrollRadius','Thumb radius','Tutamak yarıçapı'),advanced && range('scrollOpacity','Thumb opacity','Tutamak opaklığı'),
      advanced && check(text('Show track','Rayı göster'),v.trackVisible===true,on=>set('trackVisible',on)),
      advanced && v.trackVisible && color('scrollTrack','Track color','Ray rengi'),
      advanced && row(vis,h('select',{'aria-label':vis,value:v.scrollVisibility??'hover',onChange:e=>set('scrollVisibility',e.target.value)},
        [['always','Always','Her zaman'],['hover','On hover','Üzerine gelince'],['scroll','On scroll','Kaydırırken']].map(([k,en,turkish])=>h('option',{key:k,value:k},text(en,turkish)))))));
}
