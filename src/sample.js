// Lucide 0.577.0 rotate-ccw; shared by the sample and both settings reset buttons.
const lucideRotateCCW=['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8','M3 3v5h5'];
// V6.4: the short samples the settings tabs show by default (Full example shows v9Sample). Fixed markup only.
function v9Compact(tr, kind) {
  const q=`<div class="question">${tr?'Notlarımı nasıl daha okunur yapabilirim?':'How can I make my notes easier to read?'}</div>`;
  const head=`<h2>${tr?'Notlarınızı kolay taranır yapın':'Make your notes easier to scan'}</h2>`;
  const p1=`<p>${tr?'Her fikre kısa bir başlık verin. Ana noktayı ilk cümlede söyleyin ki sonra kolay bulunsun.':'Use a short heading for each idea. Keep the main point in the first sentence so it is easy to find later.'}</p>`;
  const p2=`<p><b>${tr?'Deneyin:':'Try this:'}</b> ${tr?'Paragraflar arasında biraz boşluk bırakın; satır yüksekliğini değiştirirken metnin nasıl durduğuna bakın.':'Leave a little space between paragraphs. Notice how the text feels as you adjust the line height.'}</p>`;
  const link=`<p><b>${tr?'Deneyin:':'Try this:'}</b> ${tr?'kısa bir örnek için':'Open the'} <a href="#">${tr?'okuma kılavuzunu':'reading guide'}</a> ${tr?'açın.':'for a short example.'}</p>`;
  const code=`<pre id="rt-v9-code"><i>const</i> notes = <span>"${tr?'Okuma kılavuzu':'Reading guide'}"</span>;<br><i>const</i> ready = notes !== <span>""</span>;</pre>`;
  const table=`<div class="tablewrap"><table><thead><tr><th>${tr?'Tur':'Pass'}</th><th>${tr?'Ne okunur?':'What to read'}</th><th>${tr?'Süre':'Time'}</th></tr></thead><tbody><tr><td>${tr?'İlk':'First'}</td><td>${tr?'Başlıklar':'Headings'}</td><td>1 ${tr?'dk':'min'}</td></tr><tr><td>${tr?'İkinci':'Second'}</td><td>${tr?'Listeler':'Lists'}</td><td>2 ${tr?'dk':'min'}</td></tr></tbody></table></div>`;
  const details=`<div class="details">12:04 &nbsp; ${tr?'Kopyala':'Copy'}</div>`;
  const colors=`<h2>${tr?'Okuma notları':'Reading notes'}</h2><p>${tr?'Bir noktayı vurgulamak için':'Use'} <b>${tr?'kalın metin':'bold text'}</b>${tr?', kılavuzu açmak için bir':' to emphasize a point and a'} <a href="#">${tr?'bağlantı':'link'}</a>${tr?' kullanın;':' to open the guide;'} <code>formatNotes()</code>.</p>`;
  const muted=`<div class="details">${tr?'Bir dakika önce düzenlendi':'Last edited a minute ago'}</div>`;
  const image=`<div class="attachment small" id="rt-v9-attachment"><svg aria-label="${tr?'Örnek resim':'Example message image'}" role="img" viewBox="0 0 170 60" preserveAspectRatio="xMidYMid slice"><rect fill="var(--card)" height="60" width="170"></rect><rect fill="var(--sidebar)" height="60" width="42"></rect><g opacity=".8" stroke="var(--secondary)" stroke-width="1.5"><path d="M8 12h25M8 20h19M8 28h23"></path><path d="M53 25h100M53 33h78"></path></g><rect fill="var(--headings)" height="5" rx="2" width="50" x="53" y="11"></rect></svg><span class="label">notes-layout.svg</span></div>`;
  const examples={'colors-selection':`<p class="rt-ex-text">${tr?'Bir alıntı için':'To quote a line,'} <span class="rt-ex-sel">${tr?'metni seçin':'select the text'}</span> ${tr?'.':'first.'}</p>`,
    'colors-error':`<div class="rt-ex-tool"><span class="rt-ex-err">${tr?'Örnek hata · Başlık eksik':'Example error · Missing title'}</span></div>`,
    'colors-highlight':`<div class="examples"><span class="preview-note">${tr?'İpucu: <b>Anahtar terimleri görünür tutun.</b>':'Tip: <b>Keep key terms visible.</b>'}</span></div>`,'colors-table':table,'colors-code':code};
  if(kind==='type')return q+head+p1+p2;
  if(kind==='type-code')return q+`<p>${tr?'Kod yazı tipi ve boyutu:':'Code font and size:'}</p>`+code;
  if(kind==='layout')return q+`<h2>${tr?'Sade bir okuma düzeni':'A simple reading layout'}</h2><p>${tr?'Her fikre kendi paragrafını verin.':'Give each idea its own paragraph. Keep the sentence that says what to do next.'}</p>`+image+details;
  if(kind==='layout-code')return q+code+table+details;
  if(kind.startsWith('colors'))return `<div class="question">${tr?'Bu renkler birlikte nasıl görünüyor?':'How do these colors look together?'}</div>`+colors+(examples[kind]??'')+muted;
  return q+head+`<p>${tr?'Tek bir net başlıkla başlayın. Ana noktayı ilk cümlede söyleyin.':'Start with one clear heading. Keep the main point in the first sentence.'}</p>`+link;
}
// Only fixed example markup goes into the preview, never REST or translation-service HTML.
const usePierreSample=()=>typeof sdk!=='undefined' && !!sdk.SelectGroup;
function v9Sample(tr, short, showWrap=false) {
  const svg=(size,body)=>`<svg aria-hidden="true" fill="none" height="${size}" width="${size}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" viewBox="0 0 24 24">${body}</svg>`;
  const copy='<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>';
  const icons=svg(12,copy)+' &nbsp; '+svg(12,lucideRotateCCW.map(d=>`<path d="${d}"></path>`).join(''));
  const question=`<div class="question">${tr?'Teknik notlarımı nasıl daha okunur hâle getirebilirim?':'How can I make technical notes easier to read?'}</div><div class="meta">12:03 &nbsp; ${icons}</div>`;
  const details=`<div class="details">${tr?'12 sn':'12s'} &nbsp; 12:04 &nbsp; ${icons}</div>`;
  if(short===null) return question+'<p>'+(tr?'Yanıt uzunluğu henüz doğrulanmadı.':'The reply length has not been confirmed.')+'</p>';
  if(short) return question+'<p>'+(tr?'Her fikre bir başlık verin; örneğini hemen altına yazın.':'Give each idea a heading and put its example directly underneath.')+'</p>'+details;
  const intro=tr
    ? '<h2>Notların ana fikrini öne çıkarın</h2><p>Metni kısa bölümlere ayırın. Her başlık, altındaki bölümün ne anlattığını söylesin.</p><p><b>Deneyin:</b> <a href="#">okuma kılavuzuna</a> bakın ve notları aynı biçime getirmek için <code>formatNotes()</code> kullanın.</p><ul><li>Başlığı okuyunca bölümün konusu anlaşılmalı.</li><li>Açıklamalar kısa ve somut olmalı.</li><li>Örnek, açıkladığı fikrin hemen altında yer almalı.</li></ul>'
    : '<h2>Make your notes easier to scan</h2><p>Use short sections, clear headings and examples that support the text.</p><p><b>Try this:</b> follow the <a href="#">reading guide</a> and use <code>formatNotes()</code> for consistent notes.</p><ul><li>Use headings to find the main ideas.</li><li>Keep explanations short and concrete.</li><li>Put examples next to the relevant text.</li></ul>';
  // Hermes' copy icon is 12px (size-3).
  const copyButton=(id,title)=>`<button class="copybtn" id="rt-v9-copy${id}" title="${title}">${svg(12,copy)}</button>`;
  // Layout needs an unbroken line long enough to demonstrate horizontal scrolling.
  const next=showWrap?'':'<br>  ';
  // Hermes 1.0.3 shipped the new lexer alongside the expanded Select kit.
  // This is only a hint for the static preview. Chat matches the actual token colors.
  const pierre=usePierreSample();
  // Match the lexer's runs (including spaces) to avoid subpixel drift across long lines.
  const plain=value=>`<span class="plain">${value}</span>`;
  const decl=name=>`<i>const </i>${plain(name+' ')}<i>= </i>`;
  const param='<span class="param">word </span><i>=&gt; </i>'+plain('word')+'.';
  const breakLine=showWrap?'':'<br>'+plain('  ');
  const binding=name=>`<i>const</i><span class="binding"> ${name}</span><i> =</i>`;
  const arg='<span class="param">word</span><i> =&gt;</i> word';
  const example=pierre?[
    decl('notes')+`<span>"${tr?'Okuma kılavuzu':'Reading guide'}"</span>;`,
    decl('ready')+`notes <i>!== </i><span>""</span>; <span class="long-code">// ${tr?'Her bölümde tek bir fikre odaklanın.':'Keep each section focused on a single idea.'}</span>`,
    decl('outline')+plain('notes')+'.<span class="fn">split</span>(<span>" "</span>)',
    `.<span class="fn">map</span>(${param}<span class="fn">trim</span>${plain('()')}.<span class="fn">normalize</span>(<span>"NFC"</span>))`,
    `.<span class="fn">filter</span>(${param}${plain('length ')}<i>&gt; </i><span class="binding">0</span>)`,
    '.<span class="fn">join</span>(<span>" · "</span>'+plain(')')+';'
  ]:null;
  const body=pierre
    ? example.slice(0,2).join('<br>')+'<br>'+example.slice(2).join(breakLine)
    : `${binding('notes')}<span> "${tr?'Okuma kılavuzu':'Reading guide'}"</span>;<br>${binding('ready')} notes <i>!==</i><span> ""</span>; <span class="long-code">// ${tr?'Her bölümde tek bir fikre odaklanın.':'Keep each section focused on a single idea.'}</span><br>${binding('outline')} notes.<span class="fn">split</span>(<span>" "</span>)${next}.<span class="fn">map</span>(${arg}.<span class="fn">trim</span>().<span class="fn">normalize</span>(<span>"NFC"</span>))${next}.<span class="fn">filter</span>(${arg}.<span class="binding">length</span><i> &gt;</i><span class="binding"> 0</span>)${next}.<span class="fn">join</span>(<span>" · "</span>);`;
  const code=`<pre id="rt-v9-code">${copyButton('Code',tr?'Kodu kopyala':'Copy code')}${body}</pre>`;
  const tableHead=tr?'<th>Tur</th><th>Ne okunur?</th><th>Süre</th><th>Sonuç':'<th>Pass</th><th>What to read</th><th>Time</th><th>What you keep';
  const rows=tr?'<tr><td>İlk</td><td>Başlıklar ve ilk cümleler</td><td>1 dk</td><td>Yanıtın özeti</td></tr><tr><td>İkinci</td><td>Kalın etiketler ve liste maddeleri</td><td>2 dk</td><td>Ana adımlar</td></tr>':'<tr><td>First</td><td>Headings and first sentences</td><td>1 min</td><td>Shape of the answer</td></tr><tr><td>Second</td><td>Bold labels and list items</td><td>2 min</td><td>Main steps</td></tr>';
  const table=`<div class="tablewrap"><table><thead><tr>${tableHead} ${copyButton('Table',tr?'Tabloyu kopyala':'Copy table')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const attachment=`<div class="attachment small" id="rt-v9-attachment"><svg aria-label="${tr?'Kenar çubuğu ve içerik örneği':'Example message image showing a sidebar and content'}" role="img" viewBox="0 0 170 60" preserveAspectRatio="xMidYMid slice"><rect fill="var(--card)" height="60" width="170"></rect><rect fill="var(--sidebar)" height="60" width="42"></rect><g opacity=".8" stroke="var(--secondary)" stroke-width="1.5"><path d="M8 12h25M8 20h19M8 28h23M8 36h16"></path><path d="M53 25h100M53 33h78M53 41h91"></path></g><rect fill="var(--headings)" height="5" rx="2" width="50" x="53" y="11"></rect></svg><span class="label">notes-layout.svg<br><span>${tr?'Örnek belge düzeni':'Example document layout'}</span></span></div>`;
  const examples=`<div class="examples"><span class="preview-note">${tr?'İpucu: <b>Anahtar terimleri görünür tutun.</b>':'Tip: <b>Keep key terms visible.</b>'}</span><p class="rt-ex-text">${tr?'Bir alıntıyı kopyalamak için <span class="rt-ex-sel">metni seçin</span>.':'To quote a line, <span class="rt-ex-sel">select the text</span> first.'}</p><div class="rt-ex-tool"><span class="rt-ex-err">${tr?'Örnek hata · Başlık eksik':'Example error · Missing title'}</span></div></div>`;
  // V6.13: a second, short turn (a real chat goes on), so the sample overflows its paper and the scrollbar settings have a thumb.
  const follow=`<div class="question rt-follow">${tr?'Bunu bir kontrol listesine çevirir misin?':'Can you turn this into a checklist?'}</div><div class="meta">12:05 &nbsp; ${icons}</div>`
    +(tr?'<ol><li>Her bölüme bir başlık verin.</li><li>Açıklamayı iki cümlede tutun.</li><li>Örneği açıklamanın hemen altına koyun.</li><li>Tablo ve kodu kopyalanabilir bırakın.</li><li>Son okumada yalnız başlıkları tarayın.</li></ol>'
      :'<ol><li>Give each section a heading.</li><li>Keep the explanation to two sentences.</li><li>Put the example right under it.</li><li>Leave tables and code copyable.</li><li>On the last pass, scan the headings only.</li></ol>')
    +(tr?'<p>Listeyi bir sonraki notunuzun başına koyun; her maddeyi bitirdikçe işaretleyin.</p>':'<p>Put the list at the top of your next note and tick each item as you finish it.</p>')
    +`<div class="details">${tr?'4 sn':'4s'} &nbsp; 12:05 &nbsp; ${icons}</div>`;
  const check=tr?'<h3>Sonucu kontrol edin</h3><p>Yalnızca başlıkları okuyun. Bölümü anlatmayanları düzeltin.</p>':'<h3>Check the result</h3><p>Read only the headings once more and fix the ones that do not say what follows.</p>';
  return question+intro+code+table+check+attachment+examples+details+follow;
}
