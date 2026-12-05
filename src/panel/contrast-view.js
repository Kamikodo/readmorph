// Module-scope @part after panel/unified-compare.js. Read-only projection; unifiedCopy comes from unified-compare.js.
const unifiedWorstPair=previewWorstPair;
const contrastRole=k=>uiText(allRoles.find(([key])=>key===k)?.[1]??k);
const contrastPairLabel=pair=>contrastRole(pair.ink)+' / '+contrastRole(pair.bg);
// Append beside colorsView(), not instead of it: the existing Fix all keeps its checks and handler.
function unifiedContrastView(api) {
  const {h,draft,side,openColor,refocus}=api, pair=unifiedWorstPair(draft,side,api.layoutDraft);

  const edit=pair&&unifiedCopy(api,'Edit color','Rengi düzenle');
  return h('section',{className:'rt-lowest','aria-label':unifiedCopy(api,'Advanced contrast','Gelişmiş kontrast')},h('h3',{},uiText('Lowest contrast')),
    h('p',{role:'status','aria-atomic':true},pair?pair.ratio.toFixed(2)+':1 · '+contrastPairLabel(pair):uiText('Contrast unavailable')),
    // Two rows: heading and action, then the measurement. The edited role stays in the button's name and tooltip.
    pair&&withTip(edit+' · '+contrastRole(pair.edit),h('button',{type:'button','aria-label':edit+' · '+contrastRole(pair.edit),...tipProps(edit+' · '+contrastRole(pair.edit)),onClick:()=>{openColor(pair.edit);refocus?.('.spectrum');}},edit)));
}
