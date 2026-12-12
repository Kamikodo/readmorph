// The live meter is authoritative. Use retained local summaries only when Hermes
// omits the count. No transcript scan, polling, or observers on streamed text.
function attachCompressionMeter(host,ctx){
  const state=host?.state,doc=globalThis.document;
  if(!doc?.head||!state?.focusedStoredSessionId?.get||!state.focusedUsage?.get||!ctx?.rest)return ()=>{};
  const stops=[];
  let key,timer,serial=0,closed=false,lastUsed,localCount,button,hint;
  const style=doc.createElement('style');
  style.id='okuma-temasi-compressions';
  const root=':root[data-shell="portal"]';
  const chip='[data-status-item="context-usage"] > button';
  const detail=chip+' > span + span';
  const tr=panelLocale()==='tr';
  // A no-op animation notifies us when Hermes mounts a new chip. Observe only
  // that button, including breakdown updates independent of focusedUsage.
  style.textContent=`
    @keyframes rmMeterMount {from {} to {}}
    ${root} ${chip} {animation:rmMeterMount 1ms}
    ${root} ${chip}[data-rm-meter] {gap:8px}
    ${root} ${detail}[data-rm-percent] {
      display:inline-flex;align-items:center;gap:0;font-size:0!important;color:inherit;
    }
    ${root} ${detail}[data-rm-percent] > span {
      position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;
    }
    ${root} ${detail}[data-rm-percent]::before {
      content:"";width:clamp(28px,6vw,64px);height:4px;border-radius:4px;
      background:linear-gradient(to right,var(--rm-fill) var(--rm-used),transparent var(--rm-used)),color-mix(in srgb,currentColor 21%,transparent);
    }
    ${root} ${detail}[data-rm-percent]::after {
      content:attr(data-rm-percent) / "";margin-inline-start:8px;font-size:11px;
    }
    ${root} ${chip}[data-rm-count]::after {
      content:"×" attr(data-rm-count);padding-inline-start:16px;flex:none;font-size:11px;font-variant-numeric:tabular-nums;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23909090' stroke-width='1.3' stroke-linejoin='round'%3E%3Cpath d='M1 5 8 1.5 15 5 8 8.5ZM1 8l7 3.5L15 8M1 11l7 3.5 7-3.5'/%3E%3C/svg%3E") left center/12px 12px no-repeat;
    }
    ${root} ${chip}[data-rm-count]:has(> span + span > span)::after {
      content:"×" attr(data-rm-count) / "";
    }`;
  doc.head.appendChild(style);
  const panel=doc.createElement('style');
  doc.head.appendChild(panel);
  function reset(b){
    if(!b)return;
    if(hint&&b.title===hint)b.removeAttribute('title');
    hint=null;
    b.removeAttribute('data-rm-meter');
    b.removeAttribute('data-rm-count');
    for(const el of b.querySelectorAll('[data-rm-percent]')){
      el.removeAttribute('data-rm-percent');
      el.style.removeProperty('--rm-used');
      el.style.removeProperty('--rm-fill');
    }
  }
  function render(){
    if(!button)return;
    const el=button.querySelector(':scope > span + span');
    const group=el?.firstElementChild;
    const match=/^\[[█░]+\] (~?)(\d{1,3})%$/.exec((group||el)?.firstChild?.nodeValue||'');
    if(!match||+match[2]>100){reset(button);return;}
    const pct=+match[2];
    button.dataset.rmMeter='';
    el.dataset.rmPercent=match[1]+pct+'%';
    el.style.setProperty('--rm-used',pct+'%');
    el.style.setProperty('--rm-fill',pct>=90?'#ee8282':pct>=70?'#edb867':'#9fbeeb');
    const count=group?Number(group.lastElementChild?.textContent):localCount;
    if(hint&&button.title===hint)button.removeAttribute('title');
    hint=null;
    if(Number.isSafeInteger(count)&&count>0){
      button.dataset.rmCount=String(count);
      if(!button.title){
        hint=tr?count+' sıkıştırma':count+(count===1?' compression':' compressions');
        button.title=hint;
      }
    }else button.removeAttribute('data-rm-count');
  }
  const observer=new MutationObserver(render);
  function bind(b){
    if(b===button)return;
    observer.disconnect();reset(button);button=b;
    if(button){observer.observe(button,{childList:true,characterData:true,subtree:true});render();}
  }
  function mounted(e){if(e.animationName==='rmMeterMount'&&e.target.matches(chip))bind(e.target);}
  doc.addEventListener('animationstart',mounted);
  bind(doc.querySelector(chip));
  function paint(count){
    localCount=Number.isSafeInteger(count)&&count>0?count:null;
    panel.textContent=localCount?`${root} [data-slot="context-usage-panel"] > p:has(> span:only-child)::after {
      content:"${tr?'Sıkıştırma':'Compressions'}: ${count}";color:var(--muted-foreground,inherit);font-variant-numeric:tabular-nums;
    }`:'';
    render();
  }
  function clear(){paint(null);}
  function target(){
    const id=state.focusedStoredSessionId.get(),owner=state.focusedSessionOwner?.get?.();
    const connection=state.connectionId?.get?.()||'local',profile=state.profile?.get?.()||'default';
    if(!id||!owner||owner.profile!==profile||owner.connectionId!==connection||
       connection!=='local'||state.focusedUsage.get()?.compressions!=null)return null;
    return {id,key:JSON.stringify([profile,id,state.focusedSessionId?.get?.()])};
  }
  function sync(force=false){
    if(closed)return;
    const next=target(),used=state.focusedUsage.get()?.context_used;
    const changed=next?.key!==key,shrank=used!=null&&lastUsed!=null&&used<lastUsed;
    lastUsed=used;
    if(!changed&&!force&&!shrank)return;
    if(changed){clear();key=next?.key;}
    clearTimeout(timer);
    const ticket=++serial;
    if(!next)return;
    timer=setTimeout(async()=>{
      try{
        if(closed||ticket!==serial||target()?.key!==next.key)return;
        const data=await ctx.rest('/compression-count',{method:'POST',body:{session_id:next.id},timeoutMs:3000});
        if(!closed&&ticket===serial&&target()?.key===next.key)paint(data?.count);
      }catch{} // Older or unavailable profile backend: keep Hermes' own display.
    },180);
  }
  const refresh=e=>{if(e.target?.closest?.('[data-status-item="context-usage"]'))sync(true);};
  for(const name of ['focusedStoredSessionId','focusedSessionId','focusedSessionOwner','profile','connectionId','focusedUsage']){
    const atom=state[name];
    if(atom?.listen)stops.push(atom.listen(()=>sync()));
  }
  doc.addEventListener('click',refresh,true);
  sync();
  return ()=>{closed=true;clearTimeout(timer);bind(null);style.remove();panel.remove();doc.removeEventListener('animationstart',mounted);doc.removeEventListener('click',refresh,true);for(const stop of stops)stop?.();};
}
