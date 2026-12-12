// Module-scope @part after panel/unified-compare.js. Read-only projection; unifiedCopy comes from unified-compare.js.
const unifiedWorstPair=previewWorstPair;
const contrastRole=k=>uiText(allRoles.find(([key])=>key===k)?.[1]??k);
const contrastPairLabel=pair=>contrastRole(pair.ink)+' / '+contrastRole(pair.bg);
// WCAG level for normal text: 7:1 AAA, 4.5:1 AA.
const contrastLevel=ratio=>ratio>=7?'AAA':ratio>=4.5?'AA':uiText('Below AA');
// CO-04/CO-07: one contrast row for the Colors tab and the color editor. A setting row: the pair at the start with "ratio · note" under it
// (a status, so a change is announced), one action at the end. The ratio takes the error ink only when it fails (below AA).
// note: the level, or the editor's own minimum / decorative text; noteId names that note (the editor's #contrastHint).
function contrastRow(h,{pair,ratio,fail,note,noteId,ratioId,action,className=''}){
  return h('div',{className:'setting rt-contrast-row'+(className?' '+className:'')},
    h('div',{className:'rt-setting-label',role:'status','aria-atomic':true},h('span',{className:'rt-contrast-name'},contrastPairLabel(pair)),' ',
      h('small',{className:'rt-setting-hint'},h('span',{id:ratioId,className:'rt-ratio','data-pass':String(!fail)},ratio.toFixed(2)+':1'),' · ',h('span',{id:noteId},note))),
    action);
}
// The plugin's secondary button (neutral fill, 28px, 13/500) for the row's action.
const contrastAction=(label,onClick,props={})=>sdkButton({label,variant:'outline',...props,className:'rt-secondary'+(props.className?' '+props.className:''),onClick});
// Append beside colorsView(): the section label, the warning with Fix all when checks fail, then the lowest pair with Edit color.
// hardToRead and fixAll are the Colors draft's own checks and handler; this only shows them.
function unifiedContrastView(api) {
  const {h,draft,side,openColor,refocus,hardToRead=[],fixAll}=api, pair=unifiedWorstPair(draft,side,api.layoutDraft);
  const edit=pair&&unifiedCopy(api,'Edit color','Rengi düzenle'),attention=hardToRead.length>0&&!!fixAll;
  const region=unifiedCopy(api,'Advanced contrast','Gelişmiş kontrast');
  // Nothing measured (Hermes original, an invalid color): one quiet line instead of a heading over "unavailable".
  if(!pair&&!attention)return h('section',{className:'rt-lowest rt-lowest-empty','aria-label':region},h('p',{role:'status','aria-atomic':true},uiText('Contrast unavailable')));
  const name=pair&&edit+' · '+contrastRole(pair.edit);
  // V6.4: one line, "Errors / Background · 6.36:1 · AA" and Edit color; the heading stays for Search and assistive technology.
  // V6.12: "Lowest contrast · 6.36:1 · AA" is a fold; it opens by itself when a check fails, so Fix all and Edit color are in reach.
  const failing=attention||!!pair&&pair.ratio<4.5,summary=uiText('Lowest contrast')+(pair?' · '+pair.ratio.toFixed(2)+':1 · '+contrastLevel(pair.ratio):'');
  // A host without the panel's controls (api.ui) gets the rows unfolded, as before.
  const fold=api.ui?.group??(({children})=>h('div',{className:'rt-lowest-rows'},...children));
  return h('section',{className:'rt-lowest','aria-label':region},fold({id:failing?'colors-contrast-fail':'colors-contrast',label:summary,open:failing,children:[
    attention&&h('div',{className:'setting rt-contrast-attention'},h('p',{className:'rt-contrast-warning'},uiText(hardToRead.length===1?'{0} contrast check needs attention':'{0} contrast checks need attention',hardToRead.length)),
      contrastAction('Fix all',fixAll,{className:'rt-fix-all'})),
    pair?contrastRow(h,{pair,ratio:pair.ratio,fail:pair.ratio<4.5,note:contrastLevel(pair.ratio),className:'rt-contrast-line',
      // The edited role stays in the button's name and tooltip.
      action:sdkButton({label:edit,className:'rt-contrast-edit rt-text-action','aria-label':name,tip:name,onClick:()=>{openColor(pair.edit);refocus?.('.spectrum');}})}):
      h('p',{className:'rt-contrast-pair',role:'status','aria-atomic':true},uiText('Contrast unavailable'))]}));
}
