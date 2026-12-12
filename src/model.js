
// Hermes stores percentages. Keep exact preset values and support pixel edits in both shells.
const textBasePx=()=>globalThis.document?.documentElement?.dataset?.shell==='portal'?14:13;
const scaleFromPx=(px,base)=>+(px*100/base).toFixed(8);
const scales=new Set();
for(const base of [13,14]){
  // 0.05 px in Classic preserves its 125% (16.25 px) and 175% (22.75 px) presets.
  const ticks=base===13?20:10;
  for(let i=base*ticks*.8;i<=base*ticks*1.75;i++)scales.add(scaleFromPx(i/ticks,base));
}
const roles = ['bg', 'surface', 'text', 'muted', 'accent'];
const families = {
  "Graphite": "F5F5F3 E9E9E6 232426 4F5358 245B88 181818 2A2A2A E6E6E6 B5B5B5 95BFE8",
  "Ink": "F1F5F9 E3EAF1 1C2939 495968 205488 17212B 23313E E0EAF2 B1C0CE 8BC1EF",
  "Sand": "FAF3E5 EEE5D3 332C24 5F5446 794516 231E19 342C25 EFE5D4 C6B6A1 E8B978",
  "Sage": "EFF5EF E0EAE1 203228 485B50 1D664B 17231E 24342C DFEBE1 AFBFB3 8BD2AC",
  "Lilac": "F5F1F8 EBE3F0 312638 60526A 684A83 251F2B 332B3C ECE3F1 C1B2CB C5A9E6",
  "High Contrast": "F8FAFC EDF2F6 12181E 364047 003F70 101418 1B2229 F2F6F9 C8D5DD 9FE3EB"
};
// Current built-in themes, colors inspired by MIT- and Apache-2.0-licensed editor palettes (see README).
// Order per mode: background, card, text, secondary, heading, bold, link, inline code, accent; then the palette's red for errors.
const themes = {
  // Calm: headings and bold stay the text color; only links and code carry color (blue and amber stay apart under color blindness).
  Calm: { dark: '1B1C1F 25262A E3E3E3 A1A1AA E3E3E3 E3E3E3 8AB4F8 D9B77E 8AB4F8 F28B82', light: 'FAF9F6 F1EFEA 262626 5F5F5F 262626 262626 0B57D0 8A5A00 0B57D0 B3261E' },
  Slate: { dark: '282C34 21252B ABB2BF 959CA9 56B6C2 E5C07B C678DD 98C379 61AFEF E06C75', light: 'FAFAFA EFEFF1 383A42 62656F 016A97 855A00 A626A4 2B732A 2D62D7 CA1243' },
  Pastel: { dark: '24273A 1E2030 CAD3F5 A5ADCB ED8796 F5A97F B7BDF8 8BD5CA 8AADF4 ED8796', light: 'EFF1F5 E6E9EF 4C4F69 5C5F77 C00D34 A84200 4453CF 0B6A70 1C5EE2 D20F39' },
  // Bold takes the palette's orange, so it no longer matches the error red.
  Midnight: { dark: '1A1B26 16161E C0CAF5 8189B3 7AA2F7 FF9E64 73DACA E0AF68 BB9AF7 F7768E', light: 'E1E2E7 D0D5E3 343B58 4E5578 1F4FAF 8F4700 0A6050 6B5020 6E41AE B00F3C' },
  Ember: { dark: '282828 1D2021 EBDBB2 A89984 FE8019 FABD2F 83A598 8EC07C FE8019 FB4934', light: 'FBF1C7 F2E5BC 3C3836 665C54 AF3A03 845508 076678 346648 AF3A03 9D0006' },
  Moss: { dark: '2D353B 232A2E D3C6AA 9DA9A0 A7C080 E69875 7FBBB3 D699B6 83C092 E67E80', light: 'FDF6E3 F4F0D9 4A555C 5C6A72 4B6600 A04600 1F6A91 A33C84 2D785A F85552' },
  Velvet: { dark: '282A36 21222C F8F8F2 9EA8C7 BD93F9 FFB86C FF79C6 50FA7B BD93F9 FF5555', light: 'F8F8F2 EEEDE5 282A36 5A5F7D 6B3AC4 9A4A00 B0246F 18712F 6B3AC4 D52753' },
  Beacon: { dark: '0D1117 161B22 F0F6FC B1BAC4 F2CC60 FFFFFF 79C0FF 7EE787 58A6FF FF7B72', light: 'FFFFFF F6F8FA 0D1117 454C55 704A00 A40E26 0550AE 0F5A24 0969DA CF222E' },
  // The gray palette of the former layout plugin, listed as "Graphite". Its key differs from the earlier 'Graphite' family below,
  // which saved looks and Custom still use. Light accent and link use that palette's focus blue: its button blue reads at 3.6:1 on white.
  'Graphite Gray': { dark: '181818 212121 F5F5F5 9B9B9B 88D8FF FFCA80 FFB8F2 A0EBB4 339CFF E5484D', light: 'FFFFFF F7F7F7 1A1A1A 6F6F6F 124D72 704000 76225F 185837 0169CC C93A36' },
  // Contrast: every text color reads above 7:1 on its grounds. Dark starts at #101010, not black, so a darker sidebar tone or a dark Card still stands apart from the chat.
  Contrast: { dark: '101010 121212 FFFFFF D0D0D0 FFFFFF FFFFFF 9CDCFE FFD479 6CB6FF FF8A80', light: 'FFFFFF F2F2F2 000000 3A3A3A 000000 000000 0A3D91 5C3A00 0A3D91 8E0000' },
  // Clarity (Workspace V4): neutral grays for the grounds, text and secondary text; headings, bold, links and inline code take Velvet's
  // four text colors (fields 5-8, the same values as the Velvet line above). The accent stays the quiet blue and red is the busy red,
  // so focus rings, Save and the status colors do not change. Code comments and punctuation keep Clarity's gray (the secondary text).
  Clarity: { dark: '181818 202020 ECECEC A4A4A4 BD93F9 FFB86C FF79C6 50FA7B 9DB9E2 E47979', light: 'FDFDFD FFFFFF 242424 666666 6B3AC4 9A4A00 B0246F 18712F 2D5C99 B93C42' },
};
// Optional roles a built-in theme sets beyond its ten colors.
// Kamikodo's (family key Clarity) reading values, applied when its card is picked (Discard undoes it): system sans at Hermes' size, 1.65 lines,
// 1.15em paragraphs (17.7px at the default size), prose lines at Readmorph's 75 characters (Wide). Only a fresh pick of the card
// takes these: a stored look keeps the width it stored ('max' included), and a stored look without one never falls back to this.
const clarityReading = { bodyFont: 'system', lineHeight: 1.65, paragraphEm: 1.15, lineWidthCh: 75 };
// Kamikodo's conversation type, beyond the Typography tab's own fields. The body stays Hermes' own conversation size (15.4px at
// Hermes' default Text size: 14px x 1.1), so no size is stored in a look and none can follow the user into another theme. Headings
// are shares of that size: 26 / 24 / 20px at the default (h4 at the body size), and Text size moves them with the body. Regular
// text is 400, headings and bold 600. Not a setting: it belongs to the family, like its colors.
const kamikodoType = { headingScale: [1.69, 1.56, 1.3, 1], weight: 400, strong: 600 };
const themeExtras = { Clarity: { dark: { sidebar: '#161616' }, light: { sidebar: '#F7F7F7' } } };
// The listed themes, in card order. Pastel, Moss and Contrast left the list; their palettes stay above, so applied and saved themes that use them keep loading.
const themeNames = ['Calm','Beacon','Slate','Velvet','Midnight','Ember','Graphite Gray','Clarity'];
const retiredThemes = ['Pastel','Moss','Contrast'];
// The name a card, the Hermes theme label and notices show. The stored family key never changes: 'Clarity' is shown as Kamikodo.
const themeLabel = family => family === 'Graphite Gray' ? 'Graphite' : family === 'Clarity' ? 'Kamikodo' : family;
const paletteOf = codes => {
  const [bg,surface,text,muted,heading,label,link,inlineCode,accent,red] = codes.split(' ').map(c=>'#'+c);
  // Highlight, selection and focus derive from the accent; errors use the palette's red, moved only as far as 4.5:1 needs.
  return {bg,surface,text,muted,accent,textRoles:{heading,label,link,inlineCode},error:fixInkOn(red,[bg,surface])};
};
function themePart(family, side) { return {...paletteOf(themes[family][side]), ...themeExtras[family]?.[side]}; }
// Colors a built-in theme shipped with earlier. When a theme's colors change, its old line goes here with both sides written out
// (the unchanged side as it was that day), so a later change to that side does not stop old records from being recognized.
// applied records from before the `builtIn` mark hold a copy of the palette and are recognized by it.
const formerThemes = { Midnight: [{ dark: '1A1B26 16161E C0CAF5 8189B3 7AA2F7 F7768E 73DACA E0AF68 BB9AF7 F7768E', light: 'E1E2E7 D0D5E3 343B58 4E5578 1F4FAF B00F3C 0A6050 6B5020 6E41AE B00F3C' }], Beacon: [{ dark: '0D1117 161B22 F0F6FC B1BAC4 F2CC60 FF8E85 79C0FF 7EE787 58A6FF FF7B72', light: 'FFFFFF F6F8FA 0D1117 454C55 704A00 A40E26 0550AE 0F5A24 0969DA CF222E' }] };
// The draft of the applied record. A built-in theme the user did not edit follows the theme to its current colors. Records say so with `builtIn`;
// a record from before that mark counts only while it holds a former palette exactly and no saved theme has those colors. Any other record keeps its colors.
// JSON with object keys sorted: two values that differ only in key order give the same text.
const stableJSON=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(n=>[n,x[n]])):x);
const unifiedRanges={radius:[0,28],borderWidth:[0,5],borderOpacity:[0,100],shadowBlur:[0,30],shadowOpacity:[0,100,5],shadowDistance:[0,20],inner:[4,30],outer:[8,40],scrollWidth:[2,16],scrollOpacity:[10,100,5],scrollRadius:[0,12],sbRadius:[0,12],sbFontSize:[11,16]};
// Settings of the Reading and Accessibility tabs, which are gone. A stored record may still carry them: they are dropped on
// reading, never refused, so an applied look, the saved themes and a look file from an older Readmorph keep loading. Nothing is
// written back on load; the next Save stores the record without them. An older Readmorph reads such a record as these switches off.
const retiredUnifiedKeys=['nav','focus','ruler','rulerPos','systemColors','highContrast','reduceMotion','announce'];
const withoutRetiredUnified=rec=>dataObject(rec?.unified)&&retiredUnifiedKeys.some(k=>Object.hasOwn(rec.unified,k))?{...rec,unified:Object.fromEntries(Object.entries(rec.unified).filter(([k])=>!retiredUnifiedKeys.includes(k)))}:rec;
const dataObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.prototype.toString.call(v)==='[object Object]';
function normalizeUnified(raw){
  if(raw===undefined)return {};
  if(!dataObject(raw))throw Error('unified');
  const result={};
  for(const [k,v] of Object.entries(raw)){
    if(retiredUnifiedKeys.includes(k))continue;
    let valid=false;
    if(Object.hasOwn(unifiedRanges,k)){const [lo,hi,step=1]=unifiedRanges[k];valid=Number.isInteger(v)&&v>=lo&&v<=hi&&(v-lo)%step===0;}
    else if(['borderColor','scrollThumb','scrollTrack'].includes(k))valid=hex(v);
    else if(k==='scrollVisibility')valid=['always','hover','scroll'].includes(v);
    else if(k==='sbDensity')valid=['default','compact'].includes(v);
    else if(['trackVisible','sbOn','sbStatus','sbHideCounts','sbHideWorking','sbSections','sbNavIcons','uiUnified','uiOverview'].includes(k))valid=typeof v==='boolean';
    if(!valid)throw Error('unified');result[k]=v;
  }
  return result;
}
function appliedDraft(record, savedRows = []) {
  const d = readDraft(record?.draft), t = themes[d?.family];
  if (!t) return d;
  const same = (a, b) => stableJSON(a) === stableJSON(b);
  const former = () => (formerThemes[d.family] ?? []).some(f => ['light','dark'].every(s => same(d[s], paletteOf(f[s] ?? t[s]))))
    && !savedRows.some(r => r.draft.family === d.family && same([r.draft.light,r.draft.dark], [d.light,d.dark]));
  return (Object.hasOwn(record,'builtIn') ? record.builtIn === true : former()) ? {...d, light:themePart(d.family,'light'), dark:themePart(d.family,'dark')} : d;
}
const codexSwatches = 'F7F7F7 EAEAEA 222224 545456 225EA0 19191A 302F35 E5E5E9 A1A1A8 8CD2F2';
// Earlier families stay valid so saved and applied looks keep loading with their own colors.
const familyNames = [...themeNames, ...retiredThemes, ...Object.keys(families), yaziRenkleri.guide.family,'Codex'];
const presetNames = ['Current', ...familyNames];
function preset(family, scale=110, mode='system') {
  const common = {family,scale,mode,
    readingLayout:okumaDuzeni.normalize(),codexStyle:codexBicimi.defaultValue};
  // Hermes' own theme starts at the Wide line width too, applied as a type-only rule.
  if (family === 'Current') return {...common,typeLayout:{lineWidth:true}};
  if (themes[family]) return {...common,...(family==='Clarity'?{readingLayout:okumaDuzeni.normalize(clarityReading)}:{}),light:themePart(family,'light'),dark:themePart(family,'dark')};
  const codes = (family==='Codex'?codexSwatches:families[family])?.split(' ');
  const part = (side, offset) => {
    const base = family === yaziRenkleri.guide.family ? yaziRenkleri.guide[side] :
      Object.fromEntries(roles.map((r,i)=>[r,'#'+codes[offset+i]]));
    const p={...base, textRoles:yaziRenkleri.defaults(family, side)};
    if(family==='Codex' && side==='dark')return {...p,highlight:'#29394D',selection:'#385A85',focus:'#6EA9E7',error:'#F19A8E'};
    return p;
  };
  return {...common,light:part('light',0),dark:part('dark',5)};
}

