// @part at module scope, after panel/unified-transfer.js. The Sidebar category: its values live in the draft's unified record,
// so Save, Discard, Compare, Restore defaults, Saved Looks and look files carry them like every other setting.
// In the Redesigned shell this category owns the sidebar; Layout → Sidebar styling keeps only its chat edge and scrollbar there.
const sidebarCopy=(api,en,tr)=>api.t?.('sampleLocale')==='tr'?tr:en;
const redesignedShell=()=>globalThis.document?.documentElement?.dataset.shell==='portal';
function sidebarControls(api){
  const {h,ui,draft,change}=api,T=(en,tr)=>sidebarCopy(api,en,tr),raw=draft.unified||{},v=sidebarV6.normalize(raw),u=unifiedShell.normalize(raw);
  const put=(key,value)=>change('unified',{...raw,[key]:value});
  // The 1.3.1 options are stored only while on, so a look with them off stays readable by 1.3.0.
  const flag=(key,on)=>{const next={...raw};if(on)next[key]=true;else delete next[key];change('unified',next);};
  const x=sidebarV6.extras.normalize(api.extras);
  const note=(id,en,tr)=>h('p',{key:id,id,className:'rt-hint'},T(en,tr));
  const head=(id,en,tr)=>h('div',{key:id,className:'sectionhead'},h('h3',{},T(en,tr)));
  // One switch row. Most hints are not drawn under the label: the hint is the row's tooltip, and the same text stays in the row for
  // assistive technology (aria-describedby), hidden from view by the tab's CSS.
  // told: the row's name does not say what it does, so its one-sentence hint is drawn under the label instead of being a tooltip.
  const sw=(key,en,tr,checked,onChange,hintEn,hintTr,told)=>{const hint=hintEn?T(hintEn,hintTr):null,row=ui.switch({label:T(en,tr),checked,onChange,...(hint?{hint,describedBy:'rt-hint-'+key}:{})});
    return told?h('div',{key,className:'rt-sb-told'},row):withTip(hint,row,key);};
  return h('div',{className:'rt-layout rt-sidebar'},
    // V6.4: "Style" is the category row's title (native-shell.js categoryTitles).
    !redesignedShell()&&note('rt-sb-shell','Applies in the Redesigned interface.','Yeni arayüzde uygulanır.'),
    draft.family==='Current'&&note('rt-sb-original','Choose a Readmorph theme to apply these.','Bunları uygulamak için bir Readmorph teması seçin.'),
    sw('sbOn','Customize sidebar','Kenar çubuğunu özelleştir',v.on,on=>put('sbOn',on),'Off keeps Hermes’ own sidebar.','Kapalıyken Hermes’in kendi kenar çubuğu kalır.'),
    ...(v.on?[
      h('div',{key:'density',className:'setting'},T('Row height','Satır yüksekliği'),ui.segment({label:T('Row height','Satır yüksekliği'),value:v.density,
        options:[{value:'default',label:T('Default','Varsayılan')},{value:'compact',label:T('Compact','Sıkı')}],onChange:value=>put('sbDensity',value)})),
      ui.range({label:T('Corner radius','Köşe yarıçapı'),value:v.radius,min:0,max:sidebarV6.MAX_RADIUS,step:1,unit:'px',onChange:n=>put('sbRadius',n)}),
      head('list','Chat list','Sohbet listesi'),
      sw('sbStatus','Status colors','Durum renkleri',v.status,on=>put('sbStatus',on),'Green dot on unread chats, red spinner while busy.','Okunmamış sohbette yeşil nokta, meşgulken kırmızı gösterge.',true),
      sw('sbSections','Section labels','Bölüm etiketleri',v.sections,on=>flag('sbSections',on),'Projects and Chats headings, and a guide line for a project’s chats.','Projeler ve Sohbetler başlıkları, proje sohbetleri için kılavuz çizgi.'),
      // V6.4: said the affirmative way, the switch shows the opposite of the stored hide flag (stored values unchanged).
      sw('sbHideCounts','Project counts','Proje sayıları',!v.hideCounts,on=>flag('sbHideCounts',!on),'Off hides them; screen readers still read them.','Kapalıyken gizlenir; ekran okuyucular yine okur.'),
      sw('sbHideWorking','“Working” text','“Çalışıyor” yazısı',!v.hideWorking,on=>flag('sbHideWorking',!on),'Off hides the text; the spinner stays.','Kapalıyken yazı gizlenir; dönen gösterge kalır.'),
      // Two space savers kept apart from themes (their own stored preference): they apply when switched, without Save.
      // V6.4: a folded group; both apply immediately (their own stored preference), so the group says so.
      ui.group({id:'sidebar-rows',label:T('Compact rows','Sıkı satırlar'),children:[
      note('rt-sb-rows','Applies immediately, kept across themes; needs a saved theme with Customize sidebar.','Hemen uygulanır, temalar arasında korunur; Kenar çubuğunu özelleştir açık bir kayıtlı tema gerekir.'),
      sw('sbHideFilterBar','Filter summary','Filtre özeti',!x.hideFilterBar,on=>api.changeExtras('hideFilterBar',!on),'The line that sums up active filters and ordering (“Ordering: … · Reset to defaults”). Off hides it; filters, ordering and reset stay in the Filters menu.','Etkin filtreleri ve sıralamayı özetleyen satır (“Ordering: … · Reset to defaults”). Kapalıyken gizlenir; filtreler, sıralama ve sıfırlama Filtreler menüsünde kalır.'),
      sw('sbCompactDevice','Compact device row','Sıkı cihaz satırı',x.compactDevice,on=>api.changeExtras('compactDevice',on),'“This device” at 28px. The connection status stays.','“This device” satırı 28 piksel. Bağlantı durumu kalır.')]})
    ]:[]),
    // Layout options, each on its own: not tied to Customize sidebar, to each other or to a color theme. Off unless turned on.
    head('layout','App layout','Uygulama yerleşimi'),
    sw('uiUnified','Unified sidebar','Tek kenar çubuğu',u.unified,on=>flag('uiUnified',on),'In windows 1024px and wider, Hermes’ destinations are rows in the chat list; narrower windows keep Hermes’ rail.','1024 piksel ve üstü pencerede Hermes’in hedefleri sohbet listesinde satır olur; dar pencerede Hermes’in şeridi kalır.',true),
    sw('uiOverview','Compact Overview','Sıkı Genel Bakış',u.overview,on=>flag('uiOverview',on),'The right panel’s agent header on one row.','Sağ paneldeki ajan başlığı tek satırda.',true),
    sw('sbNavIcons','Line icons','Çizgi ikonlar',v.navIcons,on=>flag('sbNavIcons',on),'Replaces Hermes’ pixel icons in the navigation rail.','Gezinme şeridindeki piksel ikonların yerini alır.',true));
}
// The category reset the shell shows by the title. Clears only this category's keys.
function sidebarCategoryReset({draft,change},api){
  const raw=draft.unified||{},T=(en,tr)=>sidebarCopy(api,en,tr);
  return {label:T('Reset sidebar','Kenar çubuğunu sıfırla'),disabled:![...sidebarV6.keys,...unifiedShell.keys].some(k=>Object.hasOwn(raw,k)),
    run:()=>{const next={...raw};for(const key of [...sidebarV6.keys,...unifiedShell.keys])delete next[key];change('unified',next);}};
}
// The preview's sidebar: a fixed sample in the panel, painted from the same values the theme writes for Hermes' sidebar.
// Each state is spelled out for assistive technology, as Hermes puts it in each row's name.
// Profile's own row (kullanim-takvimi registers it in Hermes' sidebar slot, [data-rm-nav-row]) is in the page: the sample lists it too.
const profileRowPresent=()=>!!globalThis.document?.querySelector?.('[data-rm-nav-row="profile"]');
function SidebarSample({api,d,side,view='sidebar'}){
  const {h}=api,T=(en,tr)=>sidebarCopy(api,en,tr),p=d.family==='Current'?null:d[side];
  // The 1.3.1 options as the theme applies them: only with the category on and a Readmorph palette.
  const o=sidebarV6.normalize(d.unified),live=o.on&&!!p,hideCounts=live&&o.hideCounts,hideWorking=live&&o.hideWorking,sections=live&&o.sections,x=sidebarV6.extras.normalize(api.extras),hideFilterBar=live&&x.hideFilterBar;
  const shellOptions=unifiedShell.normalize(d.unified),uni=shellOptions.unified;
  const label=text=>sections&&h('div',{className:'rt-sb-label','aria-hidden':true},text);
  const count=n=>h('span',{className:hideCounts?'rt-sb-count rt-visually-hidden':'rt-sb-count'},n);
  const svg=(cls,...paths)=>h('svg',{className:cls,viewBox:'0 0 24 24','aria-hidden':true},...paths.map((d,i)=>h('path',{key:i,d,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'})));
  const spin=h('svg',{className:'rt-sb-spin',viewBox:'0 0 10 10'},h('circle',{cx:5,cy:5,r:4,fill:'none',stroke:'currentColor',strokeOpacity:.25,strokeWidth:1.6}),
    h('path',{d:'M5 1a4 4 0 0 1 4 4',fill:'none',stroke:'currentColor',strokeLinecap:'round',strokeWidth:1.6}));
  const status={busy:T('Working','Çalışıyor'),ready:T('Ready','Hazır'),unread:T('Unread','Okunmamış')};
  const row=(title,state,current,meta)=>h('li',{key:title,className:'rt-sb-row','data-state':state,'aria-current':current?'page':undefined},
    // As in Hermes: a settled chat has no mark, a busy one the spinner, an unread finished one the dot (green with Status colors).
    h('span',{className:'rt-sb-mark','aria-hidden':true},state==='busy'?spin:state==='unread'?h('span',{className:'rt-sb-unread'}):null),
    h('span',{className:'rt-sb-title'},title),meta&&h('span',{className:'rt-sb-meta','aria-hidden':true},meta),state&&h('span',{className:'rt-visually-hidden'},', '+status[state]));
  const folder=svg('rt-sb-icon','M4 5h5l2 2h9v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z');
  const tool=(label,...paths)=>h('span',{className:'rt-sb-tool',title:label,'aria-hidden':true},svg('rt-sb-icon',...paths));
  // Clarity sets its own status colors on the live sidebar (theme-css.js clarity.css); the sample shows those, not the general pick.
  const own=d.family==='Clarity'&&live&&o.status?clarity.chrome[side]:null;
  const sample=h('nav',{key:'sb',className:'rt-sb','aria-label':T('Sidebar preview','Kenar çubuğu önizlemesi'),style:{...sidebarV6.previewVars(d.unified,p),...(live&&x.compactDevice?{'--rm-p-machine-head':sidebarV6.DEVICE+'rem'}:{}),...(own?{'--rm-p-ready':own.ready,'--rm-p-busy':own.busy}:{})}},
    h('div',{className:'rt-sb-head'},h('span',{className:'rt-sb-heading'},T('Chats','Sohbetler')),h('span',{className:'rt-sb-tools'},
      tool(T('Filter','Filtre'),'M4 6h16','M7 12h10','M10 18h4'),tool(T('Search','Ara'),'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z','m20 20-4-4'))),
    h('div',{className:'rt-sb-new'},svg('rt-sb-icon','M12 5v14','M5 12h14'),h('span',{className:'rt-sb-title'},T('New chat','Yeni sohbet')),h('span',{className:'rt-sb-chip','aria-hidden':true}),h('kbd',{className:'rt-sb-key'},'⌘'),h('kbd',{className:'rt-sb-key'},'N')),
    // V6.5: Readmorph's rows right under New chat, as in the sidebar.
    uni&&h('div',{className:'rt-sb-nav rt-sb-nav-top','aria-hidden':true},unifiedShell.items.map(it=>h('span',{key:it.id,className:'rt-sb-navrow'},svg('rt-sb-icon',...it.paths),h('span',{},T(it.en,it.tr))))),
    // The filter summary, the Agents heading and the device row, as Hermes draws them above the agent card (static sample text).
    // The summary is shown as when the list is reordered; Hide filter summary takes it out of the sample as it does in Hermes.
    !hideFilterBar&&h('div',{className:'rt-sb-order'},h('span',{},T('Ordering: Created','Sıralama: Oluşturma')),h('span',{className:'rt-sb-order-reset'},T('Reset to defaults','Varsayılana dön'))),
    h('div',{className:'rt-sb-section'},T('Agents','Ajanlar'),h('span',{className:'rt-sb-count','aria-hidden':true},'1'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-device'},h('span',{className:'rt-sb-dot rt-sb-online','aria-hidden':true}),h('span',{className:'rt-sb-title'},T('This device','Bu cihaz')),h('span',{className:'rt-sb-connected'},T('Connected','Bağlı')),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-agent'},h('span',{className:'rt-sb-avatar','aria-hidden':true}),h('span',{className:'rt-sb-agent-text'},h('span',{className:'rt-sb-title'},'Hermes'),h('small',{},T('1 project · 4 chats','1 proje · 4 sohbet'))),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    uni&&profileRowPresent()&&h('div',{className:'rt-sb-nav','aria-hidden':true},h('span',{key:'profile',className:'rt-sb-navrow'},svg('rt-sb-icon','M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0','M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2'),h('span',{},'Profile'))),
    label(T('Projects','Projeler')),
    h('div',{className:'rt-sb-project'},h('div',{className:'rt-sb-prow'},folder,h('span',{className:'rt-sb-title'},'Readmorph'),count('3'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
      h('ul',{className:'rt-sb-kids'},row(T('Sidebar polish','Kenar çubuğu cilası'),'ready',true),row(T('Release notes','Sürüm notları'),'busy',false,hideWorking?null:T('Working','Çalışıyor')),row(T('Market cover','Market kapağı'),'unread',false,'6h'))),
    // A chat outside any project, as Hermes lists them under the projects.
    label(T('Chats','Sohbetler')),
    h('ul',{className:'rt-sb-loose'},row(T('Draft review','Taslak inceleme'),'ready',false,'3d')),
    // Hermes' rail foot, as Unified sidebar keeps it under the list.
    uni&&h('div',{className:'rt-sb-foot','aria-hidden':true},h('span',{className:'rt-sb-navrow'},svg('rt-sb-icon',...sidebarV6.navIconSet['codicon-bell']),h('span',{},T('Notifications','Bildirimler'))),h('span',{className:'rt-sb-navrow'},svg('rt-sb-icon',...sidebarV6.navIconSet['codicon-settings-gear']),h('span',{},T('Settings','Ayarlar')))));
  // Compact Overview is in the right panel, not the sidebar: its agent header is shown as one 32px row beside the sample while the switch is on
  // (above it when the preview is too narrow for both).
  if(view!=='overview')return sample;
  // The right panel's agent header: one 32px row with Compact Overview, else Hermes' own two lines (name, then status).
  return h('div',{key:'ov',className:'rt-ov'+(shellOptions.overview?'':' rt-ov-native'),'aria-hidden':true},h('span',{className:'rt-ov-caption'},T('Overview panel','Genel Bakış paneli')),
    h('div',{className:'rt-ov-agent'},h('span',{className:'rt-ov-avatar'}),h('span',{className:'rt-ov-name'},'Hermes'),h('span',{className:'rt-ov-status'},h('span',{className:'rt-sb-dot rt-sb-online'}),T('Ready','Hazır'))));
}
