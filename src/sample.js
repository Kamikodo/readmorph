// Lucide 0.577.0 rotate-ccw; shared by the sample and both settings reset buttons.
const lucideRotateCCW=['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8','M3 3v5h5'];
// Only fixed example markup goes into the preview, never REST or translation-service HTML.
function v9Sample(tr, short) {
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
  const copyButton=(id,title)=>`<button class="copybtn" id="rt-v9-copy${id}" title="${title}">${svg(14,copy)}</button>`;
  const code=`<pre id="rt-v9-code">${copyButton('Code',tr?'Kodu kopyala':'Copy code')}<i>const</i> notes = <span>"${tr?'Okuma kılavuzu':'Reading guide'}"</span>;<br><i>const</i> ready = notes !== <span>""</span>; <span class="long-code"> // ${tr?'Her bölümde tek bir fikre odaklanın.':'Keep each section focused on a single idea.'}</span></pre>`;
  const tableHead=tr?'<th>Tur</th><th>Ne okunur?</th><th>Süre</th><th>Sonuç':'<th>Pass</th><th>What to read</th><th>Time</th><th>What you keep';
  const rows=tr?'<tr><td>İlk</td><td>Başlıklar ve ilk cümleler</td><td>1 dk</td><td>Yanıtın özeti</td></tr><tr><td>İkinci</td><td>Kalın etiketler ve liste maddeleri</td><td>2 dk</td><td>Ana adımlar</td></tr>':'<tr><td>First</td><td>Headings and first sentences</td><td>1 min</td><td>Shape of the answer</td></tr><tr><td>Second</td><td>Bold labels and list items</td><td>2 min</td><td>Main steps</td></tr>';
  const table=`<div class="tablewrap"><table><thead><tr>${tableHead} ${copyButton('Table',tr?'Tabloyu kopyala':'Copy table')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const attachment=`<div class="attachment small" id="rt-v9-attachment"><svg aria-label="${tr?'Kenar çubuğu ve içerik örneği':'Example message image showing a sidebar and content'}" role="img" viewBox="0 0 170 60" preserveAspectRatio="xMidYMid slice"><rect fill="var(--card)" height="60" width="170"></rect><rect fill="var(--sidebar)" height="60" width="42"></rect><g opacity=".8" stroke="var(--secondary)" stroke-width="1.5"><path d="M8 12h25M8 20h19M8 28h23M8 36h16"></path><path d="M53 25h100M53 33h78M53 41h91"></path></g><rect fill="var(--headings)" height="5" rx="2" width="50" x="53" y="11"></rect></svg><span class="label">notes-layout.svg<br><span>${tr?'Örnek belge düzeni':'Example document layout'}</span></span></div>`;
  const examples=`<div class="examples"><span class="preview-note">${tr?'İpucu: <b>Anahtar terimleri görünür tutun.</b>':'Tip: <b>Keep key terms visible.</b>'}</span><span>${tr?'Seçili metin':'Selected passage'}</span><span>${tr?'Örnek: başlık eksik':'Example: missing title'}</span><span class="focus-example">${tr?'Notları aç':'Open notes'}</span></div>`;
  return question+intro+code+table+attachment+examples+details;
}
