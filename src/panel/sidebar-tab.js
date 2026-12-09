// @part at module scope, after panel/unified-reading.js. The Sidebar category: its values live in the draft's unified record,
// so Save, Discard, Compare, Restore defaults, Saved Looks and look files carry them like every other setting.
const sidebarCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;
const redesignedShell=()=>globalThis.document?.documentElement?.dataset.shell==='portal';
function sidebarControls(api){
  const {h,ui,draft,change,layoutDraft}=api,T=(en,tr)=>sidebarCopy(api,en,tr),raw=draft.unified||{},v=sidebarV6.normalize(raw);
  const put=(key,value)=>change('unified',{...raw,[key]:value});
  // Layout → Sidebar styling rounds every sidebar button itself, which outranks a token. Say so instead of offering a dead slider.
  const legacy=normalizeLayout(layoutDraft).sidebarEdges===true;
  const note=(id,en,tr)=>h('p',{key:id,id,className:'rt-hint'},T(en,tr));
  return h('div',{className:'rt-layout rt-sidebar'},
    ui.switch({label:T('Customize sidebar','Kenar çubuğunu özelleştir'),checked:v.on,onChange:on=>put('sbOn',on),
      hint:T('Off keeps Hermes’ own sidebar.','Kapalıyken Hermes’in kendi kenar çubuğu kalır.'),describedBy:'rt-hint-sbOn'}),
    !redesignedShell()&&note('rt-sb-shell','Applies in the Redesigned interface.','Yeni arayüzde uygulanır.'),
    draft.family==='Current'&&note('rt-sb-original','Hermes Original keeps Hermes’ sidebar. Choose a Readmorph theme to apply these.','Hermes Original, Hermes’in kenar çubuğunu korur. Bunları uygulamak için bir Readmorph teması seçin.'),
    ...(v.on?[
      h('div',{key:'density',className:'setting'},T('Density','Yoğunluk'),ui.segment({label:T('Density','Yoğunluk'),value:v.density,
        options:[{value:'default',label:T('Default','Varsayılan')},{value:'compact',label:T('Compact','Sıkı')}],onChange:value=>put('sbDensity',value)})),
      ui.range({label:T('Corner radius','Köşe yarıçapı'),value:v.radius,min:0,max:sidebarV6.MAX_RADIUS,step:1,unit:'px',onChange:n=>put('sbRadius',n),disabled:legacy}),
      legacy&&note('rt-sb-legacy','Layout → Sidebar styling sets its own corners. Turn it off to adjust the radius here.','Düzen → Kenar çubuğu biçimi kendi köşelerini uygular. Yarıçapı burada ayarlamak için onu kapatın.'),
      ui.switch({label:T('Status colors','Durum renkleri'),checked:v.status,onChange:on=>put('sbStatus',on),
        hint:T('Ready: green dot. Busy: red spinner.','Hazır: yeşil nokta. Meşgul: kırmızı dönen gösterge.'),describedBy:'rt-hint-sbStatus'})
    ]:[]));
}
// The category reset the shell shows by the title. Clears only this category's keys.
function sidebarCategoryReset({draft,change},api){
  const raw=draft.unified||{},T=(en,tr)=>sidebarCopy(api,en,tr);
  return {label:T('Reset sidebar','Kenar çubuğunu sıfırla'),disabled:!sidebarV6.keys.some(k=>Object.hasOwn(raw,k)),
    run:()=>{const next={...raw};for(const key of sidebarV6.keys)delete next[key];change('unified',next);}};
}
// The preview's sidebar: a fixed sample in the panel, painted from the same values the theme writes for Hermes' sidebar.
// Ready and Busy are spelled out for assistive technology, as Hermes puts them in each row's name.
function SidebarSample({api,d,side}){
  const {h}=api,T=(en,tr)=>sidebarCopy(api,en,tr),p=d.family==='Current'?null:d[side];
  const spin=h('svg',{className:'rt-sb-spin',viewBox:'0 0 10 10'},h('circle',{cx:5,cy:5,r:4,fill:'none',stroke:'currentColor',strokeOpacity:.25,strokeWidth:1.6}),
    h('path',{d:'M5 1a4 4 0 0 1 4 4',fill:'none',stroke:'currentColor',strokeLinecap:'round',strokeWidth:1.6}));
  const status={busy:T('Busy','Meşgul'),ready:T('Ready','Hazır')};
  const row=(title,state,current)=>h('li',{key:title,className:'rt-sb-row','data-state':state,'aria-current':current?'page':undefined},
    h('span',{className:'rt-sb-mark','aria-hidden':true},state==='busy'?spin:state==='ready'?h('span',{className:'rt-sb-dot'}):null),
    h('span',{className:'rt-sb-title'},title),state&&h('span',{className:'rt-visually-hidden'},', '+status[state]));
  const folder=h('svg',{className:'rt-sb-icon',viewBox:'0 0 24 24','aria-hidden':true},h('path',{d:'M4 5h5l2 2h9v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinejoin:'round'}));
  return h('nav',{className:'rt-sb','aria-label':T('Sidebar preview','Kenar çubuğu önizlemesi'),style:sidebarV6.previewVars(d.unified,p)},
    h('div',{className:'rt-sb-cap'},T('Projects','Projeler')),
    h('div',{className:'rt-sb-project'},h('div',{className:'rt-sb-prow'},folder,h('span',{className:'rt-sb-title'},'Readmorph'),h('span',{className:'rt-sb-count'},'3')),
      h('ul',{className:'rt-sb-kids'},row(T('Sidebar polish','Kenar çubuğu cilası'),null,true),row(T('Release notes','Sürüm notları'),'busy'),row(T('Market cover','Market kapağı'),'ready'))),
    h('div',{className:'rt-sb-cap'},T('Chats','Sohbetler')),
    h('ul',{className:'rt-sb-list'},row(T('Weekly plan','Haftalık plan'),null),row(T('Reading list','Okuma listesi'),null)));
}
