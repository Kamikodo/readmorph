    // Desktop accepts only these presets. Intermediate percentages belong to Readmorph,
    // not the host setting. A different host size takes precedence over the saved override.
    // The <style> elements this register() created, by id: cleanup removes these, not whatever holds the id by then.
    var ownSheets={};
    // Writes an own <style> only when its text changes (a rewrite re-parses the sheet and restyles the whole page), and tracks it
    // even when an earlier register() left it, so cleanup removes it.
    function ownSheet(doc,id,text){let sheet=doc.getElementById(id);if(!sheet){sheet=doc.createElement('style');sheet.id=id;sheet.textContent=text;doc.head.appendChild(sheet);}else if(sheet.textContent!==text)sheet.textContent=text;ownSheets[id]=sheet;return sheet;}
    const hostSizes=[90,100,110,125,150,175],scaleId=nameOf('chat-scale');
    function localScale(record){return readingOn&&record?.base===hostScale()&&scales.has(record.value)&&!hostSizes.includes(record.value)?record.value:null;}
    const scaleRecord=()=>storage.get('chat-scale',null),readScale=()=>localScale(scaleRecord())??hostScale();
    function displayScale(record){const value=localScale(record),doc=globalThis.document,old=doc?.getElementById(scaleId);
      if(!value){old?.remove();return;}if(!doc?.head)throw Error('scale');
      ownSheet(doc,scaleId,`[data-slot="aui_thread-content"], [data-slot="composer-rich-input"] {--chat-text-scale:${value/100}}`);}
    displayScale(scaleRecord());
    var stopScale=supported?settings.subscribe('chatTextScale',()=>displayScale(scaleRecord())):null;
    function changeScale(store,step,value){
      if(!scales.has(value))throw Error('scale');
      const base=hostScale(),old=scaleRecord(),next=hostSizes.includes(value)?null:{base,value};
      // Register the display inverse first so it runs after SDK and storage compensation.
      step('scale',()=>{},()=>displayScale(old));
      if(old||next)store('chat-scale',next??undefined);
      if(!next&&value!==base){const set=v=>{settings.set('chatTextScale',v);return hostScale()===v;};step('scale',()=>set(value),()=>set(base));}
      displayScale(next);
    }
    const publish = (slot,d,inheritedType) => {
      const data = makeTheme(d,nameOf(slot),true);
      if (!data) throw Error('Cannot register a theme that fails validation.');
      if (inheritedType) data.typography={...inheritedType,...data.typography};
      return ctx.register({id:slot,area:THEMES_AREA,data});
    };
    // The text-role layer of every theme publish() registers (textLayerCSS): one sheet for this register(), on or off, removed by cleanup.
    if(globalThis.document?.head){const sheet=globalThis.document.createElement('style');sheet.id=nameOf('yazi-katmani');sheet.textContent=textLayerCSS(['grafit','a','b'].map(nameOf));ownSheets[sheet.id]=globalThis.document.head.appendChild(sheet);}
    // Hermes' own theme list offers the same Graphite the panel's card applies.
    publish('grafit',preset('Graphite Gray'));
    let applied = !appearanceProtected()&&storage.get('uygulanan',null), removeApplied;
    if(applied){const legacy=storage.get('kayitlar',null);
      // An unmarked older palette cannot be inferred to be built-in from unreadable records.
      applied={...applied,draft:!Object.hasOwn(applied,'builtIn')&&!Array.isArray(legacy)?readDraft(applied.draft):appliedDraft(applied,readRecords(legacy).rows)};}
    if (applied && ['a','b'].includes(applied.slot) && !applyProblem(applied.draft) && applied.draft.family!=='Current') removeApplied = publish(applied.slot,applied.draft,applied.inheritedType);
    else applied = null;

    // Type-only edits must not replace the host theme (or its other plugins' selectors).
    const typeId=nameOf('current-type');
    function displayType(value) {
      const doc=globalThis.document, old=doc?.getElementById(typeId);
      if (!value||!readingOn) {old?.remove();return;}
      if (!doc?.head || typeof value.theme!=='string') return;
      const css=[okumaDuzeni.css(':scope',value.layout,value.explicit||true),boldCSS(':scope.dark',value.bold?.dark),boldCSS(':scope:not(.dark)',value.bold?.light)].filter(Boolean).join('\n');
      if (!css) {old?.remove();return;}
      ownSheet(doc,typeId,`@scope (:root[data-hermes-theme="${CSS.escape(value.theme)}"]) to (${previewRoot}) {\n${css}\n}`);
    }
    // Default Wide column for Hermes themes without saved type edits; Reading Theme themes carry their own width.
    const defaultWidthId=nameOf('default-width');
    function displayDefaultWidth(){
      const doc=globalThis.document;if(!doc?.head)return;const old=doc.getElementById(defaultWidthId);if(!readingOn){old?.remove();return;}
      const skip=currentType?`:not([data-hermes-theme="${CSS.escape(currentType.theme)}"])`:'';
      ownSheet(doc,defaultWidthId,`@scope (:root:not([data-hermes-theme^="okuma-temasi-"])${skip}) to (${previewRoot}) {\n${okumaDuzeni.css(':scope',okumaDuzeni.defaults,{lineWidth:true})}\n}`);
    }
    let currentType=appearanceProtected()?null:withoutRetiredUnified(storage.get('current-type',null));
    if (currentType) displayType(currentType);
    displayDefaultWidth();

    // The command palette is a floating dialog outside the panel. Keep model pickers,
    // embedded command menus, identifiers and keyboard shortcuts in their native styles.
    const paletteId=nameOf('palette-type');
    function displayPalette(){
      const doc=globalThis.document;
      if(!doc?.head)return;
      if(!readingOn){doc.getElementById(paletteId)?.remove();return;}
      const palette=':root[data-shell="portal"] .hermes-floating-surface[role="dialog"] > [cmdk-root]';
      ownSheet(doc,paletteId,`
        ${palette} [cmdk-list] {scroll-padding-block:4px}
        ${palette} [cmdk-item] {font-size:0.8125rem;border-radius:6px;gap:0.5rem;padding-inline:0.5rem}
        ${palette} [cmdk-item] > :is(svg,i)[class~="size-3.5"]:first-child,
        ${palette} > :has(> [cmdk-input]) > svg:first-child {width:0.875rem;height:0.875rem}
        ${palette} [cmdk-item][aria-selected=true] {background-color:var(--portal-nav-fill-selected,var(--portal-surface-floating-hover))}
        @media (hover:hover) and (pointer:fine) {
          ${palette} [cmdk-item] {min-height:calc(1.9375rem - 2 * var(--portal-row-trim,0px))}
        }
        @media (prefers-contrast:more),(forced-colors:active) {
          ${palette} [cmdk-item][aria-selected=true] {outline:2px solid currentColor;outline-offset:-2px}
        }
        ${palette} [cmdk-item] > span[class~="-ml-1"] {font-size:0.75rem}
        ${palette} [cmdk-group-heading] {padding-inline:0.5rem;font-size:0.75rem;letter-spacing:normal;text-transform:none}
      `);
    }
    displayPalette();

    // Sidebar space savers (sidebarV6.extras): a preference of their own, applied when changed. Their sheet is on the page only
    // while a Readmorph look with Customize sidebar is the one applied; cleanup removes it with the other sheets.
    const extrasId=nameOf('sidebar-extras');let sidebarExtras=sidebarV6.extras.normalize(storage.get(sidebarV6.extras.key,null));
    function displayExtras(on){const doc=globalThis.document,old=doc?.getElementById(extrasId),text=on?sidebarV6.extras.css(':root[data-shell="portal"]',sidebarExtras):'';
      if(!text){old?.remove();return;}if(!doc?.head)return;
      ownSheet(doc,extrasId,text);}
    // Stores first (and reads back), then shows: a refused write changes nothing on the page.
    // One switch at a time, on top of what is stored now (another window may have changed the other one since this one loaded).
    function setSidebarExtras(key,on){const v={...sidebarV6.extras.normalize(storage.get(sidebarV6.extras.key,null)),[key]:on===true},record=sidebarV6.extras.stored(v);
      if(record)storage.set(sidebarV6.extras.key,record);else storage.remove(sidebarV6.extras.key);
      if(stableJSON(sidebarV6.extras.stored(sidebarV6.extras.normalize(storage.get(sidebarV6.extras.key,null))))!==stableJSON(record))throw Error(sidebarV6.extras.key);
      sidebarExtras=v;syncUnified();return v;}
    // Only committed preferences follow the theme; editing a draft paints the preview alone.
    const themeRoot=globalThis.document?.documentElement;
    function syncUnified(theme=themeRoot?.dataset?.hermesTheme){
      const active=readingOn&&!appearanceProtected()&&theme&&(applied&&nameOf(applied.slot)===theme?applied.draft:currentType?.theme===theme?currentType:null);
      unifiedChat.apply(active?.unified??{},(active?.readingLayout??active?.layout)?.spacing);
      shell.apply(active?.unified??{});
      displayExtras(!!active&&!!applied&&active===applied.draft&&sidebarV6.normalize(active.unified).on);
    }
    var themeObserver=themeRoot&&typeof MutationObserver==='function'?new MutationObserver(records=>{
      if(records.some(r=>r.attributeName==='data-shell'&&r.oldValue!==themeRoot.getAttribute('data-shell')))displayLayout();
      if(records.some(r=>r.attributeName!=='data-shell'&&r.oldValue!==themeRoot.getAttribute('data-hermes-theme')))syncUnified();
    }):null;
    themeObserver?.observe(themeRoot,{attributes:true,attributeOldValue:true,attributeFilter:['data-hermes-theme','data-shell']});syncUnified();

    // A Hermes theme as the panel's Current family, with this plugin's saved type edits for it.
    function baseDraft(theme,mode){const d=preset('Current',readScale(),mode);
      if(currentType?.theme===theme){d.readingLayout=okumaDuzeni.normalize(currentType.layout);if(currentType.explicit)d.typeLayout=currentType.explicit;else delete d.typeLayout;for(const s of ['light','dark'])if(hex(currentType.bold?.[s]))d[s]={textRoles:{label:currentType.bold[s]}};}return d;}
    // The Desktop theme list has names, not palettes. Keep the host colors with the look that displaced them.
    let lastNative;
    function observeNative(ui){
      if(!ui?.theme?.colors||ui.themeName.startsWith('okuma-temasi-'))return;
      const name=ui.themeName,side=ui.resolvedMode;
      lastNative={...(lastNative?.name===name?lastNative:{}),name,...(ui.theme.darkColors?{dark:ui.theme.darkColors}:{}),[side]:ui.theme.colors};
    }
    function nativeFor(name){return lastNative?.name===name?lastNative:applied?.native?.name===name?applied.native:undefined;}
    // Register each inverse before attempting its step; some hosts silently drop storage writes.
    const absent=Symbol('missing'),pendingStores=new Map(),get=k=>storage.get(k,absent);
    // A refused compensation is not a new baseline. Preserve the old value until a user retry,
    // but never overwrite a value another writer changed in the meantime.
    const priorValue=(k,fallback)=>{const actual=get(k),pending=pendingStores.get(k),v=pending&&stableJSON(actual)===stableJSON(pending.seen)?pending.old:actual;return v===absent?fallback:v;};
    function transaction(run,report,finish){
      const undo=[];
      const step=(key,apply,revert)=>{undo.push([key,revert]);if(apply()===false)throw Error(key);};
      const put=(k,v)=>{if(v===absent)storage.remove(k);else storage.set(k,v);if(stableJSON(get(k))!==stableJSON(v))throw Error(k);};
      for(const [k,{old,seen}] of pendingStores)try{if(stableJSON(get(k))===stableJSON(seen))put(k,old);pendingStores.delete(k);}catch{report([...pendingStores.keys()]);return false;}
      const store=(k,v)=>{const old=get(k);step(k,()=>put(k,v===undefined?absent:v),()=>{if(stableJSON(get(k))!==stableJSON(old))try{put(k,old);}catch(e){pendingStores.set(k,{old,seen:get(k)});throw e;}});};
      function rollback(error){const failed=error?.lookUnconfirmed?['kayitlar']:[];for(const [key,back] of undo.reverse())try{if(back()===false)failed.push(key);}catch{failed.push(key);}
        report(failed);return false;}
      try{run(store,step);return finish?finish().then(()=>true,rollback):true;}catch(e){return rollback(e);}
    }
    const part=k=>uiText(({kayitlar:'Theme records','palette-bank':'Palette bank',duzen:'Layout',uygulanan:'Applied theme',geri:'Restore point','current-type':'Typography','saved-look':'Saved look','custom-colors':'Custom colors','theme registration':'Theme registration',theme:'Theme',scale:'Text scale',mode:'Appearance mode','previous theme':'Previous theme'})[k]??k);
    const failureText=(t,failed)=>failed.length?t('partialSave')+': '+failed.map(k=>`${k} (${part(k)})`).join(', '):t('notSaved');
    function changeType(step,type){const old=currentType,show=v=>{currentType=v;displayType(v);displayDefaultWidth();};step('current-type',()=>show(type),()=>show(old));}
    function changeHost(store,step,ui,curr,goal){
      if(goal.theme!==curr.theme){const select=n=>typeof requestTheme==='function'?requestTheme(n):ui.setTheme(n);step('theme',()=>select(goal.theme),()=>select(curr.theme));}
      if(goal.scale!==curr.scale)changeScale(store,step,goal.scale);
      if(goal.mode!==curr.mode)step('mode',()=>ui.setMode(goal.mode),()=>ui.setMode(curr.mode));
    }
    let lastMode='system';
    // Layout groups: one setting and one rule set for every theme, Hermes' own included.
    const layoutId=nameOf('duzen');let appliedLayout=normalizeLayout(storage.get('duzen',null));
    function displayLayout(){const doc=globalThis.document;if(!doc?.head)return;const old=doc.getElementById(layoutId);if(!readingOn){old?.remove();return;}ownSheet(doc,layoutId,appLayoutCSS(appliedLayout,doc.documentElement?.dataset?.shell==='portal'));}
    displayLayout();
    var detach=[];
    function stopHelpers(){
      let failure;
      for(const stop of detach.splice(0))try{stop();}catch(e){failure??=e;}
      if(failure)throw failure;
    }
    function attachAll(){
      // Keep each disposer as soon as its helper starts, including on a settings restart.
      const doc=globalThis.document;
      try{
        detach.push(attachCompressionMeter(host,ctx));
        detach.push(duzen.attach(doc,text=>host.composer?.insertText?.(null,text) ?? false,()=>appliedLayout,host.state,
          message=>host.notify?.({kind:'error',title:'Readmorph',message})));
        detach.push(tabloKod.attach(doc,()=>appliedLayout));
        detach.push(renkEkleri.attach(doc,()=>!!doc?.documentElement?.dataset?.hermesTheme?.startsWith('okuma-temasi-')));
      }catch(e){stopHelpers();throw e;}
    }
    if(readingOn)attachAll();
    // The page helpers read the Layout switches below; a save that changes one of them starts the helpers afresh.
    const scanKeys=['smallImages','roundedRoomy','messageBubble','tableCopy','wideTables'];
    function restartHelpers(was,now){if(!readingOn||!scanKeys.some(k=>Boolean(was?.[k])!==Boolean(now?.[k])))return;stopHelpers();attachAll();}
    // Every page effect follows readingOn: the style sheets come back from what is stored, the DOM helpers start again.
    function setEffects(on,theme){readingOn=on;if(!on)stopFirst();displayScale(scaleRecord());displayType(currentType);displayDefaultWidth();displayPalette();displayLayout();stopHelpers();if(on)attachAll();syncUnified(theme);}
    // A fresh install starts on Calm. Hermes may not have painted its own theme yet, so wait for it: that name is what Restore returns to.
    const firstFamily=()=>!appearanceProtected()&&firstRunFamily(k=>storage.get(k,null));
    let firstStopped=false,cancelFirst;
    var stopFirst=()=>{firstStopped=true;cancelFirst?.();};
    function storageChanged(){if(readingOn&&appearanceProtected())setEffects(false);}
    globalThis.window?.addEventListener('storage',storageChanged);
    if(!applied&&typeof requestTheme==='function'&&firstFamily()){
      const later=(fn,ms)=>{if(ctx.setTimeout){const cancel=ctx.setTimeout(fn,ms);cancelFirst=typeof cancel==='function'?cancel:null;}
        else{const id=globalThis.setTimeout?.(fn,ms);cancelFirst=()=>globalThis.clearTimeout?.(id);}};
      // Once the root exists only its theme attribute matters. Old hosts without observers keep one cancellable timer.
      const waitChange=fn=>{const root=globalThis.document?.documentElement;
        if(!root||typeof MutationObserver!=='function'){later(fn,1000);return;}
        const observer=new MutationObserver(()=>{observer.disconnect();fn();});
        observer.observe(root,{attributes:true,attributeFilter:['data-hermes-theme']});cancelFirst=()=>observer.disconnect();};
      const themeNow=()=>globalThis.document?.documentElement?.dataset?.hermesTheme;
      let refusals=0;
      const start=()=>{if(firstStopped||!readingOn||applied)return;
        const family=firstFamily(),theme=themeNow();if(!family)return;if(!theme){waitChange(start);return;}
        const size=readScale(),scale=scales.has(size)?size:100,mode=lastMode,before={theme,mode,scale},last={...before,theme:nameOf('a')};
        const entry={slot:'a',draft:preset(family,scale,mode),builtIn:true,native:nativeFor(theme)},ledger={before,last};
        // Only a fresh store reaches this point. Verify both records before requesting a visible change.
        const matches=(key,value)=>JSON.stringify(storage.get(key,null))===JSON.stringify(value);
        let remove,accepted=false;
        try{storage.set('geri',ledger);if(!matches('geri',ledger))return;
          storage.set('uygulanan',entry);if(!matches('uygulanan',entry))return;
          remove=publish('a',entry.draft);accepted=requestTheme(last.theme);
        }catch{return;}finally{if(!accepted){remove?.();if(!appearanceProtected()){if(matches('uygulanan',entry))storage.remove('uygulanan');if(matches('geri',ledger))storage.remove('geri');}}}
        if(!accepted){if(++refusals<=40)later(start,250);return;}applied=entry;removeApplied=remove;
        // Desktop accepts the request before React paints it. Do not announce a look that never appeared.
        const confirm=()=>{if(firstStopped||!readingOn||applied!==entry)return;
          if(themeNow()!==last.theme){if(themeNow()===before.theme)waitChange(confirm);return;}
          if(matches('geri',ledger)&&matches('uygulanan',entry))try{host.notify?.({kind:'info',placement:'default',title:'Readmorph',message:uiText('{0} theme applied. To undo, open Settings ▸ Plugins ▸ Readmorph and press Restore defaults.',themeLabel(family))});}catch{}};
        confirm();};
      later(start,300);}
    // Unsaved edits per saved theme; session only, stored records stay as they are until Save.
    const lookDrafts=new Map();
    // Themes that left the list (Pastel, Moss) and were open in this session: each keeps its own card. Nothing is stored for it.
    const seenRetired=new Set();
    var mainScroll=0,deleteTimer,undoTimer,savedTimer,customColors=storage.get('custom-colors',null);
    if(customColors&&(!familyNames.includes(customColors.family)||shapeProblem({...graphite(),family:customColors.family,light:customColors.light,dark:customColors.dark})))customColors=null;
    // A stored Hermes base that is not a full pair of palettes is dropped, as a damaged Custom record is above.
    if(customColors?.hermesBase!=null&&shapeProblem({...graphite(),family:customColors.family,light:customColors.hermesBase.light,dark:customColors.hermesBase.dark}))customColors={...customColors,hermesBase:null};

    // Store only palette differences; older hosts still read the complete applied and named records.
    const readPaletteBank=()=>Object.fromEntries(Object.entries(storage.get('palette-bank',{})??{}).filter(([f,p])=>themeNames.includes(f)&&p?.light&&p?.dark&&!shapeProblem({...preset(f),light:p.light,dark:p.dark})));
