const button = (label,onClick,disabled=false,className) => h('button',{type:'button',onClick,disabled,className},uiText(label));
const icon=(size,...paths)=>h('svg',{'aria-hidden':'true',className:'rt-ic',width:size,height:size,viewBox:'0 0 24 24'},paths.map(d=>h('path',{key:d,d})));
const backButton=close=>h('button',{type:'button',className:'rt-back','aria-label':uiText('Back to settings'),onClick:close},icon(18,'m15 6-6 6 6 6'));
const segment=(value,options,pick,label)=>h('div',{className:'rt-seg',role:'group','aria-label':label,style:{gridTemplateColumns:`repeat(${options.length},minmax(0,1fr))`}},
  options.map(([v,text,font,aria])=>h('button',{key:v,type:'button','aria-pressed':v===value,'aria-label':aria,title:aria,style:font?{fontFamily:font}:undefined,onClick:()=>pick(v)},text)));
const row=(label,control,after)=>h('div',{className:'rt-row'},h('span',{},label),control,after);
// def: where the default sits; it gets a tick under the track, and a double click returns to it (reset, when the default is not a track value).
// The double click's first press moves the thumb to the pointer; the dblclick that follows lands last, so the default wins.
function slider(label,value,min,max,step,text,update,def,reset=()=>update(def)){
  const at=v=>max>min?Math.min(1,Math.max(0,(v-min)/(max-min))):0,frac=at(value);
  return h('label',{className:'rt-row'},h('span',{},label),h('span',{className:'rt-track',title:'Double-click for the default',onDoubleClick:reset},h('i',{},h('b',{style:{width:`calc(8px + (100% - 16px) * ${frac.toFixed(4)})`}})),
    h('u',{'aria-hidden':'true',style:{left:`calc(8px + (100% - 16px) * ${at(def).toFixed(4)})`}}),
    h('input',{type:'range','aria-label':label,'aria-valuetext':text,value,min,max,step,onChange:e=>update(Number(e.target.value))})),h('output',{},text));
}
const validOpacity=s=>s!==null&&s!==''&&Number.isFinite(+s)&&+s>=0&&+s<=100;
const decimal=v=>v.toFixed(2).replace(/0$/,'');
const themeTiles=themeNames.map(n=>[n,themeLabel(n)]);
const layoutSections=[...new Set(layoutGroups.map(g=>g.section))],tabNames=['Themes','Typography','Colors','Layout','Reading','Accessibility'];
const paletteKey=d=>stableJSON([d.light,d.dark]);
const colorRoles=[['bg','Background'],['surface','Card'],['text','Body text'],['muted','Secondary'],['heading','Headings'],['label','Bold'],['link','Links'],['inlineCode','Inline code'],['accent','Accent']];
const extraRoles=[['highlight','Highlight'],['selection','Selection'],['error','Errors']];
// Sidebar is the third Page row; unset, the sidebar keeps the tone sidebarTone gives it. Table lines is the fourth; unset, the theme's 30% text line. Table rows is the fifth: the ground of every other table row.
const allRoles=[...colorRoles.slice(0,2),['sidebar','Sidebar'],['tableLine','Table lines'],['tableStripe','Table rows'],...colorRoles.slice(2),...extraRoles];
// The Colors section shows allRoles in three columns, each under its title: [title, from, to].
const roleGroups=[['Surfaces',0,5],['Text',5,11],['Accents',11,15]];
const liveToken={bg:'background',surface:'card',sidebar:'sidebarBackground',tableLine:'border',tableStripe:'card',text:'foreground',muted:'mutedForeground',accent:'primary',heading:'foreground',label:'foreground',link:'primary',inlineCode:'foreground',highlight:'midground',selection:'midground',focus:'ring',error:'destructive'};
const isTextRole=k=>Object.hasOwn(yaziRenkleri.fields,k);
const bodyFonts=[['keep','Default'],['arial','Arial'],['georgia','Georgia'],['custom:Inter','Inter'],['serif','System Serif'],['system','System Sans']];
// Saved as custom:<name>, so a version without the bundled files still reads the record.
const codeFonts=[['keep','Default'],['custom:Fira Code','Fira Code'],['custom','Other…']];
// JetBrains Mono (the same face as Default, saved as custom:JetBrains Mono), Menlo and Courier left the list; a saved one stays exactly as saved and shows on Custom under its font name.
const retiredCodeFonts={'menlo-system':'Menlo',courier:'Courier New'};
const fontOptions={bodyFont:bodyFonts,codeFont:codeFonts};
const customShown=(key,value)=>fontOptions[key].some(o=>o[0]===value)?undefined:okumaDuzeni.customFontName(value)??(key==='codeFont'?retiredCodeFonts[value]:undefined);
const spacings=[['normal','Normal'],['wide','Wide']],ligatureModes=[['on','On'],['off','Off']],codeColorModes=[['theme','From theme'],['hermes','Hermes']];