// Read old family keys without writing to storage or translating custom record names.
const oldFamilies = new Map(Object.entries({Grafit:'Graphite', Mürekkep:'Ink', Kum:'Sand', Adaçayı:'Sage',
  Leylak:'Lilac', 'Yüksek ayrım':'High Contrast', 'Okuma Rehberi':'Reading Guide'}));
function readDraft(d) {
  if(!storedDraftFieldsOK(d))return undefined;
  d=withoutRetiredUnified(d);
  const family = oldFamilies.get(d?.family) ?? d?.family ?? 'Graphite';
  // Hermes' own theme has no palette to repair, but its reading layout is filled in like every other family's.
  if (d && family === 'Current') return {...d, readingLayout:okumaDuzeni.normalize(d.readingLayout ?? {lineWidthCh:65})};
  if (!d || !familyNames.includes(family)) return d;
  const part = side => {
    const p = d[side];
    // A current theme's record without the error role takes the theme's red (moved only if its own surfaces need it), so it reads like one saved today.
    if (p && themes[family]) return p.error ? p : {...p, error:fixInkOn(themePart(family,side).error,[p.bg,p.surface].filter(hex))};
    // Only the earlier families ever stored palettes without text roles.
    if (!p || Object.hasOwn(p,'textRoles')) return p;
    const textRoles = yaziRenkleri.defaults(family, side);
    for (const e of yaziRenkleri.validate({...p,textRoles}).errors) {
      if (e.kind === 'contrast' && Object.hasOwn(textRoles,e.field)) textRoles[e.field] = e.field === 'link' ? p.accent : p.text;
    }
    return {...p,textRoles};
  };
  return {...d, family, light:part('light'), dark:part('dark'),
    // Records from before reading layout existed were migrated at 65ch; keep them there.
    readingLayout:okumaDuzeni.normalize(d.readingLayout ?? {lineWidthCh:65}), codexStyle:d.codexStyle === true};
}
const graphite = (scale=110, mode='system')=>preset('Graphite',scale,mode);
const hex = v => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v);
const rgbaColor=v=>hex(v)||(typeof v==='string'&&/^#[\da-f]{8}$/i.test(v));
// Only CSS overlays, never theme seeds or derived inks, accept transparency.
const alphaRole=k=>['highlight','tableStripe','tableLine'].includes(k);
const roleHex=(k,v)=>alphaRole(k)?rgbaColor(v):hex(v);
const alphaByte=c=>c.length===9?parseInt(c.slice(7),16):255;
const rgbaHex=([r,g,b,a=255])=>'#'+(a===255?[r,g,b]:[r,g,b,a]).map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
function contrast(a, b) {
  if(!(hex(b)||Array.isArray(b))||!(rgbaColor(a)||Array.isArray(a)))return NaN;
  if(typeof a==='string'&&a.length===9)a=blend(a,b,alphaByte(a)/255).map(Math.round);
  const luminance = color => (Array.isArray(color)?color:rgbChannels(color)).reduce((sum, byte, i) => {
    const s = byte / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const rgbChannels=c=>Array.isArray(c)?c:c.slice(1,7).match(/../g).map(v=>parseInt(v,16));
const blend=(fg,bg,a)=>{const base=rgbChannels(bg);return rgbChannels(fg).map((v,i)=>a*v+(1-a)*base[i]);};
// Is this ground on the dark side? One formula for every place that decides it.
const isDark=c=>{const [r,g,b]=rgbChannels(c).map(v=>v/255);return .2126*r+.7152*g+.0722*b<=.5;};
// The same names the color list shows (panel colorRoles), so a message points at the field the user sees.
const fieldNames = { bg: 'Background', surface: 'Card', text: 'Text', muted: 'Secondary', accent: 'Accent' };
function shapeProblem(d, forApply=false, text=s=>s) {
  try{normalizeUnified(d?.unified);}catch{return text('Layout')+': '+text('enter a valid value.');}
  if (!d || !scales.has(d.scale) || !['system','light','dark'].includes(d.mode)) return text('Invalid chat scale or appearance mode.');
  if(d.family==='Current'&&['light','dark'].some(s=>d[s]!=null&&!hex(d[s]?.textRoles?.label)))return text('Bold')+': '+text('enter a #RRGGBB color.');
  for (const side of d.family==='Current' ? [] : ['light','dark']) {
    const p = d[side], name = side === 'light' ? 'Light' : 'Dark';
    for (const k of roles) if (!hex(p?.[k])) return `${text(name)} · ${text(fieldNames[k])}: ${text('enter a #RRGGBB color.')}`;
    for(const [k,label] of [['selection','Selection'],['highlight','Highlight'],['sidebar','Sidebar'],['tableLine','Table lines'],['tableStripe','Table rows']])if(Object.hasOwn(p,k)&&!roleHex(k,p[k]))return `${text(name)} · ${text(label)}: ${text('Enter a valid color.')}`;
    const err = yaziRenkleri.validate(p).errors.find(e => forApply || e.kind === 'format');
    if (err?.kind==='format') return `${text(name)} · ${text(fieldNames[err.field]??yaziRenkleri.fields[err.field]??({focus:'Focus',error:'Errors',success:'Success'})[err.field])}: ${text('enter an opaque #RRGGBB color.')}`;
    if (err) return `${name} · ${err.message}` + (err.kind === 'contrast' ? ` (${err.ratio.toFixed(2)}:1)` : '');
  }
  for (const [k, v] of Object.entries(okumaDuzeni.normalize(d.readingLayout))) {
    // The panel's own names, so the message points at a row the user can see.
    if (d.readingLayout?.[k] !== v) return `${text(({lineHeight:'Line spacing',lineWidthCh:'Line width',paragraphEm:'Paragraph gap',bodyFont:'Font',codeFont:'Code font',spacing:'Spacing',codeSize:'Code size',ligatures:'Ligatures'})[k]??okumaDuzeni.controls[k].label)}: ${text('enter a valid value.')}`;
  }
  // Absent means code colors from the theme; the only stored value is false (Hermes' own code colors).
  if(Object.hasOwn(d,'codeColors')&&d.codeColors!==false)return text('Code colors')+': '+text('enter a valid value.');
  // The earlier sans, mono, base and leading fields no longer reach the theme, so they are not checked; old records keep loading.
  if(!presetNames.includes(d.family??'Graphite'))return text('Invalid family.');
  return '';
}
// Where chat text is judged: the seeds as given (Hermes paints the sidebar with one unmixed) and the mixed chat background and card it paints (hostPaint's --ui-bg-chrome and --ui-bg-editor).
const textGrounds=p=>{const dark=isDark(p.bg);return [p.bg,p.surface,mixHex(dark?'#0D0D0E':'#F3F3F3',p.bg,dark?.74:.92),codeCardBg(p)];};
// The readability rules problem() (Apply) and readabilityIssues() (Fix all) both judge by.
const textLow=p=>textGrounds(p).some(bg=>contrast(blend(p.text,bg,.94),bg)<4.5);
// A set Highlight replaces the accent mix on screen: only the painted one is judged.
const rowLow=p=>!rgbaColor(p.highlight)&&contrast(p.text,blend(p.accent,p.surface,.08))<4.5;
const overlayRatio=(ink,fill,ground)=>hex(fill)?contrast(ink,fill):rgbaColor(fill)&&hex(ground)?contrast(ink,blend(fill,ground,alphaByte(fill)/255).map(Math.round)):NaN;
const groundLow=(p,k,ground=chatGround(p),ink=p.text)=>overlayRatio(ink,p[k],ground)<4.5;
function problem(d) {
  const invalid=shapeProblem(d,true);if(invalid || d.family==='Current')return invalid;
  for(const side of ['light','dark']){const p=d[side],name=side==='light'?'Light':'Dark';
    if(textLow(p))return `${name}: rendered chat text contrast is below 4.5:1. Change the text or surface color.`;
    if(rowLow(p))return `${name}: highlighted row contrast is below 4.5:1. Change the text, accent or card color.`;
    const paint=palettePaint(p,d.family,side);
    if(groundLow(p,'highlight',paint.ground))return `${name}: highlight contrast is below 4.5:1.`;
    if(groundLow(p,'sidebar'))return `${name}: sidebar contrast is below 4.5:1. Change the text or sidebar color.`;
    if(groundLow(p,'tableStripe',paint.ground,paint.rowInk))return `${name}: table row contrast is below 4.5:1. Change the text or table rows color.`;
  }
  return '';
}
// Hermes fills loading boxes, hovered rows and the selected ⌘K row with `accent`: a faint step from the background, never the palette accent,
// and only as strong as lets the ⌘K match color (midground) still read at 4.5:1 on it; if no step toward the text does, it steps away from the text instead.
// The palette's accent stays on primary (buttons), ring (focus) and composerRing (composer border).
const softFill=p=>{const mark=p.selection??p.accent,tones=[p.text,legibleInk(p.text)].flatMap(to=>[.1,.08,.06,.05,.04].map(t=>mixHex(p.bg,to,t)));return tones.find(c=>contrast(mark,c)>=4.5)??tones[4];};
// Hermes paints the sidebar seed exactly as given (the chat background is mixed 74% / 92% with its neutral chrome). The sidebar gets the Card color,
// unless Card sits within 8/255 of that painted chat background: then one tone (12/255) darker than the chat, or lighter when there is no room below.
// A chosen Sidebar is painted exactly, also lighter than the chat; without one the tone below stays as it was.
function sidebarTone(p) {
  if (hex(p.sidebar)) return p.sidebar;
  const dark=isDark(p.bg), chat=rgbChannels(mixHex(dark?'#0D0D0E':'#F3F3F3',p.bg,dark?.74:.92));
  // On the dark side the sidebar is never lighter than the chat; a lighter Card gives way to one tone (12/255) darker than the chat.
  const lum=c=>{const [a,b2,c2]=rgbChannels(c);return .2126*a+.7152*b2+.0722*c2;};
  if (dark && lum(p.surface)>.2126*chat[0]+.7152*chat[1]+.0722*chat[2] && Math.min(...chat)>=12) return '#'+chat.map(v=>(v-12).toString(16).padStart(2,'0')).join('').toUpperCase();
  if (Math.max(...rgbChannels(p.surface).map((v,i)=>Math.abs(v-chat[i])))>=8) return p.surface;
  const step=Math.min(...chat)>=12?-12:12;
  return '#'+chat.map(v=>Math.min(255,v+step).toString(16).padStart(2,'0')).join('').toUpperCase();
}
function colors(p) {
  const ink = legibleInk(p.accent);
  const danger = p.error || ['#AD2137','#FFADB9'].find(c=>[p.bg,p.surface].every(bg=>contrast(c,bg)>=4.5)) || p.accent;
  const dangerInk=legibleInk(danger);
  return { background:p.bg, foreground:p.text, card:p.surface, cardForeground:p.text,
    muted:p.surface, mutedForeground:p.muted, popover:p.surface, popoverForeground:p.text,
    primary:p.accent, primaryForeground:ink, secondary:p.surface, secondaryForeground:p.text,
    accent:softFill(p), accentForeground:p.text, border:p.muted, input:p.muted, ring:p.focus??p.accent,
    midground:p.selection??p.accent, midgroundForeground:p.selection?legibleInk(p.selection):ink, composerRing:p.focus??p.accent,
    destructive:danger, destructiveForeground:dangerInk, sidebarBackground:sidebarTone(p),
    sidebarBorder:p.muted, userBubble:p.surface, userBubbleBorder:p.muted };
}
const cleanName=n=>typeof n==='string' && !/[\u0000-\u001f\u007f]/u.test(n) ? n.trim().normalize('NFC') : '';
// Same name under the Turkish rule (İ/i, I/ı) or the general one (LIGHT/light): either way the user sees one name.
const sameName=(a,b)=>a.toLowerCase()===b.toLowerCase()||a.toLocaleLowerCase('tr')===b.toLocaleLowerCase('tr');
const dataKeys=(v,keys)=>dataObject(v)&&Object.keys(v).every(k=>keys.includes(k));
const draftFields=['family','mode','scale','light','dark','readingLayout','codexStyle','typeLayout','codeColors','unified'];
const paletteFields=[...roles,'textRoles','error','success','focus','selection','highlight','sidebar','tableLine','tableStripe'];
const validFlags=(v,keys)=>dataKeys(v,keys)&&Object.values(v).every(x=>typeof x==='boolean');
const layoutRecordOK=l=>validFlags(l,Object.keys(layoutDefaults));
function storedDraftFieldsOK(d){
  if(!dataKeys(d,[...draftFields,'sans','mono','base','leading']))return false;
  if(Object.hasOwn(d,'family')&&typeof d.family!=='string'||Object.hasOwn(d,'codexStyle')&&typeof d.codexStyle!=='boolean')return false;
  if(Object.hasOwn(d,'typeLayout')&&!validFlags(d.typeLayout,['lineWidth','paragraph']))return false;
  if(Object.hasOwn(d,'readingLayout')){const l=d.readingLayout;if(!dataObject(l))return false;
    const normalized=okumaDuzeni.normalize(l);if(!Object.entries(l).every(([k,v])=>Object.hasOwn(normalized,k)&&normalized[k]===v))return false;}
  for(const s of ['light','dark'])if(Object.hasOwn(d,s)){
    const p=d[s];if(!dataKeys(p,d.family==='Current'?['textRoles']:paletteFields))return false;
    if(!Object.entries(p).every(([k,v])=>k==='textRoles'?dataKeys(v,d.family==='Current'?['label']:Object.keys(yaziRenkleri.fields))&&Object.values(v).every(hex):roleHex(k,v)))return false;
  }
  try{normalizeUnified(d.unified);return true;}catch{return false;}
}
function validAppearanceRecord(key,r){
  if(key==='geri')return dataKeys(r,['before','last','off'])&&[r.before,r.last].every(a=>dataKeys(a,['theme','mode','scale'])&&appearanceOK(a))&&(!Object.hasOwn(r,'off')||typeof r.off==='boolean');
  if(key==='current-type')return dataKeys(r,['theme','layout','bold','explicit','unified'])&&typeof r.theme==='string'&&storedDraftFieldsOK({readingLayout:r.layout,...(r.explicit===undefined?{}:{typeLayout:r.explicit}),unified:r.unified})&&(r.bold===undefined||dataKeys(r.bold,['light','dark'])&&Object.values(r.bold).every(hex));
  return key==='uygulanan'&&dataKeys(r,['slot','draft','builtIn','inheritedType','native'])&&['a','b'].includes(r.slot)&&(!Object.hasOwn(r,'builtIn')||typeof r.builtIn==='boolean')&&[r.inheritedType,r.native].every(v=>v===undefined||dataObject(v))&&!shapeProblem(readDraft(r.draft))&&r.draft.family!=='Current';
}

function readRecords(raw){
  const rows=[],conflicts=[];let damaged=!Array.isArray(raw);
  for(const [at,r] of (Array.isArray(raw)?raw:[]).entries()){
    if(!sound(r)){damaged=true;continue;}
    const name=cleanName(r.name),draft=readDraft(r.draft);
    if(rows.some(item=>sameName(item.name,name))){conflicts.push({at,name,raw:r});continue;}
    rows.push({name,draft,...(r.id === undefined ? {} : {id:r.id}),...(r.layout?{layout:normalizeLayout(r.layout)}:{})});
  }
  return {rows,damaged,conflicts};
}
function saveRecord(records,n,draft,action){
  const name=cleanName(n),rows=[...records];
  if(!name||shapeProblem(draft))return {rows,error:'Enter a name and complete all color fields.'};
  const i=rows.findIndex(r=>sameName(r.name,name));
  if(i<0)rows.push({name,draft});
  else if(action==='copy'){
    let k=2;
    while(rows.some(r=>sameName(r.name,`${name} (${k})`)))k++;
    rows.push({name:`${name} (${k})`,draft});
  }
  else return {rows,collision:true};
  return {rows};
}
// Works on the raw list so a delete never rewrites or drops records this version skipped as damaged.
// Only the record the list shows (readRecords' pick: the first valid one with that name) is touched; a hidden record with the same name stays as it is.
function sound(r){return dataKeys(r,['id','name','draft','layout'])&&!!cleanName(r.name)&&(r.id===undefined||typeof r.id==='string'&&!!r.id)&&(!Object.hasOwn(r,'layout')||layoutRecordOK(r.layout))&&!shapeProblem(readDraft(r.draft));}
const shownAt=(raw,name)=>raw.findIndex(r=>sound(r)&&sameName(cleanName(r.name),name));
function removeRecord(raw,name){if(!Array.isArray(raw))return [];const at=shownAt(raw,name);return raw.filter((_,i)=>i!==at);}
// Where removeRecord takes the shown record from, so Undo can put the same object back there.
const recordAt=(raw,name)=>Array.isArray(raw)?shownAt(raw,name):-1;
// Only rows no version of this panel can read go; a valid record hidden behind one of the same name is kept.
// Unknown schema/fields may belong to a newer plugin. Never clean those up.
const keepRow=r=>sound(r)||dataObject(r)&&(!dataKeys(r,['id','name','draft','layout'])||dataObject(r.draft)&&!storedDraftFieldsOK(r.draft)||dataObject(r.layout)&&!dataKeys(r.layout,Object.keys(layoutDefaults)));
const removeDamaged=raw=>Array.isArray(raw)?raw.filter(keepRow):[];
const hasDamaged=raw=>Array.isArray(raw)&&!raw.every(keepRow);
const appearanceOK=a=>!!a && typeof a.theme==='string' && ['system','light','dark'].includes(a.mode) && scales.has(a.scale);
function restorable(current,ledger,available){const r={};if(!appearanceOK(ledger?.before)||!appearanceOK(ledger?.last))return r;for(const k of ['theme','mode','scale'])if(current[k]===ledger.last[k] && (k!=='theme'||!available||available.includes(ledger.before[k])))r[k]=ledger.before[k];return r;}
const previewRoot = '[data-okuma-preview]';

const legibleInk=c=>contrast(c,'#FFFFFF')>=contrast(c,'#000000')?'#FFFFFF':'#000000';
const highlightColor=p=>p.highlight??mixHex(p.surface,p.accent,.08);
// Table rows: the color the list shows when none is chosen; the chat paints the same 5% of the text color over its own ground.
const stripeColor=p=>p.tableStripe??mixHex(p.bg,p.text,.05);
// The chosen Table lines color, or the solid tone the theme's line (30% of the text color) shows on the chat ground,
// so saving the shown default leaves the line as it was. The ground is hostPaint's --dt-background; fixed Graphite dark: #E6EAF0 cells on #181818.
const chatGround=p=>isDark(p.bg)?mixHex('#0D0D0E',p.bg,.74):mixHex('#F3F3F3',p.bg,.92);
const tableLineColor=(p,fixedDark)=>p.tableLine??(fixedDark?mixHex('#181818','#E6EAF0',.3):mixHex(chatGround(p),p.text,.3));
const textScope = root => `${root} [data-chat-surface] :is([data-slot="aui_assistant-message-content"] .aui-md.prose, [data-slot="aui_user-message-text"])`;
// B10: Hermes' prose gives kbd a fixed near-black ink (unreadable on dark); it takes the text color instead, its keycap tinted from that color.
