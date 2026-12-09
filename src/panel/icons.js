// One icon family for the panel: Tabler outlines on the 24 grid, round caps and joins, one 1.6 stroke (.rt-ic and the svg attributes agree).
// Each entry is [Hermes icon name for the same glyph (reference only), ...paths].
const iconSet={
  palette:['Palette','M12 21a9 9 0 0 1 0-18c4.97 0 9 3.58 9 8c0 1.06-.47 2.08-1.32 2.83c-.84.75-1.99 1.17-3.18 1.17h-2.5a2 2 0 0 0-1 3.75a1.3 1.3 0 0 1-1 2.25','M7.5 10.5h.01','M12 7.5h.01','M16.5 10.5h.01'],
  type:[,'M4 7V5h16v2','M12 5v14','M9 19h6'],
  pipette:[,'M11 7l6 6','M4 16L15.7 4.3a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4L8 20H4z'],
  layout:['LayoutDashboard','M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1','M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1','M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1','M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1'],
  sidebar:['LayoutSidebar','M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z','M9 4v16'],
  bookOpen:['Book','M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0','M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0','M3 6v13','M12 6v13','M21 6v13'],
  accessibility:[,'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0','M10 16.5l2-3l2 3m-2-3v-2l3-1m-6 0l3 1','M12 7.5h.01'],
  monitor:['Monitor','M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z','M7 20h10','M9 16v4','M15 16v4'],
  sun:['Sun','M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0','M3 12h1m8-9v1m8 8h1m-9 8v1M5.6 5.6l.7.7m12.1-.7l-.7.7m0 11.4l.7.7m-12.1-.7l-.7.7'],
  moon:['Moon','M12 3h.39a7.5 7.5 0 0 0 7.92 12.45a9 9 0 1 1-8.31-12.45z'],
  search:['Search','M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0','M21 21l-6-6'],
  reset:[,'M3.06 13a9 9 0 1 0 .49-4.09','M3 4v5h5'],
  copy:['Copy','M7 9.67A2.67 2.67 0 0 1 9.67 7h8.66A2.67 2.67 0 0 1 21 9.67v8.66A2.67 2.67 0 0 1 18.33 21H9.67A2.67 2.67 0 0 1 7 18.33z','M4.01 16.74A2 2 0 0 1 3 15V5c0-1.1.9-2 2-2h10c.75 0 1.16.39 1.5 1'],
  check:['Check','M5 12l5 5L20 7'],
  plus:['Plus','M12 5v14','M5 12h14'],
  trash:['Trash2','M4 7h16','M10 11v6','M14 11v6','M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12','M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3'],
  upload:['Upload','M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2','M7 9l5-5l5 5','M12 4v12'],
  download:['Download','M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2','M7 11l5 5l5-5','M12 4v12'],
  chevron:['ChevronDown','M6 9l6 6l6-6'],
  chevronRight:['ChevronRight','M9 6l6 6l-6 6'],
  chevronLeft:['ChevronLeft','M15 6l-6 6l6 6'],
  compare:[,'M4 8h16','M16 4l4 4l-4 4','M20 16H4','M8 12l-4 4l4 4'],
  eye:['Eye','M10 12a2 2 0 1 0 4 0a2 2 0 0 0-4 0','M21 12c-2.4 4-5.4 6-9 6c-3.6 0-6.6-2-9-6c2.4-4 5.4-6 9-6c3.6 0 6.6 2 9 6'],
  eyeOff:['EyeOff','M10.59 10.59a2 2 0 0 0 2.83 2.83','M16.68 16.67A8.7 8.7 0 0 1 12 18c-3.6 0-6.6-2-9-6c1.27-2.12 2.71-3.68 4.32-4.67m2.86-1.15A9 9 0 0 1 12 6c3.6 0 6.6 2 9 6c-.67 1.11-1.38 2.07-2.14 2.87','M3 3l18 18'],
  close:['X','M18 6L6 18','M6 6l12 12']
};
Object.assign(iconSet,{restore:iconSet.reset,import:iconSet.upload,export:iconSet.download,hide:iconSet.eyeOff,show:iconSet.eye});
// icon('palette',{size:16}) by name; icon(14,'M…',…) with raw paths stays for the older call sites.
// The rt-size-N class carries 'size-' so Hermes' Button rule [&_svg:not([class*='size-'])] (12/14px) leaves the requested size alone.
function icon(name,...rest){
  if(typeof name!=='string')return h('svg',{'aria-hidden':'true',className:'rt-ic rt-size-'+name,width:name,height:name,viewBox:'0 0 24 24'},rest.map(d=>h('path',{key:d,d})));
  const {size=16,className}=rest[0]??{},entry=iconSet[name];
  if(!entry)throw Error('Unknown icon: '+name);
  // Always the outline paths: on Hermes 1.0.0 sdk.icons is the filled pixel set (data-icon-set="pixel"), which drew some panel glyphs heavy and
  // stepped next to the outline ones it lacks. The first entry (Hermes' name for the same glyph) stays as a reference only.
  const [,...paths]=entry,cls='rt-ic rt-size-'+size+(className?' '+className:'');
  return h('svg',{'aria-hidden':'true',className:cls,width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round'},paths.map(d=>h('path',{key:d,d})));
}
// Icon-only button: the label is its accessible name and tooltip; 16px glyph. size 'sm' is the 32px native box, 'xs' a 24px box kept at 28px by .rt-icon-button.
function iconButton({icon:name,label,onClick,pressed,disabled,size='sm',className,iconSize,...props}){
  return sdkButton({...props,className:'rt-icon-button'+(className?' '+className:''),size:size==='xs'?'icon-xs':'icon-sm',variant:pressed?'secondary':'ghost',
    'aria-label':uiText(label),'aria-pressed':pressed,tip:label,disabled,onClick,children:icon(name,{size:iconSize??16})});
}
