// @part at module scope. Page calls this with its normal draft/change pair; never apply to chat from here.
function unifiedReadingControls({h,ui,draft,change}, tab) {
  const reading=String(tab).toLowerCase()==='reading';
  if(!reading && String(tab).toLowerCase()!=='accessibility')return null;
  const T=unifiedReadingText, values=draft.unified||{};
  const put=(key,value)=>change('unified',{...values,[key]:value});
  const toggle=(key,en,tr,disabled=false)=>ui.switch({label:T(en,tr),checked:values[key]===true,disabled,onChange:checked=>put(key,checked)});
  const reset=()=>{const next={...values};for(const key of reading?['nav','focus','ruler','rulerPos']:['systemColors','highContrast','reduceMotion','announce'])delete next[key];change('unified',next);};
  const section=(id,en,tr,...children)=>ui.group({id,label:T(en,tr),children,open:true});
  const note=(en,tr)=>h('p',{className:'rt-hint'},T(en,tr));
  return h('div',{className:'rt-layout'},reading?[
    section('smart-nav','Smart navigation','Akıllı gezinme',toggle('nav','Heading map and navigation','Başlık haritası ve gezinme'),
      note('After saving, press Tab to focus the chat. Alt + ↑ / ↓ moves between responses; Alt + ← goes back. Escape closes the reader. Shortcuts are off while typing.',
        'Kaydettikten sonra Tab ile sohbete geçin. Alt + ↑ / ↓ ile yanıtlar arasında gezinin; Alt + ← ile geri dönün. Escape okuyucuyu kapatır. Yazarken kısayollar çalışmaz.')),
    section('paragraph-focus','Focus mode','Odak modu',toggle('focus','Paragraph focus','Paragraf odağı'),
      note('Click a paragraph or use ↑ / ↓ inside the focused chat.','Bir paragrafa tıklayın veya odaktaki sohbette ↑ / ↓ tuşlarını kullanın.'),
      toggle('ruler','Reading ruler','Okuma cetveli',values.focus!==true),
      ui.range({label:T('Ruler position','Cetvel konumu'),value:values.rulerPos??50,min:5,max:95,step:1,unit:'%',disabled:values.focus!==true||values.ruler!==true,onChange:value=>put('rulerPos',value)}))
  ]:section('adaptive-access','Adaptive accessibility','Uyarlanabilir erişilebilirlik',toggle('systemColors','System colors','Sistem renkleri'),toggle('highContrast','High contrast','Yüksek kontrast'),toggle('reduceMotion','Reduced motion','Azaltılmış hareket'),toggle('announce','Announce the end of a response','Yanıt bitişini duyur'),
    note('The screen reader announces completion, not the response text.','Ekran okuyucu yanıt metnini okumaz; yalnızca yanıtın bittiğini bildirir.')),
    h('div',{className:'layout-reset'},ui.button({label:reading?T('Reset reading','Okuma ayarlarını sıfırla'):T('Reset accessibility','Erişilebilirliği sıfırla'),onClick:reset})));
}
