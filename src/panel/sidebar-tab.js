// @part at module scope, after panel/unified-reading.js. The Sidebar category: its values live in the draft's unified record,
// so Save, Discard, Compare, Restore defaults, Saved Looks and look files carry them like every other setting.
// In the Redesigned shell this category owns the sidebar; Layout → Sidebar styling keeps only its chat edge and scrollbar there.
const sidebarCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;
const redesignedShell=()=>globalThis.document?.documentElement?.dataset.shell==='portal';
function sidebarControls(api){
  const {h,ui,draft,change}=api,T=(en,tr)=>sidebarCopy(api,en,tr),raw=draft.unified||{},v=sidebarV6.normalize(raw);
  const put=(key,value)=>change('unified',{...raw,[key]:value});
  const note=(id,en,tr)=>h('p',{key:id,id,className:'rt-hint'},T(en,tr));
  return h('div',{className:'rt-layout rt-sidebar'},
    ui.switch({label:T('Customize sidebar','Kenar çubuğunu özelleştir'),checked:v.on,onChange:on=>put('sbOn',on),
      hint:T('Off keeps Hermes’ own sidebar.','Kapalıyken Hermes’in kendi kenar çubuğu kalır.'),describedBy:'rt-hint-sbOn'}),
    !redesignedShell()&&note('rt-sb-shell','Applies in the Redesigned interface.','Yeni arayüzde uygulanır.'),
    draft.family==='Current'&&note('rt-sb-original','Hermes Original keeps Hermes’ sidebar. Choose a Readmorph theme to apply these.','Hermes Original, Hermes’in kenar çubuğunu korur. Bunları uygulamak için bir Readmorph teması seçin.'),
    ...(v.on?[
      h('div',{key:'density',className:'setting'},T('Density','Yoğunluk'),ui.segment({label:T('Density','Yoğunluk'),value:v.density,
        options:[{value:'default',label:T('Default','Varsayılan')},{value:'compact',label:T('Compact','Sıkı')}],onChange:value=>put('sbDensity',value)})),
      ui.range({label:T('Corner radius','Köşe yarıçapı'),value:v.radius,min:0,max:sidebarV6.MAX_RADIUS,step:1,unit:'px',onChange:n=>put('sbRadius',n)}),
      ui.switch({label:T('Status colors','Durum renkleri'),checked:v.status,onChange:on=>put('sbStatus',on),
        hint:T('Ready: green dot. Busy: red spinner. Unread, waiting and error marks stay Hermes’.','Hazır: yeşil nokta. Meşgul: kırmızı dönen gösterge. Okunmamış, bekleyen ve hata işaretleri Hermes’in kalır.'),describedBy:'rt-hint-sbStatus'})
    ]:[]));
}
// The category reset the shell shows by the title. Clears only this category's keys.
function sidebarCategoryReset({draft,change},api){
  const raw=draft.unified||{},T=(en,tr)=>sidebarCopy(api,en,tr);
  return {label:T('Reset sidebar','Kenar çubuğunu sıfırla'),disabled:!sidebarV6.keys.some(k=>Object.hasOwn(raw,k)),
    run:()=>{const next={...raw};for(const key of sidebarV6.keys)delete next[key];change('unified',next);}};
}
// The preview's sidebar: a fixed sample in the panel, painted from the same values the theme writes for Hermes' sidebar.
// Each state is spelled out for assistive technology, as Hermes puts it in each row's name.
function SidebarSample({api,d,side}){
  const {h}=api,T=(en,tr)=>sidebarCopy(api,en,tr),p=d.family==='Current'?null:d[side];
  const svg=(cls,...paths)=>h('svg',{className:cls,viewBox:'0 0 24 24','aria-hidden':true},...paths.map((d,i)=>h('path',{key:i,d,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'})));
  const spin=h('svg',{className:'rt-sb-spin',viewBox:'0 0 10 10'},h('circle',{cx:5,cy:5,r:4,fill:'none',stroke:'currentColor',strokeOpacity:.25,strokeWidth:1.6}),
    h('path',{d:'M5 1a4 4 0 0 1 4 4',fill:'none',stroke:'currentColor',strokeLinecap:'round',strokeWidth:1.6}));
  const status={busy:T('Working','Çalışıyor'),ready:T('Ready','Hazır'),unread:T('Unread','Okunmamış')};
  const row=(title,state,current,meta)=>h('li',{key:title,className:'rt-sb-row','data-state':state,'aria-current':current?'page':undefined},
    h('span',{className:'rt-sb-mark','aria-hidden':true},state==='busy'?spin:state==='ready'?h('span',{className:'rt-sb-dot'}):state==='unread'?h('span',{className:'rt-sb-unread'}):null),
    h('span',{className:'rt-sb-title'},title),meta&&h('span',{className:'rt-sb-meta','aria-hidden':true},meta),state&&h('span',{className:'rt-visually-hidden'},', '+status[state]));
  const folder=svg('rt-sb-icon','M4 5h5l2 2h9v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z');
  const tool=(label,...paths)=>h('span',{className:'rt-sb-tool',title:label,'aria-hidden':true},svg('rt-sb-icon',...paths));
  return h('nav',{className:'rt-sb','aria-label':T('Sidebar preview','Kenar çubuğu önizlemesi'),style:sidebarV6.previewVars(d.unified,p)},
    h('div',{className:'rt-sb-head'},h('span',{className:'rt-sb-heading'},T('Chats','Sohbetler')),h('span',{className:'rt-sb-tools'},
      tool(T('Filter','Filtre'),'M4 6h16','M7 12h10','M10 18h4'),tool(T('Search','Ara'),'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z','m20 20-4-4'))),
    h('div',{className:'rt-sb-new'},svg('rt-sb-icon','M12 5v14','M5 12h14'),h('span',{className:'rt-sb-title'},T('New chat','Yeni sohbet')),h('kbd',{className:'rt-sb-key'},'⌘N')),
    // The ordering bar, the Agents heading and the device row, as Hermes draws them above the agent card (static sample text).
    h('div',{className:'rt-sb-order'},h('span',{},T('Ordering: Created','Sıralama: Oluşturma')),h('span',{className:'rt-sb-order-reset'},T('Reset to defaults','Varsayılana dön'))),
    h('div',{className:'rt-sb-section'},T('Agents','Ajanlar'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-device'},h('span',{className:'rt-sb-dot rt-sb-online','aria-hidden':true}),h('span',{className:'rt-sb-title'},T('This device','Bu cihaz')),h('span',{className:'rt-sb-connected'},T('Connected','Bağlı'))),
    h('div',{className:'rt-sb-agent'},h('span',{className:'rt-sb-avatar','aria-hidden':true}),h('span',{className:'rt-sb-agent-text'},h('span',{className:'rt-sb-title'},'Hermes'),h('small',{},T('3 projects · 5 chats','3 proje · 5 sohbet')))),
    h('div',{className:'rt-sb-project'},h('div',{className:'rt-sb-prow'},folder,h('span',{className:'rt-sb-title'},'Readmorph'),h('span',{className:'rt-sb-count'},'3')),
      h('ul',{className:'rt-sb-kids'},row(T('Sidebar polish','Kenar çubuğu cilası'),'ready',true),row(T('Release notes','Sürüm notları'),'busy',false,T('Working','Çalışıyor')),row(T('Market cover','Market kapağı'),'unread',false,'6h'))),
    h('div',{className:'rt-sb-project'},h('div',{className:'rt-sb-prow'},folder,h('span',{className:'rt-sb-title'},T('Weekly plan','Haftalık plan')),h('span',{className:'rt-sb-count'},'1')),
      h('ul',{className:'rt-sb-kids'},row(T('Reading list','Okuma listesi'),'ready',false,'2d'))));
}
