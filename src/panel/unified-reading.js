// @part at module scope. Page calls this with its normal draft/change pair; never apply to chat from here.
function unifiedReadingControls({h,draft,change}, tab) {
  const reading=String(tab).toLowerCase()==='reading';
  if(!reading && String(tab).toLowerCase()!=='accessibility')return null;
  const T=unifiedReadingText, values=draft.unified||{};
  const put=(key,value)=>change('unified',{...values,[key]:value});
  const toggle=(key,en,tr,disabled=false)=>{
    const label=T(en,tr);return h('label',{className:'setting switchrow'},label,h('button',{type:'button',className:'switch',role:'switch','aria-label':label,'aria-checked':values[key]===true,disabled,onClick:()=>put(key,values[key]!==true)}));
  };
  const reset=()=>{const next={...values};for(const key of reading?['nav','focus','ruler','rulerPos']:['systemColors','highContrast','reduceMotion','announce'])delete next[key];change('unified',next);};
  const section=(en,tr,...children)=>h('section',{key:en,'aria-label':T(en,tr)},h('h3',{},T(en,tr)),...children);
  const note=(en,tr)=>h('p',{},T(en,tr));
  const position=T('Ruler position','Cetvel konumu'), pos=values.rulerPos??50;
  return h('div',{className:'rt-layout'},reading?[
    section('Smart navigation','Akıllı gezinme',toggle('nav','Heading map and navigation','Başlık haritası ve gezinme'),
      note('After saving, open Smart navigation in the focused chat. Expand heading branches, jump to a source passage, code or table, or open a reader. Return to source or press Escape to leave the reader.',
        'Kaydettikten sonra odaktaki sohbette Akıllı gezinme’yi açın. Başlık dallarını genişletin; kaynağa, koda veya tabloya gidin ya da okuyucuyu açın. Okuyucudan çıkmak için Kaynağa dön’ü veya Escape tuşunu kullanın.'),
      note('Tab to the chat. Alt + ↑ / ↓ moves between loaded responses; Alt + ← goes back. The map stays still while a response streams. Shortcuts never run in the composer.',
        'Tab ile sohbete odaklanın. Alt + ↑ / ↓ yüklenmiş yanıtlar arasında ilerler; Alt + ← önceki konuma döner. Akış boyunca harita değişmez. Yazma alanında kısayollar çalışmaz.')),
    section('Focus mode','Odak modu',toggle('focus','Paragraph focus','Paragraf odağı'),
      note('Click a paragraph or use ↑ / ↓ inside the focused chat.','Bir paragrafa tıklayın veya odaktaki sohbette ↑ / ↓ tuşlarını kullanın.'),
      toggle('ruler','Reading ruler','Okuma cetveli',values.focus!==true),
      h('label',{className:'setting'},position,h('input',{type:'range','aria-label':position,'aria-valuetext':pos+'%',value:pos,min:5,max:95,step:1,disabled:values.focus!==true || values.ruler!==true,onChange:e=>put('rulerPos',Number(e.target.value))}),h('output',{},pos+'%')))
  ]:section('Adaptive accessibility','Uyarlanabilir erişilebilirlik',toggle('systemColors','System colors','Sistem renkleri'),toggle('highContrast','High contrast','Yüksek kontrast'),toggle('reduceMotion','Reduced motion','Azaltılmış hareket'),toggle('announce','Announce the end of a response','Yanıt bitişini duyur'),
    note('Screen reader support announces the end of activity once, not the response text. System contrast and reduced motion preferences are respected by the reading tools.',
      'Ekran okuyucu desteği yanıt metnini değil, etkinliğin bitişini bir kez duyurur. Okuma araçları sistemin kontrast ve azaltılmış hareket tercihlerine uyar.')),
    h('button',{type:'button',onClick:reset},reading?T('Reset reading','Okuma ayarlarını sıfırla'):T('Reset accessibility','Erişilebilirliği sıfırla')));
}
