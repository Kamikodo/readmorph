    // Desktop accepts only these presets. Intermediate percentages belong to Readmorph,
    // not the host setting. A different host size takes precedence over the saved override.
    const hostSizes=[90,100,110,125,150,175],scaleId=nameOf('chat-scale');
    function localScale(record){return readingOn&&record?.base===hostScale()&&scales.includes(record.value)&&!hostSizes.includes(record.value)?record.value:null;}
    const scaleRecord=()=>ctx.storage.get('chat-scale',null),readScale=()=>localScale(scaleRecord())??hostScale();
    function displayScale(record){const value=localScale(record),doc=globalThis.document,old=doc?.getElementById(scaleId);
      if(!value){old?.remove();return;}if(!doc?.head)throw Error('scale');
      const sheet=old??doc.createElement('style');sheet.id=scaleId;
      sheet.textContent=`[data-slot="aui_thread-content"], [data-slot="composer-rich-input"] {--chat-text-scale:${value/100}}`;
      if(!old)doc.head.appendChild(sheet);}
    displayScale(scaleRecord());
    const stopScale=supported?settings.subscribe('chatTextScale',()=>displayScale(scaleRecord())):null;
    function changeScale(store,step,value){
      if(!scales.includes(value))throw Error('scale');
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
    // Hermes' own theme list offers the same Graphite the panel's card applies.
    publish('grafit',preset('Graphite Gray'));
    let applied = ctx.storage.get('uygulanan',null), removeApplied;
    if(applied){const legacy=ctx.storage.get('kayitlar',null);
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
      const sheet=old || doc.createElement('style');sheet.id=typeId;
      sheet.textContent=`@scope (:root[data-hermes-theme="${CSS.escape(value.theme)}"]) to (${previewRoot}) {\n${css}\n}`;
      if (!old) doc.head.appendChild(sheet);
    }
    // Default Wide column for Hermes themes without saved type edits; Reading Theme themes carry their own width.
    const defaultWidthId=nameOf('default-width');
    function displayDefaultWidth(){
      const doc=globalThis.document;if(!doc?.head)return;const old=doc.getElementById(defaultWidthId);if(!readingOn){old?.remove();return;}const sheet=old||doc.createElement('style');sheet.id=defaultWidthId;
      const skip=currentType?`:not([data-hermes-theme="${CSS.escape(currentType.theme)}"])`:'';
      sheet.textContent=`@scope (:root:not([data-hermes-theme^="okuma-temasi-"])${skip}) to (${previewRoot}) {\n${okumaDuzeni.css(':scope',okumaDuzeni.defaults,{lineWidth:true})}\n}`;
      if(!old)doc.head.appendChild(sheet);
    }
    let currentType=ctx.storage.get('current-type',null);
    if (currentType) displayType(currentType);
    displayDefaultWidth();

    // Hermes' storage drops a failed write without an error, so Save reads each write back.
    let lostWrite=false;const write=(k,v)=>{ctx.storage.set(k,v);if(JSON.stringify(ctx.storage.get(k,null))!==JSON.stringify(v))lostWrite=true;};
    // Shared by the panel's Save, the ⌘K rows and the "Aa" menu, so a look is applied and stored one way only.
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
    const absent=Symbol('missing'),pendingStores=new Map(),get=k=>ctx.storage.get(k,absent);
    // A refused compensation is not a new baseline. Preserve the old value until a user retry,
    // but never overwrite a value another writer changed in the meantime.
    const priorValue=(k,fallback)=>{const actual=get(k),pending=pendingStores.get(k),v=pending&&stableJSON(actual)===stableJSON(pending.seen)?pending.old:actual;return v===absent?fallback:v;};
    function transaction(run,report,finish){
      const undo=[];
      const step=(key,apply,revert)=>{undo.push([key,revert]);if(apply()===false)throw Error(key);};
      const put=(k,v)=>{if(v===absent)ctx.storage.remove(k);else ctx.storage.set(k,v);if(stableJSON(get(k))!==stableJSON(v))throw Error(k);};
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
    // ⌘K and "Aa" save at once, with no draft: a new built-in family, or layout keys of the look on screen (Reading Theme or Hermes' own).
    function quickApply(ui,{family,layout={}},report){
      if(!supported||!readingOn){report([]);return false;}
      const curr={theme:ui.themeName,mode:ui.mode,scale:readScale()},ours=!!applied&&curr.theme===nameOf(applied.slot);
      let d=ours?{...applied.draft}:baseDraft(curr.theme,curr.mode);
      if(family){const {typeLayout,...rest}=d,p=readPaletteBank()[family]??preset(family);d={...rest,family,light:p.light,dark:p.dark};}
      d={...d,readingLayout:{...d.readingLayout,...layout},mode:curr.mode,scale:curr.scale};
      if(d.family==='Current')return transaction((store,step)=>{
        for(const k of Object.keys(layout))if(layoutFlags[k])d.typeLayout={...d.typeLayout,[layoutFlags[k]]:true};
        const bold=Object.fromEntries(['light','dark'].filter(s=>d[s]).map(s=>[s,d[s].textRoles?.label]));
        const type=okumaDuzeni.css(':scope',d.readingLayout,d.typeLayout||true)||Object.keys(bold).length?{theme:curr.theme,layout:d.readingLayout,bold,...(d.typeLayout?{explicit:d.typeLayout}:{})}:null;
        if(type&&!globalThis.document?.head)throw Error('current-type');store('current-type',type??undefined);changeType(step,type);
      },report);
      if(shapeProblem(d)||applyProblem(d)){report([]);return false;}
      const ledger=priorValue('geri',null),target={...curr,...restorable(curr,ledger,ui.availableThemes.map(t=>t.name))};
      const slot=applied?.slot==='a'?'b':'a',goal={...curr,theme:nameOf(slot)},inheritedType=ui.availableThemes.find(t=>t.name===target.theme)?.typography??(ours?applied.inheritedType:undefined);
      const entry={slot,draft:d,inheritedType,native:nativeFor(target.theme),builtIn:family?samePalette(d,preset(family)):applied.builtIn};let remove;
      const ok=transaction((store,step)=>{store('geri',{before:{...curr,...restorable(curr,ledger)},last:goal});store('uygulanan',entry);
        if(currentType)store('current-type',undefined);
        if(ctx.storage.get('saved-look',null))store('saved-look',undefined);
        step('theme registration',()=>{remove=publish(slot,d,inheritedType);},()=>remove?.());changeHost(store,step,ui,curr,goal);
        if(currentType)changeType(step,null);
        if(removeApplied)step('previous theme',()=>removeApplied(),()=>{removeApplied=publish(applied.slot,applied.draft,applied.inheritedType);});
      },report);
      if(ok){applied=entry;removeApplied=remove;}return ok;
    }
    // The last Hermes appearance a mounted "Aa" menu or panel saw; ⌘K rows have no component to read it from.
    // shortcut: while neither is mounted (another overlay is open) the mode is the last one seen; use a host store if Hermes exports one.
    let live=null,mounted=0,pageOpen=0,panelQuick=null;
    const useLive=ui=>{live=ui;observeNative(ui);useEffect(()=>{mounted++;return ()=>{mounted--;};},[]);};
    const liveUi=()=>live&&{...live,themeName:mounted?live.themeName:globalThis.document?.documentElement?.dataset?.hermesTheme??live.themeName,setTheme:n=>typeof requestTheme==='function'?requestTheme(n):live.setTheme(n)};
    // Layout groups: one setting and one rule set for every theme, Hermes' own included.
    const layoutId=nameOf('duzen');let appliedLayout=normalizeLayout(ctx.storage.get('duzen',null));
    function displayLayout(){const doc=globalThis.document;if(!doc?.head)return;const old=doc.getElementById(layoutId);if(!readingOn){old?.remove();return;}const sheet=old||doc.createElement('style');sheet.id=layoutId;sheet.textContent=appLayoutCSS(appliedLayout);if(!old)doc.head.appendChild(sheet);}
    displayLayout();
    const attachAll=()=>[duzen.attach(globalThis.document,text=>host.composer?.insertText?.(null,text)),tabloKod.attach(globalThis.document),renkEkleri.attach(globalThis.document,()=>!!globalThis.document?.documentElement?.dataset?.hermesTheme?.startsWith('okuma-temasi-'))];
    let detach=readingOn?attachAll():[];
    // Every page effect follows readingOn: the style sheets come back from what is stored, the DOM helpers start again.
    function setEffects(on){readingOn=on;if(!on)stopFirst();displayScale(scaleRecord());displayType(currentType);displayDefaultWidth();displayLayout();for(const stop of detach.splice(0))stop();if(on)detach=attachAll();}
    // A fresh install starts on Calm. Hermes may not have painted its own theme yet, so wait for it: that name is what Restore returns to.
    const firstFamily=()=>firstRunFamily(k=>ctx.storage.get(k,null));
    let firstStopped=false,cancelFirst;
    const stopFirst=()=>{firstStopped=true;cancelFirst?.();};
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
        const size=readScale(),scale=scales.includes(size)?size:100,mode=live?.mode??'system',before={theme,mode,scale},last={...before,theme:nameOf('a')};
        const entry={slot:'a',draft:preset(family,scale,mode),builtIn:true,native:nativeFor(theme)},ledger={before,last};
        // Only a fresh store reaches this point. Verify both records before requesting a visible change.
        const matches=(key,value)=>JSON.stringify(ctx.storage.get(key,null))===JSON.stringify(value);
        let remove,accepted=false;
        try{ctx.storage.set('geri',ledger);if(!matches('geri',ledger))return;
          ctx.storage.set('uygulanan',entry);if(!matches('uygulanan',entry))return;
          remove=publish('a',entry.draft);accepted=requestTheme(last.theme);
        }finally{if(!accepted){remove?.();if(matches('uygulanan',entry))ctx.storage.remove('uygulanan');if(matches('geri',ledger))ctx.storage.remove('geri');}}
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
    let mainScroll=0,deleteTimer,undoTimer,savedTimer,customColors=ctx.storage.get('custom-colors',null);
    if(customColors&&(!familyNames.includes(customColors.family)||shapeProblem({...graphite(),family:customColors.family,light:customColors.light,dark:customColors.dark})))customColors=null;
    // A stored Hermes base that is not a full pair of palettes is dropped, as a damaged Custom record is above.
    if(customColors?.hermesBase!=null&&shapeProblem({...graphite(),family:customColors.family,light:customColors.hermesBase.light,dark:customColors.hermesBase.dark}))customColors={...customColors,hermesBase:null};

    // Store only palette differences; older hosts still read the complete applied and named records.
    const readPaletteBank=()=>Object.fromEntries(Object.entries(ctx.storage.get('palette-bank',{})??{}).filter(([f,p])=>themeNames.includes(f)&&p?.light&&p?.dark&&!shapeProblem({...preset(f),light:p.light,dark:p.dark})));