const lineWidths=[[55,'55ch',,'Narrow, 55 characters'],[65,'65ch',,'Medium, 65 characters'],[75,'75ch',,'Wide, 75 characters'],['max','Max',,'Max, full chat width']];
const modePaths = {system:['M3 5h18v12H3z','M8 21h8','M12 17v4'],light:['M12 3v2','M12 19v2','M3 12h2','M19 12h2','m5.6 5.6 1.4 1.4','m17 17 1.4 1.4','m5.6 18.4 1.4-1.4','m17 7 1.4-1.4','M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],dark:['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z']};
const layoutFlags={lineWidthCh:'lineWidth',paragraphEm:'paragraph'};
const samePalette=(a,b)=>paletteKey(a)===paletteKey(b);
const cleanFontName=raw=>raw.replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/^[^\p{L}\p{N}]+/u,'').replace(/\s+/g,' ').slice(0,40);
let fontCanvas;
// A family exists when text measures differently from at least one generic fallback.
function fontExists(name){
  fontCanvas??=globalThis.document?.createElement?.('canvas');const ctx=fontCanvas?.getContext?.('2d');if(!ctx)return false;
  return ['monospace','serif','sans-serif'].some(base=>{ctx.font=`72px ${base}`;const plain=ctx.measureText('mmmmmmmmlliWQ0123').width;ctx.font=`72px "${name}", ${base}`;return ctx.measureText('mmmmmmmmlliWQ0123').width!==plain;});
}
const lookParts=d=>stableJSON([d.family,d.light,d.dark,d.readingLayout,d.codexStyle,d.codeColors,d.unified]);
const lookState=d=>stableJSON([d.family,d.light,d.dark,d.readingLayout,d.codexStyle,d.codeColors,d.typeLayout,d.mode,d.scale,d.unified]);
const cssHex=v=>{const c=v?.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number)??v?.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/)?.slice(1).map(x=>Math.round(x*255));return c?'#'+c.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase():null;};
const afterPaint=fn=>globalThis.setTimeout?.(fn,0);
const panelBody=()=>globalThis.document?.querySelector?.('.rt-panel .rt-body');
const focusIn=selector=>globalThis.document?.querySelector?.('.rt-panel '+selector)?.focus({preventScroll:true});
// A control that leaves the page hands focus on, but only while focus is nowhere (same rule as closeColor).
const refocus=selector=>afterPaint(()=>{const doc=globalThis.document,a=doc?.activeElement;if(!a||a===doc.body||!a.isConnected)doc?.querySelector?.('.rt-panel '+selector)?.focus({preventScroll:true});});
let sideTimer;
// The armed key of Remove; no saved name can hold a control character (cleanName), so it never meets a theme's delete.
const DAMAGED='\u0000damaged';
const sampleCode='const greeting = "Hello, Hermes";\ngreeting !== "" && console.log(greeting);';
// Layout preview: the icons Hermes shows in the row under a reply with the pointer over it (assistant-message.tsx: branch in new chat, copy, read aloud, refresh), same lucide shapes.
const replyIcons=[['M15 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z','M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0z','M21 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0z','M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9','M12 12v3'],['M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z','M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'],['M2 10v3','M6 6v11','M10 3v18','M14 8v7','M18 5v13','M22 10v3'],['M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8','M21 3v5h-5','M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16','M8 16H3v5']];
// The preview's sample menu stays hidden (panel.css); pressing its switch shows it for 1.5 seconds, and each press starts the time again.
const flashMenu=()=>globalThis.document?.querySelector?.('[data-okuma-preview] .rt-menu')?.animate?.({visibility:['visible','visible']},{duration:1500});
function measurePreviewHead(head){
  if(!head)return;
  const wrap=head.closest('.aui-md-table'),sync=()=>wrap.style.setProperty('--rt-head-height',head.getBoundingClientRect().height+'px');
  sync();const observer=new ResizeObserver(sync);observer.observe(head);return ()=>observer.disconnect();
}
