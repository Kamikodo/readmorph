// The live meter is authoritative. Use retained local summaries only when Hermes
// omits the count. No transcript scan, polling, or observers on streamed text.
function attachCompressionMeter(host,ctx){
  const state=host?.state,doc=globalThis.document;
  if(!doc?.head||!state?.focusedStoredSessionId?.get||!state.focusedUsage?.get||!ctx?.rest)return ()=>{};
  const stops=[];
  let key,style,timer,serial=0,closed=false,lastUsed;
  const clear=()=>{style?.remove();style=null;};
  function paint(count){
    if(!Number.isSafeInteger(count)||count<1){clear();return;}
    const prefix=panelLocale()==='tr'?'Sıkıştırma':'Compressions';
    const root=':root[data-shell="portal"]';
    const css=`${root} [data-status-item="context-usage"] > button:has(> span + span):not(:has(> span > span))::after {
      content:"${count}"; padding-inline-start:15px; flex:none; font-size:11px; font-variant-numeric:tabular-nums;
      background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23909090' stroke-width='1.3' stroke-linejoin='round'%3E%3Cpath d='M1 5 8 1.5 15 5 8 8.5ZM1 8l7 3.5L15 8M1 11l7 3.5 7-3.5'/%3E%3C/svg%3E") left center/12px 12px no-repeat;
    }
    ${root} [data-slot="context-usage-panel"] > p:has(> span:only-child)::after {
      content:"${prefix}: ${count}"; color:var(--muted-foreground,inherit); font-variant-numeric:tabular-nums;
    }`;
    if(!style){style=doc.createElement('style');style.id='okuma-temasi-compressions';doc.head.appendChild(style);}
    if(style.textContent!==css)style.textContent=css;
  }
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
  return ()=>{closed=true;clearTimeout(timer);clear();doc.removeEventListener('click',refresh,true);for(const stop of stops)stop?.();};
}
