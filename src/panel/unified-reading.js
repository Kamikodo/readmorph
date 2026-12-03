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
      note('After saving, Tab to the chat. Alt + ↑ / ↓ changes response; Alt + ← goes back. Escape closes the reader.',
        'Kaydettikten sonra Tab ile sohbete geçin. Alt + ↑ / ↓ yanıtı değiştirir; Alt + ← geri döner. Escape okuyucuyu kapatır.'),
      note('In focus mode, click a paragraph or press ↑ / ↓. Shortcuts are off while typing.',
        'Odak modunda paragrafa tıklayın veya ↑ / ↓ tuşlarına basın. Yazarken kısayollar çalışmaz.')]})),
    section('Focus','Odak',toggle('focus','Paragraph focus','Paragraf odağı'),
      values.focus===true && toggle('ruler','Reading ruler','Okuma cetveli'),
      values.focus===true && values.ruler===true && ui.range({label:T('Ruler position','Cetvel konumu'),value:values.rulerPos??50,min:5,max:95,step:1,unit:'%',onChange:value=>put('rulerPos',value)}))
  ]:[section('Display','Görünüm',toggle('systemColors','System colors','Sistem renkleri'),toggle('highContrast','High contrast','Yüksek kontrast'),toggle('reduceMotion','Reduced motion','Azaltılmış hareket')),
    section('Screen reader','Ekran okuyucu',toggle('announce','Announce the end of a response','Yanıt bitişini duyur'),
      note('Only completion is announced, not the response text.','Yanıt metni değil, yalnızca yanıtın bittiği duyurulur.'))],
    h('div',{className:'layout-reset'},ui.button({label:reading?T('Reset reading','Okuma ayarlarını sıfırla'):T('Reset accessibility','Erişilebilirliği sıfırla'),onClick:reset})));
}
