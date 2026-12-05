// Module-scope @part after panel/unified-compare.js. Read-only projection; unifiedCopy comes from unified-compare.js.
const unifiedWorstPair=previewWorstPair;
const contrastRole=k=>uiText(allRoles.find(([key])=>key===k)?.[1]??k);
const contrastPairLabel=pair=>contrastRole(pair.ink)+' / '+contrastRole(pair.bg);
// Append beside colorsView(). Two rows: the heading (or the warning with Fix all), then the lowest pair, its WCAG level and Edit color.
// hardToRead and fixAll are the Colors draft's own checks and handler; this only shows them.
function unifiedContrastView(api) {
  const {h,draft,side,openColor,refocus,hardToRead=[],fixAll}=api, pair=unifiedWorstPair(draft,side,api.layoutDraft);
  const edit=pair&&unifiedCopy(api,'Edit color','Rengi düzenle'),attention=hardToRead.length>0&&!!fixAll;
  // WCAG level for normal text: 7:1 AAA, 4.5:1 AA.
  const level=pair&&(pair.ratio>=7?'AAA':pair.ratio>=4.5?'AA':uiText('Below AA'));
  const region=unifiedCopy(api,'Advanced contrast','Gelişmiş kontrast');
  // Nothing measured (Hermes original, an invalid color): one quiet line instead of a heading over "unavailable".
  if(!pair&&!attention)return h('section',{className:'rt-lowest rt-lowest-empty','aria-label':region},h('p',{role:'status','aria-atomic':true},uiText('Contrast unavailable')));
  return h('section',{className:'rt-lowest','aria-label':region},
    attention?h('p',{className:'rt-contrast-warning'},uiText(hardToRead.length===1?'{0} contrast check needs attention':'{0} contrast checks need attention',hardToRead.length)):h('h3',{},uiText('Lowest contrast')),
    attention&&h('button',{type:'button',className:'rt-fix-all',onClick:fixAll},uiText('Fix all')),
    // Ratio first, the pair beside it; level and Edit color at the row end.
    h('p',{className:'rt-contrast-pair',role:'status','aria-atomic':true},pair?[h('span',{key:'r',className:'rt-ratio'},pair.ratio.toFixed(2)+':1'),' ',h('span',{key:'p'},contrastPairLabel(pair))]:uiText('Contrast unavailable')),
    level&&h('span',{className:'rt-contrast-level','data-pass':pair.ratio>=4.5},level),
    // The edited role stays in the button's name and tooltip.
    pair&&withTip(edit+' · '+contrastRole(pair.edit),h('button',{type:'button',className:'rt-contrast-edit','aria-label':edit+' · '+contrastRole(pair.edit),...tipProps(edit+' · '+contrastRole(pair.edit)),onClick:()=>{openColor(pair.edit);refocus?.('.spectrum');}},edit)));
}
