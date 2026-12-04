// @part at module scope. Page calls this with its normal draft/change pair; never apply to chat from here.
function unifiedReadingControls({h,ui,draft,change}, tab) {
  const reading=String(tab).toLowerCase()==='reading';
  if(!reading && String(tab).toLowerCase()!=='accessibility')return null;
  const T=unifiedReadingText, values=draft.unified||{};
  const put=(key,value)=>change('unified',{...values,[key]:value});
  const toggle=(key,en,tr)=>ui.switch({label:T(en,tr),checked:values[key]===true,onChange:checked=>put(key,checked)});
  const reset=()=>{const next={...values};for(const key of reading?['nav','focus','ruler','rulerPos']:['systemColors','highContrast','reduceMotion','announce'])delete next[key];change('unified',next);};
  const note=(en,tr)=>h('p',{className:'rt-hint'},T(en,tr));
  const section=(en,tr,...children)=>h('section',{key:en},h('h3',{className:'sectionhead'},T(en,tr)),...children);
  return h('div',{className:'rt-layout'},reading?[
    section('Navigation','Gezinme',toggle('nav','Heading map and navigation','Başlık haritası ve gezinme'),
    ui.group({id:'reading-shortcuts',label:T('Keyboard shortcuts','Klavye kısayolları'),open:false,children:[
      note('Save, then Tab to chat. Alt + ↑ / ↓: change response. Alt + ←: back. Escape: close reader.',
        'Kaydedip Tab ile sohbete geçin. Alt + ↑ / ↓: yanıt değiştir. Alt + ←: geri. Escape: okuyucuyu kapat.'),
      note('In focus mode, click a paragraph or use ↑ / ↓. No shortcuts while typing.',
        'Odak modunda paragrafa tıklayın veya ↑ / ↓ kullanın. Yazarken kısayollar kapalıdır.')]})),
    section('Focus','Odak',toggle('focus','Paragraph focus','Paragraf odağı'),
      values.focus===true && toggle('ruler','Reading ruler','Okuma cetveli'),
      values.focus===true && values.ruler===true && ui.range({label:T('Ruler position','Cetvel konumu'),value:values.rulerPos??50,min:5,max:95,step:1,unit:'%',onChange:value=>put('rulerPos',value)}))
  ]:h('div',{},toggle('systemColors','System colors','Sistem renkleri'),toggle('highContrast','High contrast','Yüksek kontrast'),toggle('reduceMotion','Reduced motion','Azaltılmış hareket'),
    ui.switch({label:T('Announce the end of a response','Yanıt bitişini duyur'),checked:values.announce===true,onChange:on=>put('announce',on),describedBy:'rt-completion-note'}),
    h('p',{className:'rt-hint',id:'rt-completion-note'},T('Announces completion, not response text.','Yanıt metni değil, yalnızca bitişi duyurulur.'))),
    h('div',{className:'layout-reset'},ui.button({label:reading?T('Reset reading','Okuma ayarlarını sıfırla'):T('Reset accessibility','Erişilebilirliği sıfırla'),onClick:reset})));
}
