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
  const sw=(key,en,tr,checked,onChange,hintEn,hintTr)=>{
    const hint=T(hintEn,hintTr),row=ui.switch({label:T(en,tr),checked,onChange,hint,describedBy:'rt-hint-'+key});
    return withTip(hint,h('div',{key,...tipProps(hint)},row),key);
  };
  return h('div',{className:'rt-layout rt-sidebar'},
    !redesignedShell()&&note('rt-sb-shell','Applies in the Redesigned interface.','Yeni arayüzde uygulanır.'),
    sw('uiUnified','Unified sidebar','Tek kenar çubuğu',u.unified,on=>flag('uiUnified',on),'Merge navigation into Chats at 1024px and wider.','1024 px ve üzeri pencerelerde menü ve sohbetler birleşir.'),
    sw('sbNavIcons','Line icons','Çizgi ikonlar',v.navIcons,on=>flag('sbNavIcons',on),'Use line icons in navigation, menus and chat controls.','Menülerde, gezinmede ve sohbet düğmelerinde çizgi simgeler kullanır.'),
    draft.family==='Current'&&note('rt-sb-original','Choose a Readmorph theme to apply these.','Bunları uygulamak için bir Readmorph teması seçin.'),
    sw('sbOn','Customize sidebar','Kenar çubuğunu özelleştir',v.on,on=>put('sbOn',on),'Adjust sidebar text, rows and corners.','Yazı boyutunu, satırları ve köşeleri ayarlayın.'),
    ...(v.on?[
      h('div',{key:'density',className:'setting'},T('Row height','Satır yüksekliği'),ui.segment({label:T('Row height','Satır yüksekliği'),value:v.density,
        options:[{value:'default',label:T('Default','Varsayılan')},{value:'compact',label:T('Compact','Sıkı')}],onChange:value=>put('sbDensity',value)})),
      ui.range({label:T('Font size','Yazı boyutu'),value:v.fontSize,min:11,max:16,step:1,unit:'px',onChange:n=>put('sbFontSize',n)}),
      ui.range({label:T('Corner radius','Köşe yarıçapı'),value:v.radius,min:0,max:sidebarV6.MAX_RADIUS,step:1,unit:'px',onChange:n=>put('sbRadius',n)}),
      ui.group({id:'sidebar-list',label:T('Chat list','Sohbet listesi'),children:[
      sw('sbStatus','Status colors','Durum renkleri',v.status,on=>put('sbStatus',on),'Green dot on unread chats, accent spinner while busy.','Okunmamış sohbette yeşil nokta, çalışırken vurgu renkli gösterge.'),
      sw('sbSections','Section labels','Bölüm etiketleri',v.sections,on=>flag('sbSections',on),'Show Projects and Chats headings.','Projeler ve Sohbetler başlıklarını gösterir.'),
      // V6.4: said the affirmative way, the switch shows the opposite of the stored hide flag (stored values unchanged).
      sw('sbHideCounts','Project counts','Proje sayıları',!v.hideCounts,on=>flag('sbHideCounts',!on),'Show the number of chats in each project.','Her projedeki sohbet sayısını gösterir.'),
      sw('sbHideWorking','“Working” text','“Çalışıyor” yazısı',!v.hideWorking,on=>flag('sbHideWorking',!on),'The spinner stays visible when the label is off.','Yazı gizlense de çalışma göstergesi görünür.')]}),
      ui.group({id:'sidebar-advanced',label:T('Advanced','Gelişmiş'),children:[
      note('rt-sb-rows','After you save the sidebar, these two settings apply instantly across themes.','Kenar çubuğunu kaydettikten sonra bu iki ayar tüm temalarda anında uygulanır.'),
      sw('sbHideFilterBar','Filter summary','Filtre özeti',!x.hideFilterBar,on=>api.changeExtras('hideFilterBar',!on),'Show active filters and sort order above chats.','Etkin filtreleri ve sıralamayı listenin üstünde gösterir.'),
      sw('sbCompactDevice','Compact device row','Sıkı cihaz satırı',x.compactDevice,on=>api.changeExtras('compactDevice',on),'Use a 28px row and keep the connection status.','Bağlantı durumunu 28 px yüksekliğinde gösterir.')]})
    ]:[]))
}
// The draft reset in More actions. Clears only this category's keys.
function sidebarCategoryReset({draft,change},api){
  const raw=draft.unified||{},T=(en,tr)=>sidebarCopy(api,en,tr);
  return {label:T('Reset sidebar','Kenar çubuğunu sıfırla'),disabled:![...sidebarV6.keys,'uiUnified'].some(k=>Object.hasOwn(raw,k)),
    run:()=>{const next={...raw};for(const key of [...sidebarV6.keys,'uiUnified'])delete next[key];change('unified',next);}};
}
// The preview's sidebar: a fixed sample in the panel, painted from the same values the theme writes for Hermes' sidebar.
// Each state is spelled out for assistive technology, as Hermes puts it in each row's name.
// Profile's own row (kullanim-takvimi registers it in Hermes' sidebar slot, [data-rm-nav-row]) is in the page: the sample lists it too.
const profileRowPresent=()=>!!globalThis.document?.querySelector?.('[data-rm-nav-row="profile"]');
function SidebarSample({api,d,side}){
  const {h}=api,T=(en,tr)=>sidebarCopy(api,en,tr),p=d.family==='Current'?null:d[side];
  // The 1.3.1 options as the theme applies them: only with the category on and a Readmorph palette.
  const o=sidebarV6.normalize(d.unified),live=o.on&&!!p,hideCounts=live&&o.hideCounts,hideWorking=live&&o.hideWorking,sections=live&&o.sections,x=sidebarV6.extras.normalize(api.extras),hideFilterBar=live&&x.hideFilterBar;
  const uni=api.sidebarSingle??unifiedShell.normalize(d.unified).unified;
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
  // Pixel-style samples for the rail and tools when Readmorph's outline set is off.
  const pixel={
    chats:'M3 4H21V16H9L4 20V16H3Z',agents:'M4 8H20V18H4ZM12 8V4M8 12V14M16 12V14M1 11V15M23 11V15',
    connections:'M2 13H9V20H2ZM15 4H22V11H15ZM9 16H18V11',market:'M7 3V8M17 3V8M4 8H20V13H17V16H7V13H4ZM12 16V22',
    library:'M3 4H8V20H3ZM11 4H15V20H11ZM18 4L22 20',routines:'M6 3H18V6H21V18H18V21H6V18H3V6H6ZM12 7V12H16',
    inbox:'M3 4H21V20H3ZM3 13H9V16H15V13H21',notifications:'M6 17V7H9V4H15V7H18V17M3 17H21M10 20H14',
    settings:'M4 4V20M12 4V20M20 4V20M1 9H7M9 15H15M17 7H23',filter:'M3 4H21V7L14 14V19L10 21V14L3 7Z',read:'M2 12L7 17L16 7M9 12L14 17L23 7'
  };
  const glyph=(id,paths)=>!o.navIcons&&pixel[id]?[pixel[id]]:paths;
  const folder=svg('rt-sb-icon','M4 5h5l2 2h9v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z');
  const tool=(label,...paths)=>h('span',{className:'rt-sb-tool',title:label,'aria-hidden':true},svg('rt-sb-icon',...paths));
  // Clarity sets its own status colors on the live sidebar (theme-css.js clarity.css); the sample shows those, not the general pick.
  const own=d.family==='Clarity'&&live&&o.status?clarity.chrome[side]:null;
  const styled=live||uni;
  const sample=h('nav',{key:'sb',className:'rt-sb','data-unified':uni||undefined,'data-styled':styled||undefined,'aria-label':T('Sidebar preview','Kenar çubuğu önizlemesi'),style:{...sidebarV6.previewVars(d.unified,p),...(uni&&!live?{'--rm-p-text':'13px','--rm-p-small':'12px','--rm-p-wordmark-size':'15px'}:{}),...(live&&x.compactDevice?{'--rm-p-machine-head':sidebarV6.DEVICE+'rem'}:{}),...(own?{'--rm-p-ready':own.ready}:{})}},
    h('div',{className:'rt-sb-head'},h('span',{className:'rt-sb-heading'},T('Chats','Sohbetler')),h('span',{className:'rt-sb-tools'},
      !uni&&tool(T('Mark all read','Tümünü okundu işaretle'),...glyph('read',['M2 12l5 5m0-5 5 5L22 7M7 17 17 7'])),tool(T('Filter','Filtre'),...glyph('filter',['M4 6h16','M7 12h10','M10 18h4'])),tool(T('Search','Ara'),'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z','m20 20-4-4'))),
    h('div',{className:'rt-sb-new'},svg('rt-sb-icon','M4 4h16v13H9l-5 4z'),h('span',{className:'rt-sb-title'},T('New chat','Yeni sohbet')),h('span',{className:'rt-sb-chip','aria-hidden':true},styled?'H':null),h('kbd',{className:'rt-sb-key'},'⌘'),h('kbd',{className:'rt-sb-key'},'N')),
    // V6.5: Readmorph's rows right under New chat, as in the sidebar.
    uni&&h('div',{className:'rt-sb-nav rt-sb-nav-top','aria-hidden':true},unifiedShell.items.map(it=>h('span',{key:it.id,className:'rt-sb-navrow'},svg('rt-sb-icon',...it.paths),h('span',{},T(it.en,it.tr))))),
    // The filter summary, the Agents heading and the device row, as Hermes draws them above the agent card (static sample text).
    // The summary is shown as when the list is reordered; Hide filter summary takes it out of the sample as it does in Hermes.
    !hideFilterBar&&h('div',{className:'rt-sb-order'},h('span',{},T('Ordering: Created','Sıralama: Oluşturma')),h('span',{className:'rt-sb-order-reset'},T('Reset to defaults','Varsayılana dön'))),
    h('div',{className:'rt-sb-section'},T('Agents','Ajanlar'),h('span',{className:'rt-sb-count','aria-hidden':true},'1'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-device'},h('span',{className:'rt-sb-dot rt-sb-online','aria-hidden':true}),h('span',{className:'rt-sb-title'},T('This device','Bu cihaz')),!uni&&h('span',{className:'rt-sb-connected'},T('Connected','Bağlı')),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    h('div',{className:'rt-sb-agent'},h('span',{className:'rt-sb-avatar','aria-hidden':true},styled?'H':null),h('span',{className:'rt-sb-agent-text'},h('span',{className:'rt-sb-title'},'Hermes'),h('small',{},T('1 project · 4 chats','1 proje · 4 sohbet'))),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6')),
    uni&&profileRowPresent()&&h('div',{className:'rt-sb-nav','aria-hidden':true},h('span',{key:'profile',className:'rt-sb-navrow'},svg('rt-sb-icon','M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0','M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2'),h('span',{},'Profile'))),
    label(T('Projects','Projeler')),
    h('div',{className:'rt-sb-project'},h('div',{className:'rt-sb-prow'},folder,h('span',{className:'rt-sb-title'},'Readmorph'),count('3'),svg('rt-sb-icon rt-sb-caret','m6 9 6 6 6-6'),
      // Static examples of the two trailing project actions, never real commands.
      h('span',{className:'rt-sb-project-actions','aria-hidden':true},
        svg('rt-sb-icon','M5 12h14M12 5v14'),svg('rt-sb-icon','M12 5v1M12 11.5v1M12 18v1'))),
      h('ul',{className:'rt-sb-kids'},row(T('Sidebar polish','Kenar çubuğu cilası'),'ready',true),row(T('Release notes','Sürüm notları'),'busy',false,hideWorking?null:T('Working','Çalışıyor')),row(T('Market cover','Market kapağı'),'unread',false,'6h'))),
    // A chat outside any project, as Hermes lists them under the projects.
    label(T('Chats','Sohbetler')),
    h('ul',{className:'rt-sb-loose'},row(T('Draft review','Taslak inceleme'),'ready',false,'3d')),
    // Hermes' rail foot, as Unified sidebar keeps it under the list.
    uni&&h('div',{className:'rt-sb-foot','aria-hidden':true},h('span',{className:'rt-sb-navrow'},svg('rt-sb-icon',...glyph('notifications',sidebarV6.navIconSet['codicon-bell'])),h('span',{},T('Notifications','Bildirimler'))),h('span',{className:'rt-sb-navrow'},svg('rt-sb-icon',...glyph('settings',sidebarV6.navIconSet['codicon-settings-gear'])),h('span',{},T('Settings','Ayarlar')))));
  if(uni||!redesignedShell())return sample;
  // Native Hermes has a rail beside Chats. Use illustrative content, never the user's chat or project names.
  const glyphs=sidebarV6.navIconSet;
  const destination=(key,name,paths)=>h('div',{className:'rt-native-dest',key,title:name,'aria-current':key==='chats'?'page':undefined},
    svg('rt-sb-icon',...glyph(key,paths)),h('span',{},name));
  const collapsed=globalThis.document?.documentElement?.dataset.globalNavCollapsed==='true';
  return h('div',{className:'rt-native-columns',style:live?{'--rm-p-text':o.fontSize+'px'}:undefined,'data-collapsed':collapsed||undefined,'data-original':!live||undefined},
    h('nav',{className:'rt-native-rail','aria-label':T('Navigation preview','Gezinme önizlemesi')},
      h('div',{className:'rt-native-brand'},svg('rt-sb-icon','M5 20L16 4H7l-3 8h5l-4 8','M14 9h6l-8 11'),h('span',{},'Hermes Agent')),
      destination('chats',T('Chats','Sohbetler'),glyphs['codicon-comment-discussion']),
      ['agents','connections','market','library','routines','inbox'].map(id=>{
        const it=unifiedShell.items.find(item=>item.id===id);
        return destination(id,T(it.en,it.tr),it.paths);
      }),
      h('div',{className:'rt-native-bottom'},
        destination('notifications',T('Notifications','Bildirimler'),glyphs['codicon-bell']),
        destination('settings',T('Settings','Ayarlar'),glyphs['codicon-settings-gear']))),
    sample);
}
