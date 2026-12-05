// @part at module scope. Page calls this with its normal draft/change pair; never apply to chat from here.
function unifiedReadingControls({h,ui,draft,change}, tab) {
  const reading=String(tab).toLowerCase()==='reading';
  if(!reading && String(tab).toLowerCase()!=='accessibility')return null;
  const T=unifiedReadingText, values=draft.unified||{};
  const put=(key,value)=>change('unified',{...values,[key]:value});
  const toggle=(key,en,tr,hint)=>ui.switch({label:T(en,tr),checked:values[key]===true,onChange:checked=>put(key,checked),
    ...(hint&&{hint,describedBy:'rt-hint-'+key})});
  const note=(en,tr)=>h('p',{className:'rt-hint'},T(en,tr));
  // Shortcut rows: what it does on the left, the keys on the right; "/" separates alternatives.
  const k=key=>h('kbd',{},key),or=()=>h('span',{className:'rt-key-or'},'/');
  const shortcut=(en,tr,...keys)=>h('li',{key:en},h('span',{},T(en,tr)),h('span',{className:'rt-key-combo'},...keys));
  return h('div',{className:'rt-layout rt-reading'},...(reading?[
    toggle('nav','Heading navigation','Başlık gezintisi'),
    toggle('focus','Paragraph focus','Paragraf odağı'),
    values.focus===true && toggle('ruler','Reading ruler','Okuma cetveli'),
    values.focus===true && values.ruler===true && ui.range({label:T('Ruler position','Cetvel konumu'),value:values.rulerPos??50,min:5,max:95,step:1,unit:'%',onChange:value=>put('rulerPos',value)}),
    ui.group({id:'reading-shortcuts',label:T('Keyboard shortcuts','Klavye kısayolları'),open:false,children:[
      note('Save, then press Tab to reach the chat.','Kaydedip Tab ile sohbete geçin.'),
      h('ul',{key:'keys',className:'rt-keys'},
        shortcut('Change response','Yanıt değiştir',k('Alt'),k('↑'),or(),k('↓')),
        shortcut('Back','Geri',k('Alt'),k('←')),
        shortcut('Close reader','Okuyucuyu kapat',k('Escape')),
        shortcut('Move between paragraphs in focus mode','Odak modunda paragraflar arasında geç',k('↑'),or(),k('↓'))),
      note('In focus mode you can also click a paragraph. No shortcuts while typing.',
        'Odak modunda paragrafa da tıklayabilirsiniz. Yazarken kısayollar kapalıdır.')]})
  ]:[toggle('systemColors','System colors','Sistem renkleri'),toggle('highContrast','High contrast','Yüksek kontrast'),toggle('reduceMotion','Reduced motion','Azaltılmış hareket'),
    toggle('announce','Completion announcement','Bitiş duyurusu',T('Announces completion, not response text.','Yanıt metni değil, yalnızca bitişi duyurulur.'))]));
}
// The category reset the shell shows by the title: {label, disabled, run}. Clears only this tab's own keys.
function readingCategoryReset({draft,change},tab) {
  const reading=String(tab).toLowerCase()==='reading',T=unifiedReadingText,values=draft.unified||{};
  const keys=reading?['nav','focus','ruler','rulerPos']:['systemColors','highContrast','reduceMotion','announce'];
  return {label:reading?T('Reset reading','Okuma ayarlarını sıfırla'):T('Reset accessibility','Erişilebilirliği sıfırla'),disabled:!keys.some(k=>Object.hasOwn(values,k)),
    run:()=>{const next={...values};for(const key of keys)delete next[key];change('unified',next);}};
}
