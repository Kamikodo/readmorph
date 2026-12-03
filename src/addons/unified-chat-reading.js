// Mounted only on a session-proven surface. All interactive UI is plugin-owned.
function unifiedReadingText(en,tr) {
  return /^tr(?:-|$)/i.test(globalThis.document?.documentElement?.lang || globalThis.navigator?.language || 'en') ? tr : en;
}
function createUnifiedReading(root,initial,{rows,text,live,valid,busy}) {
  const doc=root.ownerDocument, T=unifiedReadingText;
  const previewChat=root.matches('.rt-panel [data-okuma-preview]') && root.querySelector(':scope > .rt-chat');
  const make=(tag,str)=>{const el=doc.createElement(tag);if(str)el.textContent=str;return el;};
  const btn=(label,fn)=>{const b=make('button',label);b.type='button';b.addEventListener('click',()=>{if(active())fn();});return b;};
  const owned=(tag,attr)=>{const el=make(tag);el.setAttribute('data-rm-reading','');if(attr)el.setAttribute(attr,'');return el;};
  const style=owned('style'), map=owned('details','data-rm-map'), legend=make('summary',T('Smart navigation','Akıllı gezinme')), list=make('div');
  const ruler=owned('div','data-rm-ruler'), status=owned('span');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');ruler.setAttribute('aria-hidden','true');map.append(legend,list);
  const body='[data-slot="aui_assistant-message-content"] > .aui-md.prose';
  const palette=scope=>`${scope} ${body}, ${scope} ${body} :is(p,li,pre,code,th,td,h1,h2,h3,h4,h5,h6), ${scope} [data-rm-map] {color:CanvasText;background:Canvas} ${scope} ${body} a {color:LinkText;text-decoration:underline}`;
  style.textContent=`[data-rm-map]{max-block-size:35%;overflow:auto;overflow-wrap:anywhere;flex:none;padding-inline:.6em;background:var(--theme-background-seed,Canvas);color:var(--theme-foreground,CanvasText)}
[data-rm-map] details{margin-inline-start:.65em}[data-rm-map] button{padding:.2em .5em;text-decoration:underline}[data-rm-map] summary{cursor:pointer}
[data-rm-reader]{max-inline-size:100%;overflow:auto}[data-rm-reader] pre{white-space:pre-wrap;overflow-wrap:anywhere}[data-rm-reader] :is(td,th){border:1px solid;padding:.25em}
:where([data-rm-scope][data-rm-ruler-base]){position:relative}
[data-rm-scope] > [data-rm-ruler]{position:absolute;z-index:1;pointer-events:none;left:0;right:0;border-block-end:2px solid Highlight}
[data-rm-reading][role=status]{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%)}
[data-rm-paragraph], [data-rm-scope]:focus-visible,[data-rm-scope] :focus-visible{outline:2px solid Highlight;outline-offset:-2px}
${palette('[data-rm-colors]')} ${palette('[data-rm-contrast]')} [data-rm-contrast] ${body} :is(a,strong,th){font-weight:bold}
@media (prefers-contrast:more),(forced-colors:active){${palette('[data-rm-scope]')}}
[data-rm-motion] [data-rm-reading], [data-rm-motion] ${body},[data-rm-motion] ${body} *{animation-duration:0s;transition-duration:0s;scroll-behavior:auto}
@media(prefers-reduced-motion:reduce){[data-rm-scope] [data-rm-reading],[data-rm-scope] ${body},[data-rm-scope] ${body} *{animation:none;transition:none;scroll-behavior:auto}}`;
  let prefs=initial,dead=false,stream=busy(),startIds=null,awaitEnd=false,entries=[],current=null,history=[],painted=null,tempTab=null,rootTab=false,reader=null,readingTarget=null,signature='';
  const active=()=>!dead && valid();
  const blocks='h1,h2,h3,h4,h5,h6,p,blockquote,pre,table';
  const nodes=(r,tag)=>r.parts.flatMap(p=>Array.from(p.querySelectorAll(tag))).filter(el=>live(el) && el.closest('[data-message-id]')===r.el && !el.parentElement.closest('pre,table,blockquote'));
  const objectIds=new WeakMap();let counter=0;
  function descriptor(row,el) {
    const tag=el.localName, sample=text(el,257), short=sample.length>0 && sample.length<=256;
    if(!objectIds.has(el))objectIds.set(el,++counter);
    return {id:row.id,tag,sample:short?sample:null,node:el,key:JSON.stringify([row.id,tag,short?sample:objectIds.get(el)]),label:sample.slice(0,120)};
  }
  // Never guess an ordinal after virtualization. A replaced target needs a unique semantic match inside the SAME message.
  function resolve(d) {
    if(!d || !active())return null;
    const row=rows().find(r=>r.id===d.id);if(!row)return null;
    const candidates=nodes(row,d.tag);
    if(candidates.includes(d.node))return !d.sample || text(d.node,257)===d.sample ? d.node : null;
    if(!d.sample || d.ambiguous)return null;
    const hits=candidates.filter(el=>text(el,257)===d.sample);return hits.length===1?hits[0]:null;
  }
  function clearFocus(){painted?.removeAttribute('data-rm-paragraph');painted=null;if(tempTab?.getAttribute('tabindex')==='-1')tempTab.removeAttribute('tabindex');tempTab=null;}
  function go(d,remember=true){
    const el=resolve(d);if(!el)return false;
    if(remember && current && current!==d) history=[...history.slice(-15),current];
    clearFocus();current=d;
    if(!el.hasAttribute('tabindex')){el.tabIndex=-1;tempTab=el;}
    if(prefs.focus && d.tag==='p'){el.setAttribute('data-rm-paragraph','');painted=el;}
    el.focus({preventScroll:true});el.scrollIntoView?.({block:'nearest',behavior:'instant'});return true;
  }
  function back(){while(history.length)if(go(history.pop(),false))return true;return false;}
  function closeReader(restore){if(!reader)return;const d=readingTarget;reader.remove();reader=null;readingTarget=null;if(restore && !go(d,false))legend.focus();}
  function openReader(d){
    const el=resolve(d);if(!el)return;closeReader(false);readingTarget=d;
    const code=d.tag==='pre',title=T(code?'Code reader':'Table reader',code?'Kod okuyucu':'Tablo okuyucu');
    reader=owned('section','data-rm-reader');reader.setAttribute('aria-label',title);reader.tabIndex=-1;
    reader.append(make('h3',title),btn(T('Return to source','Kaynağa dön'),()=>closeReader(true)));
    if(code){const value=text(el,64001);reader.append(make('pre',value.slice(0,64000)));if(value.length>64000)reader.append(make('p',T('Excerpt: first 64,000 characters.','Alıntı: ilk 64.000 karakter.')));}
    else {const table=make('table');let count=0,limited=false;
      for(const tr of el.rows){if(!live(tr))continue;const line=make('tr');for(const cell of tr.cells){if(!live(cell))continue;if(++count>1000){limited=true;break;}const s=text(cell,4001);if(s.length>4000)limited=true;const td=make(cell.localName,s.slice(0,4000));td.colSpan=cell.colSpan;td.rowSpan=cell.rowSpan;line.append(td);}table.append(line);if(count>1000)break;}
      reader.append(table);if(limited)reader.append(make('p',T('Excerpt; return to source for the complete table.','Alıntı; tablonun tamamı için kaynağa dönün.')));
    }
    map.insertBefore(reader,list);reader.focus();
  }
  function render(){
    // Text can survive a remount only when unique; twins must retain their original DOM node.
    const controlKey=d=>d.ambiguous?JSON.stringify([d.key,objectIds.get(d.node)]):d.key;
    const next=JSON.stringify(entries.map(d=>[controlKey(d),d.label]));if(next===signature)return;signature=next;
    const groups=Array.from(list.querySelectorAll('details[data-branch]'));
    const defaultOpen=!previewChat, toggled=new Set(groups.filter(el=>el.open!==defaultOpen).map(el=>el.firstElementChild.dataset.rmAction));
    const focused=list.contains(doc.activeElement)?doc.activeElement:null,selected=focused?.dataset.rmAction;

    list.replaceChildren();list.append(btn(T('Back','Geri'),back));
    let stack=[],lastId=null,sourceNeeded=true;
    function action(parent,d,label,fn){const b=btn(label,fn);b.dataset.rmAction=JSON.stringify([controlKey(d),label]);parent.append(b);}
    for(const d of entries){
      if(lastId!==d.id){stack=[];lastId=d.id;sourceNeeded=true;}
      const level=/^h[1-6]$/.test(d.tag)?Number(d.tag[1]):0;
      if(level){while(stack.length && stack.at(-1).level>=level)stack.pop();const group=make('details'),summary=make('summary',d.label);group.dataset.branch=d.key;summary.dataset.rmAction=controlKey(d);group.open=toggled.has(summary.dataset.rmAction)?!defaultOpen:defaultOpen;group.append(summary);(stack.at(-1)?.el||list).append(group);stack.push({level,el:group});action(group,d,d.label,()=>go(d));sourceNeeded=true;continue;}
      const parent=stack.at(-1)?.el||list;
      if(d.tag==='pre'||d.tag==='table'){const code=d.tag==='pre';action(parent,d,T(code?'Go to code':'Go to table',code?'Koda git':'Tabloya git'),()=>go(d));action(parent,d,T(code?'Code reader':'Table reader',code?'Kod okuyucu':'Tablo okuyucu'),()=>openReader(d));}
      else if(d.tag==='blockquote'||sourceNeeded){action(parent,d,T('Source passage','Kaynak pasajı'),()=>go(d));sourceNeeded=false;}
    }
    if(selected && doc.activeElement===doc.body && !busy()){const matches=Array.from(list.querySelectorAll('[data-rm-action]')).filter(el=>el.localName===focused.localName && el.dataset.rmAction===selected);
      if(matches.length===1)matches[0].focus({preventScroll:true});}
  }
  function refresh(){
    if(!active() || stream || busy())return;
    const loaded=rows();
    if(awaitEnd && status.isConnected && loaded.some(r=>!startIds.has(r.id) && r.parts.some(p=>text(p,32)))){status.textContent=T('Response activity ended.','Yanıt etkinliği sona erdi.');awaitEnd=false;startIds=null;}
    if(!prefs.nav && !prefs.focus)return;
    entries=loaded.flatMap(r=>nodes(r,blocks).map(el=>descriptor(r,el)));
    const seen=new Map();for(const d of entries){const other=seen.get(d.key);if(other){d.ambiguous=true;other.ambiguous=true;}seen.set(d.key,d);}
    if(current && !resolve(current)){current=null;clearFocus();}
    if(reader && !resolve(readingTarget))closeReader(false);
    if(prefs.nav){map.hidden=!entries.length;render();}
  }
  function turn(value){
    if(stream===value)return;
    stream=value;
    if(value){awaitEnd=false;startIds=prefs.announce?new Set(rows().map(r=>r.id)):null;status.textContent='';}
    else{awaitEnd=!!startIds;refresh();awaitEnd=false;startIds=null;}
  }
  const interactive='button,input,textarea,select,summary,a[href],[role="textbox"],[contenteditable]:not([contenteditable="false"])';
  function click(e){
    if(!active() || e.target.closest(interactive) || !doc.getSelection()?.isCollapsed)return;
    const el=e.target.closest(blocks),d=entries.find(x=>x.node===el);
    if(d && prefs.focus && d.tag==='p')go(d);else if(d && prefs.nav && resolve(d))current=d;
  }
  function key(e){
    if(!active() || !root.contains(doc.activeElement) || e.target!==doc.activeElement || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.shiftKey)return;
    if(reader?.contains(e.target) && e.key==='Escape'){closeReader(true);e.preventDefault();return;}
    if(e.target.closest(interactive+', [data-rm-reading]') || (e.target!==root && !entries.some(d=>d.node.contains(e.target))))return;
    let moved=false;
    if(e.altKey && prefs.nav && e.key==='ArrowLeft')moved=back();
    else if((e.key==='ArrowDown'||e.key==='ArrowUp') && (e.altKey?prefs.nav:prefs.focus)){
      const dir=e.key==='ArrowDown'?1:-1,choices=e.altKey?entries.filter((d,i)=>!i||entries[i-1].id!==d.id):entries.filter(d=>d.tag==='p');
      const at=choices.findIndex(d=>e.altKey?d.id===current?.id:d.node===doc.activeElement);const i=at<0?(dir>0?0:choices.length-1):at+dir;
      moved=go(choices[i]);
    }
    if(moved)e.preventDefault();
  }
  function configure(next){
    prefs=next;root.setAttribute('data-rm-scope','');for(const [key,attr] of [['systemColors','colors'],['highContrast','contrast'],['reduceMotion','motion']])root.toggleAttribute('data-rm-'+attr,!!prefs[key]);
    if(!style.isConnected)root.append(style);
    if(prefs.nav){if(!map.isConnected){if(previewChat)previewChat.before(map);else root.prepend(map);}}else{closeReader(false);map.remove();history=[];}
    if(prefs.nav || prefs.focus){if(!root.hasAttribute('tabindex')){root.tabIndex=0;rootTab=true;}}else if(rootTab && root.tabIndex===0){root.removeAttribute('tabindex');rootTab=false;}
    if(!prefs.focus)clearFocus();
    if(prefs.focus && prefs.ruler){
      if(!ruler.isConnected){if(doc.defaultView.getComputedStyle(root).position==='static')root.setAttribute('data-rm-ruler-base','');root.append(ruler);}
      ruler.style.top=(prefs.rulerPos??50)+'%';
    }else{ruler.remove();root.removeAttribute('data-rm-ruler-base');}
    if(prefs.announce){if(!status.isConnected)root.append(status);}else{status.remove();startIds=null;awaitEnd=false;}
    refresh();
  }
  root.addEventListener('click',click);root.addEventListener('keydown',key);configure(initial);
  return {turn,refresh,configure,dispose(){dead=true;clearFocus();closeReader(false);for(const el of [map,style,ruler,status])el.remove();for(const attr of ['scope','colors','contrast','motion','ruler-base'])root.removeAttribute('data-rm-'+attr);if(rootTab && root.tabIndex===0)root.removeAttribute('tabindex');root.removeEventListener('click',click);root.removeEventListener('keydown',key);entries=[];history=[];current=null;}};
}
