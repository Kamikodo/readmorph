// Paint projection only. The storage/import boundary must reject an invalid record, not save this projection.
const unifiedGeometry = (() => {
  // min, max, slider step, control value before the first edit (not written to a draft).
  const ranges = {radius:[0,28,1,8], borderWidth:[0,5,1,1], borderOpacity:[0,100,1,23],
    shadowBlur:[0,30,1,0], shadowOpacity:[0,100,5,20], shadowDistance:[0,20,1,4],
    inner:[4,30,1,12], outer:[8,40,1,20], scrollWidth:[2,16,1,4], scrollOpacity:[10,100,5,45], scrollRadius:[0,12,1,8]};
  const colors = {borderColor:'#818a84', scrollThumb:'#a4a6b8', scrollTrack:'#282a36'};
  const visibility = ['always','hover','scroll'];
  const scrollKeys = ['scrollWidth','scrollThumb','scrollTrack','scrollOpacity','scrollRadius','scrollVisibility','trackVisible'];
  function normalize(raw) {
    const v = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return v;
    for (const [key,[min,max,step]] of Object.entries(ranges)) {
      const n=raw[key];
      if (Object.hasOwn(raw,key) && Number.isInteger(n) && n>=min && n<=max && (n-min)%step===0) v[key]=n;
    }
    for (const key of Object.keys(colors)) if (Object.hasOwn(raw,key) && typeof raw[key]==='string' && /^#[\da-f]{6}$/i.test(raw[key])) v[key]=raw[key];
    if (Object.hasOwn(raw,'scrollVisibility') && visibility.includes(raw.scrollVisibility)) v.scrollVisibility=raw.scrollVisibility;
    if (Object.hasOwn(raw,'trackVisible') && typeof raw.trackVisible==='boolean') v.trackVisible=raw.trackVisible;
    return v;
  }
  const owner='data-rt-geometry-root', scrolling='data-rt-geometry-scrolling';
  const attached=new WeakMap(); let nextId=0;
  const excluded = '[hidden],[inert],[aria-hidden="true"]';
  const chat = '[data-chat-surface]', preview = '[data-okuma-preview]';
  // Hermes' chat scroller, named once (the customized scrollbar's target, its scroll watch and the scrollbar rebuild).
  const viewport = '[data-slot="aui_thread-viewport"]';
  function css(target, raw, spacing) {
    if (target!=='preview' && target!=='chat') return '';
    const v=normalize(raw), sample=target==='preview', root=sample?preview:chat;
    const scope=`:scope${root}:not(:where(${excluded})):not(:where(${excluded}${sample?'':',.rt-panel,'+preview}) *)`;
    const card=sample?`${scope} > .rt-chat > :is(.question,pre,.tablewrap), ${scope} > .composer`:
      `${scope} :is([data-slot="code-card"], [data-slot="composer-surface"], [data-slot="aui_user-bubble-actions"] .composer-human-message, .aui-md .aui-md-table)`;
    const get=k=>v[k] ?? ranges[k][3];
    const tint=(key,alpha)=>{
      const rgb=(v[key] ?? colors[key]).slice(1).match(/../g).map(n=>parseInt(n,16));
      return `rgba(${rgb.join(',')},${get(alpha)/100})`;
    };
    const lines=[], props=[];
    if (v.radius!==undefined) props.push(`border-radius: ${v.radius}px`);
    const border=v.borderWidth!==undefined || v.borderColor!==undefined || v.borderOpacity!==undefined;
    if (border) props.push(`border: ${get('borderWidth')}px solid ${tint('borderColor','borderOpacity')}`);
    if (v.shadowBlur!==undefined || v.shadowDistance!==undefined || v.shadowOpacity!==undefined)
      props.push(`box-shadow: 0 ${get('shadowDistance')}px ${get('shadowBlur')}px rgba(0,0,0,${get('shadowOpacity')/100})`);
    if (v.inner!==undefined) props.push(`padding: ${v.inner}px`);
    if (v.outer!==undefined) props.push(`margin-block-end: ${v.outer+(spacing==='wide'?8:0)}px`);
    if (props.length) lines.push(`${card} { ${props.join('; ')} }`);
    // Only this legacy composer border is itself !important. Don't promote any other property or surface.
    if (!sample && border) lines.push(`${scope} [data-slot="composer-surface"] {border: ${get('borderWidth')}px solid ${tint('borderColor','borderOpacity')} !important}`);
    if (scrollKeys.some(k=>Object.hasOwn(v,k))) {
      const bar=scope+(sample?' > .rt-chat':' '+viewport), mode=v.scrollVisibility ?? 'hover';
      const thumb=tint('scrollThumb','scrollOpacity'), track=v.trackVisible?(v.scrollTrack ?? colors.scrollTrack):'transparent';
      const shown=bar+(mode==='hover'?':is(:hover,:focus-within)':mode==='scroll'?`[${scrolling}]`:'');
      // Blink does not re-resolve a scrollbar part when :hover/:focus-within of its scroll container changes, so the state
      // switches plain custom properties on the container and the parts only read them.
      lines.push(`@supports selector(::-webkit-scrollbar) {
${bar} {scrollbar-width:auto;scrollbar-color:auto;--rm-scroll-thumb:transparent;--rm-scroll-track:transparent}
${shown} {--rm-scroll-thumb:${thumb};--rm-scroll-track:${track}}
${bar}::-webkit-scrollbar {display:block;width:${get('scrollWidth')}px;height:${get('scrollWidth')}px}
${bar}::-webkit-scrollbar-thumb {border-radius:${get('scrollRadius')}px;background:var(--rm-scroll-thumb)}
${bar}::-webkit-scrollbar-track {background:var(--rm-scroll-track)}
}
@supports not selector(::-webkit-scrollbar) {
${bar} {scrollbar-width:${get('scrollWidth')<=6?'thin':'auto'};scrollbar-color:transparent transparent}
${shown} {scrollbar-color:${thumb} ${track}}
}`);
    }
    // Standalone css() is an implicit @scope stylesheet: render it directly under its target only.
    return lines.length?`@scope to (${excluded}, ${chat}, ${preview}, .rt-panel) {\n${lines.join('\n')}\n}`:'';
  }
  const noop=()=>{};
  function apply(root, raw, spacing) {
    attached.get(root)?.();
    if (!root?.ownerDocument?.head) return noop;
    // An open SDK list marks everything outside it aria-hidden. Only the panel's own sample keeps its owner under such an
    // ancestor: the stylesheet above still withholds paint until the mark lifts, and nothing re-applies afterwards.
    const own=root.matches(preview) && !root.closest(chat) && root.closest('.rt-panel');
    if (own ? root.matches(excluded) || root.closest('[hidden],[inert]') : root.closest(excluded)) return noop;
    const target=root.matches(preview)?'preview':root.matches(chat) && !root.closest(`.rt-panel,${preview}`)?'chat':null;
    const text=css(target,raw,spacing);
    if (!text || root.hasAttribute(owner)) return noop;
    const id=String(++nextId), doc=root.ownerDocument, win=doc.defaultView;
    const sheet=doc.createElement('style');
    sheet.textContent=text.replace('@scope to',`@scope ([${owner}="${id}"]) to`);
    root.setAttribute(owner,id);doc.head.appendChild(sheet);
    const bars=()=>target==='preview'?[...root.children].filter(e=>e.matches('.rt-chat')):[...root.querySelectorAll(viewport)];
    const rebuild=()=>{for(const el of bars()){const top=el.scrollTop,left=el.scrollLeft,v=el.style.getPropertyValue('overflow'),p=el.style.getPropertyPriority('overflow');
      el.style.setProperty('overflow','hidden','important');void el.offsetWidth;if(v)el.style.setProperty('overflow',v,p);else el.style.removeProperty('overflow');el.scrollTop=top;el.scrollLeft=left;}};
    if(scrollKeys.some(k=>Object.hasOwn(normalize(raw),k)))rebuild();
    const timers=new Map(), onScroll=e=>{
      const el=e.target;
      if (!el.matches?.(target==='preview'?'.rt-chat':viewport) || el.closest(`${preview},${chat}`)!==root || el.closest(excluded)) return;
      if (target==='preview' && el.parentElement!==root) return;
      if (el.hasAttribute(scrolling) && !timers.has(el)) return;
      if (el.getAttribute(scrolling)!==id) el.setAttribute(scrolling,id);win.clearTimeout(timers.get(el));
      timers.set(el,win.setTimeout(()=>{if(el.getAttribute(scrolling)===id) el.removeAttribute(scrolling);timers.delete(el);},700));
    };
    const listen=raw?.scrollVisibility==='scroll';
    if (listen) root.addEventListener('scroll',onScroll,true);
    const dispose=()=>{
      if (attached.get(root)!==dispose) return;
      attached.delete(root);sheet.remove();if(root.getAttribute(owner)===id) root.removeAttribute(owner);if(scrollKeys.some(k=>Object.hasOwn(normalize(raw),k)))rebuild();
      if(listen) root.removeEventListener('scroll',onScroll,true);
      for(const [el,timer] of timers){win.clearTimeout(timer);if(el.getAttribute(scrolling)===id) el.removeAttribute(scrolling);}timers.clear();
    };
    attached.set(root,dispose);return dispose;
  }
  return {ranges, colors, visibility, scrollKeys, normalize, css, apply};
})();
