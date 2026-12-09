// With a variant the SDK Button draws it; callers without one (the color editor's Fix) keep the plain button.
const button = (label,onClick,disabled=false,className,variant) => variant?sdkButton({label,onClick,disabled,className,variant}):h('button',{type:'button',onClick,disabled,className},uiText(label));
const backButton=close=>h('button',{type:'button',className:'rt-back','aria-label':uiText('Back to settings'),onClick:close},icon(18,'m15 6-6 6 6 6'));
const validOpacity=s=>s!==null&&s!==''&&Number.isFinite(+s)&&+s>=0&&+s<=100;
const themeTiles=themeNames.map(n=>[n,themeLabel(n)]);
const tabNames=['Themes','Typography','Colors','Layout','Sidebar','Reading','Accessibility'];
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
const codeFonts=[['keep','Default'],['custom:Fira Code','Fira Code'],['custom:JetBrains Mono','JetBrains Mono'],['menlo-system','Menlo'],['custom:Consolas','Consolas'],['system','Monospace']];
const retiredCodeFonts={courier:'Courier New'};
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
const lookState=d=>stableJSON([d.family,d.light,d.dark,d.readingLayout,d.codexStyle,d.codeColors,d.typeLayout,d.mode,d.scale,d.unified]);
const cssHex=v=>{const c=v?.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number)??v?.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/)?.slice(1).map(x=>Math.round(x*255));return c?'#'+c.map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase():null;};
const afterPaint=fn=>globalThis.setTimeout?.(fn,0);
const panelBody=()=>globalThis.document?.querySelector?.('.rt-panel .rt-body');
const focusIn=selector=>globalThis.document?.querySelector?.('.rt-panel '+selector)?.focus({preventScroll:true});
// A control that leaves the page hands focus on, but only while focus is nowhere (same rule as closeColor).
const refocus=selector=>afterPaint(()=>{const doc=globalThis.document,a=doc?.activeElement;if(!a||a===doc.body||!a.isConnected)doc?.querySelector?.('.rt-panel '+selector)?.focus({preventScroll:true});});
// A click with detail 0 came from Enter, Space or assistive technology rather than a pointer.
const byKeys=e=>e?.detail===0;
// The armed key of Remove; no saved name can hold a control character (cleanName), so it never meets a theme's delete.
const DAMAGED='\u0000damaged';
