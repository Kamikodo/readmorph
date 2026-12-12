      const t=useShortText('okuma-temasi');
      const [short,showShortState]=useState({enabled:null,busy:true,error:null});
      useEffect(()=>{shortListeners.add(showShortState);if(shortState.busy)showShortState(shortState);else void syncShort();return ()=>shortListeners.delete(showShortState);},[]);
      const appearance = useTheme();observeNative(appearance);lastMode=appearance.mode;
      const [,setScale] = useState(readScale);
      const scale=readScale();
      const [editedScale,setEditedScale]=useState(null);
      const nativeSaved=(theme,mode)=>({...baseDraft(theme,mode),...(currentType?.theme===theme&&currentType.unified?{unified:currentType.unified}:{})});
      const initial = () => applied && appearance.themeName===nameOf(applied.slot)
        ? {...applied.draft,scale:readScale(),mode:appearance.mode} : nativeSaved(appearance.themeName,appearance.mode);
      const [draft,set] = useState(initial),[bank,setBank]=useState(readPaletteBank);
      const [fontEdit,setFontEdit]=useState(null),[fontDraft,setFontDraft]=useState(''),[armed,setArmed]=useState(null),[undo,setUndo]=useState(null),[hermesBase,setHermesBase]=useState(null),[pinCustom,setPinCustom]=useState(false);
      const [colorKey,setColorKey]=useState(null),[pickState,setPickState]=useState(null),[hexDraft,setHexDraft]=useState(null);
      const [naming,setNaming]=useState(false),[sideFlash,setSideFlash]=useState(0);
      const [tab,setTab]=useState('Themes'),[layoutDraft,setLayoutDraft]=useState(appliedLayout),[orphan,setOrphan]=useState(null);
      const [editedType,setEditedType]=useState(false),[editedMode,setEditedMode]=useState(false);
      const [folds,setFolds]=useState({}),[colorFormat,setColorFormat]=useState('HEX'),[opacityDraft,setOpacityDraft]=useState(null),[previousColor,setPreviousColor]=useState('');
      const fold=(name,...children)=>h('details',{key:name,className:'rt-fold',open:!!folds[name]},h('summary',{onClick:e=>{e.preventDefault();setFolds(f=>({...f,[name]:!f[name]}));}},name,name==='Fonts'?h('small',{},'Body & code'):name==='Colors'?h('small',{},'15 roles'):null),...children);
      const [notice,say] = useState('');
      // Sidebar space savers: applied and stored when switched, apart from the draft (Save and Discard do not touch them).
      const [extras,showExtras]=useState(sidebarExtras);
      const changeExtras=(key,on)=>{try{showExtras(setSidebarExtras(key,on));say('');}catch{say('Not saved');}};
      // "Saved" leaves the status line after 1.5 seconds; any notice that came after it stays.
      const saySaved=()=>{say('Saved');globalThis.clearTimeout?.(savedTimer);savedTimer=globalThis.setTimeout?.(()=>say(n=>n==='Saved'?'':n),1500);};
      const [title,setTitle]=useState(''),[fallback,setFallback]=useState('');
      const [store,setStore]=useState(()=>({...readRecords([]),loading:true})),[saving,setSaving]=useState(false);
      const showRecords=showLookSnapshot;
      const findLook=(d,rows=store.rows)=>{const identity=storage.get('saved-look',null);
        if(typeof identity?.id==='string'&&identity.theme===appearance.themeName){const hits=rows.filter(r=>r.id===identity.id);return hits.length===1?hits[0].name:null;}
        const hits=rows.filter(r=>lookState(r.draft)===lookState(d));return hits.length===1?hits[0].name:null;};
      const [activeLook,setActiveLook]=useState(()=>findLook(draft));
      useEffect(()=>{let live=true;lookStore.read().then(s=>{if(live){const records=showRecords(s);setStore(records);setActiveLook(findLook(draft,records.rows));}},()=>{if(live)setStore({...readRecords([]),unavailable:true});});return ()=>{live=false;};},[]);
      const now=()=>({theme:appearance.themeName,mode:appearance.mode,scale:readScale()});
      // New never overwrites: a taken name becomes "Name (2)". Damaged rows stay in storage untouched.
      function createLook(){if(naming?.conflict){renameConflict(naming.conflict);return;}commitLook(null,true);}
      function restoreState(){const ledger=priorValue('geri',null),curr=now(),names=appearance.availableThemes.map(t=>t.name);
        return {ledger,curr,target:{...curr,...restorable(curr,ledger,names)},missing:!!ledger&&ledger.last?.theme===curr.theme&&!names.includes(ledger.before?.theme)};}
      const {ledger,target}=restoreState();
      const baseline=appearance.availableThemes.find(t=>t.name===target.theme);
      function restoreOwned({ledger,curr,target,missing}){
        if(!transaction((store,step)=>{
          if(ledger)store('geri',undefined);
          if(currentType)store('current-type',undefined);
          changeHost(store,step,appearance,curr,target);
          if(currentType)changeType(step,null);
        },reportFailure))return false;
        syncUnified(target.theme);setFallback(missing?'select':'');say(missing?'Your previous theme is no longer available. Choose another from the list.':'');return true;
      }
      // On/Off acts at once, apart from the draft and Save. Off: Hermes gets its own theme, mode and size back and every page rule goes; nothing stored is deleted.
      // On picks up where Off left: geri.off marks that Off took the applied look off the screen, so only then does On put it back.
      const [,redrawReading]=useState(0),readingEnabled=readingOn;
      function toggleReading(){return lockedAppearance(()=>{
        const previous=readingOn,on=!previous,curr=now(),ledger=storage.get('geri',null),slot=applied?nameOf(applied.slot):null,ownTheme=t=>t.startsWith('okuma-temasi-');let next=curr,newLedger;
        if(on&&ledger?.off&&slot&&appearanceOK(ledger.last)){next={theme:slot,mode:ledger.last.mode,scale:ledger.last.scale};
          // What Hermes shows now is what the next Off or Restore returns to: the user may have changed it while Off.
          newLedger={before:appearanceOK(curr)&&!ownTheme(curr.theme)?curr:ledger.before,last:next};}
        else if(!on&&ledger&&slot&&curr.theme===slot&&curr.theme===ledger.last?.theme){next={...curr,...restorable(curr,ledger,appearance.availableThemes.map(t=>t.name))};newLedger={...ledger,off:true};}
        if(!transaction((put,step)=>{if(newLedger)put('geri',newLedger);put('etkin',on);step('etkin',()=>setEffects(on,next.theme),()=>setEffects(previous,curr.theme));changeHost(put,step,appearance,curr,supported?next:{...next,scale:curr.scale});},reportFailure))return;
        // Off with one of this plugin's themes still on screen (no earlier Hermes theme known, or it is gone): the user picks a Hermes theme.
        const stuck=!on&&ownTheme(next.theme);setFallback(stuck?'select':'');
        // An untouched draft follows the look now on screen; edits stay for Save.
        if(!dirty){const d=next.theme===slot?{...applied.draft,mode:next.mode,scale:next.scale}:nativeSaved(next.theme,next.mode);set(d);setEditedType(false);setEditedMode(false);setEditedScale(null);setActiveLook(findLook(d));setHermesBase(null);setPinCustom(false);}
        say(stuck?'Your previous theme is no longer available. Choose another from the list.':'');redrawReading(n=>n+1);
      });}
      // Save would bring the look back while Off; the words match the status line's alert rule (cannot).
      const offSave=()=>{if(readingOn)return false;say('Readmorph is off, so Save cannot apply changes. Turn it on first.');return true;};

      useEffect(()=>supported ? settings.subscribe('chatTextScale',setScale) : undefined,[]);
      // Size the work area to the settings scroller so the page never scrolls outside: the preview and the settings column each scroll on their own.
      useEffect(()=>{
        const doc=globalThis.document,panel=doc?.querySelector?.('.rt-panel');if(!panel||typeof ResizeObserver!=='function')return;
        let scroller=panel.parentElement;while(scroller&&scroller!==doc.body&&!/auto|scroll/.test(getComputedStyle(scroller).overflowY))scroller=scroller.parentElement;
        if(!scroller||scroller===doc.body)return;
        // The settings scrollport ends above the window bottom. Measure from the unscrolled top of the work area (header and tabs above it may wrap), leaving 16px below.
        const fit=()=>{const work=panel.querySelector(':scope > .rt-work');if(!work)return;
          const origin=work.getBoundingClientRect().top+scroller.scrollTop;
          const bottom=scroller.getBoundingClientRect().top+scroller.clientTop+scroller.clientHeight;
          const height=Math.max(240,Math.floor(bottom-origin)-16)+'px';
          if(panel.style.getPropertyValue('--rt-work-h')!==height)panel.style.setProperty('--rt-work-h',height);};
        fit();const watch=new ResizeObserver(fit);watch.observe(scroller);watch.observe(panel);
        return ()=>watch.disconnect();
      },[]);
      const change = (k,v) => {if(k==='unified'){try{v=normalizeUnified(v);}catch{say('Not saved');return;}}
        set(d=>{const next={...d,[k]:v};if(k==='unified'&&!Object.keys(v).length)delete next.unified;return next;});say('');};
      const family = draft.family || 'Graphite', current=family==='Current';
      const withCurrent=(b)=>{if(!themeNames.includes(family)||activeLook||hermesBase)return b;const n={...b};if(samePalette(draft,preset(family)))delete n[family];else n[family]={light:draft.light,dark:draft.dark};return n;};
      const rememberPalette=()=>{const n=withCurrent(bank);setBank(n);return n;};
      const resetPalette = f => {const {light,dark}=rememberPalette()[f]??preset(f);set(d=>{const {typeLayout,...rest}=d;return {...rest,family:f,light,dark,...(f==='Clarity'?{readingLayout:okumaDuzeni.normalize({...rest.readingLayout,...clarityReading})}:{})};});setHermesBase(null);setPinCustom(false);setActiveLook(null);say('');};
      const changeLayout=(k,v)=>{setEditedType(true);say('');set(d=>{const next={...d,readingLayout:{...d.readingLayout,[k]:v}};if(d.family==='Current'&&layoutFlags[k])next.typeLayout={...d.typeLayout,[layoutFlags[k]]:true};return next;});};
      const percent=editedScale??scale;
      const mode=current?target.mode:editedMode?draft.mode:appearance.mode;
      const nativeMode=target.mode==='system'?(appearance.mode==='system'?appearance.resolvedMode:globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):target.mode;
      const side=current?nativeMode:(mode==='system'?appearance.resolvedMode:mode);
      const tokensFor=s=>nativeFor(target.theme)?.[s]??(baseline?.colors?(s==='dark'?{...baseline.colors,...baseline.darkColors}:baseline.colors):undefined);
      const liveColors=tokensFor(side);
      const previewColor=(selector,property)=>{const node=root?.querySelector(`#rt-preview:not([data-rt-saved]) ${selector}`);return node?cssHex(globalThis.getComputedStyle(node)[property]):null;};
      const currentInks=current?Object.fromEntries(['light','dark'].filter(s=>draft[s]).map(s=>[s,draft[s].textRoles?.label])):{};
      const surfacesFor=s=>{const tokens=tokensFor(s);if(!hex(tokens?.background)||!hex(tokens?.card)||globalThis.document?.documentElement?.hasAttribute('data-hermes-glass'))return [];
        return [chatGround({bg:tokens.background}),codeCardBg({bg:tokens.background,surface:tokens.card})];};
      const shapeBad=!!shapeProblem(draft);
      const hardToRead=shapeBad?[]:current?Object.entries(currentInks).filter(([s,c])=>hex(c)&&surfacesFor(s).some(bg=>contrast(c,bg)<4.5)).map(([s])=>s+':label')
        :['light','dark'].flatMap(s=>[...new Set(Array.from(repairChecks(draft,s,layoutDraft).values(),c=>s+':'+c.edit))]);
      const entryProblem=pickerDraftProblem(colorKey,hexDraft,opacityDraft);
      const appearanceUnsafe=appearanceProtected();
      const blocker=appearanceUnsafe?(uiText('Themes')==='Temalar'?'Görünüm kaydı okunamıyor veya başka bir pencerede değişti. Kayıt korunuyor.':'Appearance data is unreadable or changed in another window. The record is protected.'):entryProblem?uiText(entryProblem):!scales.includes(percent)?uiText('Text size (%): choose {0}.',scales.join(', ')):shapeProblem(draft,false,uiText);
      // A keyboard Save disables its own button and the panel is inert until the write settles, so the effect hands focus on once the panel is usable.
      // The browser can still report the disabled Save as active for a frame; it is released first so the hand-off sees focus as nowhere.
      const [handoff,setHandoff]=useState(null);
      useEffect(()=>{if(handoff&&!saving&&!store.loading){setHandoff(null);const a=document.activeElement;if(a?.matches(':disabled'))a.blur();refocus(handoff);}},[handoff,saving,store.loading]);
      const saveChanges=async e=>{const keys=byKeys(e),k=colorKey,ok=await commitLook(look);if(ok&&k)closeColor();
        if(keys)setHandoff(ok&&k?`[data-role="${k}"]`:tab==='Themes'?'.rt-tile[aria-pressed=true], .rt-panel .rt-add':'[role=tab][aria-selected=true]');
        else refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');};
      // Each step keeps its inverse until the last read-back and host change succeed.
      // If the host also refuses compensation, name the unconfirmed pieces instead of claiming a rollback.
      const reportFailure=failed=>say(failed.length?failureText(t,failed):'Not saved');
      function lockedAppearance(fn){return lookStore.lock(()=>{if(appearanceProtected())throw Error('stale');return fn();}).catch(()=>{reportFailure([]);return false;});}
      function saveGroup(run,records=true){
        if(!records)return lockedAppearance(()=>{let written=false;return transaction((put,step)=>run((k,v)=>{put(k,v);written=true;},step),reportFailure)&&written;});
        setSaving(true);
        return lookStore.lock(async()=>{const before=await lookStore.read();if(appearanceProtected()||!lookStore.matches(before,store.snapshot))throw Error('stale');let next;
          // Publish the list last: no other host failure can trigger a list rollback.
          return transaction((put,step)=>run((k,v)=>{if(k==='kayitlar')next=v;else put(k,v);},step,before.raw),reportFailure,
            async()=>{const result=await lookStore.write(before,next);setStore(showRecords(result));});
        }).catch(()=>{reportFailure([]);return false;}).finally(()=>setSaving(false));
      }
      async function commitLook(entry,creating=false){
        if(!supported||blocker||offSave())return false;
        const next={...draft,mode,scale:percent},changeTheme=themeDirty||creating,curr=now();
        let newRows,record,newApplied,remove,type=currentType,goal={...curr},reason='';
        if(changeTheme){if(applyProblem(draft))reason=t('contrastReason');else if(current&&restoreState().missing)reason=t('missingReason');
          else if(current&&editedType&&!globalThis.document?.head)reason=t('typeReason');}
        globalThis.clearTimeout?.(undoTimer);setUndo(null);
        if(reason&&!entry&&!creating){say(t('notApplied')+': '+reason);return false;}
        const editsList=!!((entry&&(changeTheme||layoutDirty))||creating);
        const ok=await saveGroup((store,step,raw)=>{
          if(editsList){
            if(creating){const res=saveRecord(raw.map(r=>({name:cleanName(r?.name)})),title,next);if(res.error||res.collision)throw Error('name');record={...res.rows.at(-1),layout:layoutDraft,id:globalThis.crypto.randomUUID()};newRows=[...raw,record];}
            else {const at=recordAt(raw,entry.name);if(at<0||entry.id!==raw[at].id||cleanName(raw[at].name)!==entry.name||lookState(readDraft(raw[at].draft))!==lookState(entry.draft))throw Error('stale');
              record={...raw[at],id:entry.id||globalThis.crypto.randomUUID(),draft:next,layout:layoutDraft};newRows=raw.slice();newRows[at]=record;}
            store('kayitlar',newRows);if(creating)return;}
          if(!creating&&!reason){const n=withCurrent(bank);if(stableJSON(n)!==stableJSON(readPaletteBank()))store('palette-bank',n);}
          if(reason)return; // A valid named draft can be kept even when the host cannot display it.
          if(layoutDirty)store('duzen',layoutDraft);
          if(!changeTheme){if(layoutDirty)showLayout();return;}
          function showLayout(){const before=appliedLayout;const next=layoutDraft;step('duzen',()=>{appliedLayout=next;displayLayout();restartHelpers(before,next);},()=>{appliedLayout=before;displayLayout();restartHelpers(next,before);});}
          if(current){const switching=curr.theme!==target.theme;goal={...(switching?target:curr),scale:percent};
            const beforeScale=appearanceOK(ledger?.before)&&curr.scale===ledger.last?.scale?ledger.before.scale:curr.scale;
            if(switching||editedScale!==null){if(beforeScale!==percent)store('geri',{before:{...goal,scale:beforeScale},last:goal});else if(ledger)store('geri',undefined);}
            if(editedType||stableJSON(currentType?.theme===goal.theme?currentType.unified:undefined)!==stableJSON(next.unified)){
              const bold=Object.fromEntries(['light','dark'].filter(s=>draft[s]).map(s=>[s,draft[s].textRoles?.label]));
              type=okumaDuzeni.css(':scope',draft.readingLayout,draft.typeLayout||true)||Object.keys(bold).length||next.unified?{theme:goal.theme,layout:draft.readingLayout,bold,...(draft.typeLayout?{explicit:draft.typeLayout}:{}),...(next.unified?{unified:next.unified}:{})}:null;store('current-type',type??undefined);}
          }else{const slot=applied?.slot==='a'?'b':'a',inheritedType=baseline?.typography??(applied&&curr.theme===nameOf(applied.slot)?applied.inheritedType:undefined);
            newApplied={slot,draft:next,inheritedType,builtIn:!creating&&selected===family,native:nativeFor(target.theme)};goal={theme:nameOf(slot),mode,scale:percent};
            store('geri',{before:{...curr,...restorable(curr,ledger)},last:goal});store('uygulanan',newApplied);
            type=null;}
          if(record)store('saved-look',{theme:goal.theme,id:record.id});else if(storage.get('saved-look',null))store('saved-look',undefined);
          if(customDraft&&!creating)store('custom-colors',customDraft);
          if(newApplied)step('theme registration',()=>{remove=publish(newApplied.slot,next,newApplied.inheritedType);},()=>remove?.());
          if(goal.theme!==curr.theme)step('theme',()=>appearance.setTheme(goal.theme),()=>appearance.setTheme(curr.theme));
          if(goal.scale!==curr.scale)changeScale(store,step,goal.scale);
          if(goal.mode!==curr.mode)step('mode',()=>appearance.setMode(goal.mode),()=>appearance.setMode(curr.mode));
          if(currentType!==type){if(newApplied)store('current-type',undefined);changeType(step,type);}
          if(layoutDirty)showLayout();
          if(newApplied&&removeApplied){const old=applied;step('previous theme',()=>removeApplied(),()=>{removeApplied=publish(old.slot,old.draft,old.inheritedType);});}
        },editsList);
        if(!ok){syncUnified(curr.theme);return false;}
        if(!creating)setBank(readPaletteBank());
        if(newRows){lookDrafts.delete(entry?.name);setActiveLook(cleanName(record.name));if(creating){setNaming(false);setTitle('');setHermesBase(null);setPinCustom(false);afterPaint(()=>focusIn('#savedList .rt-tile[aria-pressed=true]'));saySaved();return true;}}
        if(reason){say(t('savedBut')+': '+reason);return false;}
        if(newApplied){applied=newApplied;removeApplied=remove;}
        if(changeTheme)syncUnified(goal.theme);
        if(changeTheme&&customDraft&&!creating){customColors=customDraft;setPendingCustom(null);}
        setEditedType(false);setEditedMode(false);setEditedScale(null);setFallback('');saySaved();return true;
      }
      const layout=draft.readingLayout;
      const rememberLook=()=>{if(!look)return;if(lookEdited)lookDrafts.set(look.name,{...draft,mode,scale:percent});else lookDrafts.delete(look.name);};
      const openLook=r=>{rememberPalette();if(r.layout)setLayoutDraft(r.layout);const d=lookDrafts.get(r.name)??r.draft;set({...d});setEditedScale(d.scale!==readScale()?d.scale:null);setEditedType(true);setEditedMode(true);setActiveLook(r.name);setHermesBase(null);setPinCustom(false);setTitle('');setNaming(false);};
      // Back to what the desktop shows: the applied look, or Hermes' own theme.
      const toApplied=rows=>{const d=initial();set(d);setEditedType(false);setEditedMode(false);setEditedScale(null);setActiveLook(findLook(d,rows));setHermesBase(null);setPinCustom(false);};
      const discard=()=>{if(colorKey)closeColor();setBank(readPaletteBank());setPendingCustom(null);setFontEdit(null);setTitle('');setNaming(false);setLayoutDraft(appliedLayout);refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');
        if(look&&lookEdited){lookDrafts.delete(look.name);openLook(look);say('');return;}
        toApplied(store.rows);say('');};
      const inheritedLine=baseline?.typography?.lineHeight??1.5;
      const look=activeLook?store.rows.find(r=>r.name===activeLook):null,lookEdited=!!look&&lookState({...draft,mode,scale:percent})!==lookState(look.draft);
      const layoutDirty=JSON.stringify(layoutDraft)!==JSON.stringify(appliedLayout);
      const pendingFontReset=fontEdit!==null&&!fontDraft.trim()&&layout[fontEdit]!=='keep';
      const saved=initial(),themeDirty=lookEdited||JSON.stringify({...draft,mode,scale:percent})!==JSON.stringify({...saved,scale}),dirty=pendingFontReset||themeDirty||layoutDirty||stableJSON(bank)!==stableJSON(readPaletteBank())||(colorKey&&(hexDraft!==null||opacityDraft!==null));
      const line=Number(layout.lineHeight||inheritedLine);

      const roleColor=k=>{
        if(current)return (k==='label'&&draft[side]?.textRoles?.label)||liveColors?.[liveToken[k]]||`var(--dt-${liveToken[k].replace(/[A-Z]/g,c=>'-'+c.toLowerCase())})`;
        const p=draft[side];if(isTextRole(k))return p.textRoles[k];
        return p[k]??{highlight:highlightColor(p),sidebar:sidebarTone(p),tableLine:tableLineColor(p,side==='dark'&&fixedGraphite(draft,side)),tableStripe:stripeColor(p),selection:p.accent,focus:p.accent,error:colors(p).destructive}[k];
      };
      const hermesPalette=s=>{const g=preset('Graphite')[s],t=tokensFor(s)??{},pick=(k,f)=>hex(t[k])?t[k].toUpperCase():f,bold=draft[s]?.textRoles?.label;
        return {bg:pick('background',g.bg),surface:pick('card',g.surface),text:pick('foreground',g.text),muted:pick('mutedForeground',g.muted),accent:pick('primary',g.accent),textRoles:{heading:pick('foreground',g.textRoles.heading),label:hex(bold)?bold:pick('foreground',g.textRoles.label),link:pick('primary',g.textRoles.link),inlineCode:pick('foreground',g.textRoles.inlineCode)}};};
      const hermesColors=()=>({light:hermesPalette('light'),dark:hermesPalette('dark')});
      // Custom needs a stored family; Graphite stays valid in older versions and is never shown as a card.
      const toCustom=(d,colors)=>{const {typeLayout,...rest}=d;return {...rest,family:'Graphite',...colors};};
      const backToHermes=d=>({...baseDraft(target.theme,target.mode),readingLayout:d.readingLayout,...(d.unified?{unified:d.unified}:{}),...(hermesBase.typeLayout?{typeLayout:hermesBase.typeLayout}:{})});
      const [colorEdits,setColorEdits]=useState(0);
      const commit=fn=>{say('');setPinCustom(false);set(d=>{const next=fn(d);return hermesBase&&samePalette(next,hermesBase)?backToHermes(next):next;});setColorEdits(n=>n+1);};
      const setColor=(k,v)=>{
        if(current&&k==='label'){say('');setEditedType(true);set(d=>({...d,[side]:{textRoles:{label:v}}}));return;}
        const colors=current?hermesColors():null;if(colors)setHermesBase({...colors,typeLayout:draft.typeLayout});
        commit(d0=>{const d=d0.family==='Current'?toCustom(d0,colors??hermesColors()):d0;return isTextRole(k)?{...d,[side]:{...d[side],textRoles:{...d[side].textRoles,[k]:v}}}:{...d,[side]:{...d[side],[k]:v}};});
      };
      // The picker is a page of its own in the panel; the settings page gets its scroll position back when the picker closes.
      const openColor=k=>{setOpacityDraft(null);setPreviousColor(roleColor(k));afterPaint(()=>{const chat=document.querySelector('.rt-panel #rt-preview:not([data-rt-saved]) .chat'),node=chat?.querySelector(({sidebar:'.attachment',tableLine:'table',tableStripe:'tbody',text:'p',muted:'.details',heading:'h2',label:'p b',link:'a',inlineCode:'p code',surface:'pre',highlight:'.preview-note',selection:'.rt-ex-sel',error:'.rt-ex-err'})[k]??'h2');if(node){const a=chat.getBoundingClientRect(),b=node.getBoundingClientRect();if(b.top<a.top||b.bottom>a.bottom)chat.scrollTop+=b.top-a.top-24;}});if(!colorKey){mainScroll=panelBody()?.scrollTop??0;afterPaint(()=>{const body=panelBody();if(body)body.scrollTop=0;});}setColorKey(k);setHexDraft(null);};
      const closeColor=()=>{const k=colorKey;setColorKey(null);setHexDraft(null);
        // Focus goes back to the color's button only while it is nowhere: a field the user reached in the meantime keeps it.
        afterPaint(()=>{const body=panelBody();if(body)body.scrollTop=mainScroll;const a=document.activeElement;if(!a||a===document.body||!a.isConnected)body?.querySelector(`[data-role="${k}"]`)?.focus({preventScroll:true});});};
      const repair=(sides,only)=>{const next={...draft};let remaining=false;
        for(const s of sides){next[s]=fixPalette(draft[s],only,family,s,draft,layoutDraft);
          remaining||=Array.from(repairChecks(next,s,layoutDraft).values()).some(c=>relevantCheck(c,only));}
        if(sides.some(s=>next[s]!==draft[s]))commit(()=>next);
        const warning='Auto-fix cannot clear every contrast check; adjust the text or surface color.';
        if(remaining)panelTR[warning]='Otomatik düzeltmeden sonra düşük kontrast kaldı; metin veya zemin rengini değiştirin.';
        say(remaining?warning:'');};
      const fixAll=e=>{say('');if(current){setEditedType(true);set(d=>{const n={...d};for(const s of ['light','dark'])if(hex(d[s]?.textRoles?.label))n[s]={textRoles:{label:fixInkOn(d[s].textRoles.label,surfacesFor(s))}};return n;});}
        else repair(['light','dark']);
        // Fix all leaves the page once every check passes; a keyboard press then lands on the first color it was offered for.
        if(byKeys(e))refocus(`[data-role="${(hardToRead.find(x=>x.startsWith(side+':'))??hardToRead[0])?.split(':')[1]}"]`);};

      const onPreset=!current&&!look&&samePalette(draft,preset(family));
      // A deleted theme that is still applied keeps showing its colors but belongs to no card, so it never becomes Custom.
      if(!look&&retiredThemes.includes(family))seenRetired.add(family);
      // A theme that is being named is the selected one; its changes stay on its own card and never become Custom colors.
      const selected=naming?'new':pinCustom?'Custom':look?'look:'+look.name:current?null:onPreset&&(themeTiles.some(t=>t[0]===family)||seenRetired.has(family))?family:orphan===paletteKey(draft)?null:'Custom';
      // Open the selected My colors card with its remembered palette, without applying it or resetting typography.
      useEffect(()=>{if(selected!=='Custom'||!customColors||samePalette(draft,customColors))return;
        const {family,light,dark,hermesBase}=customColors;setPinCustom(true);setHermesBase(hermesBase??null);
        set(d=>({...d,family,light,dark}));},[]);
      const customDraft=selected==='Custom'&&!current?{family,light:draft.light,dark:draft.dark,hermesBase}:null;
      const [pendingCustom,setPendingCustom]=useState(null);
      const cardColors=pendingCustom??customColors??customDraft;
      useEffect(()=>{if(colorEdits&&customDraft)setPendingCustom(customDraft);},[colorEdits]);
      // Each card shows three of the theme's colors as dots (background, text, accent) above its name; the frame marks the selected one.
      const disarm=()=>{globalThis.clearTimeout?.(deleteTimer);setArmed(null);};
      const canRestore=supported&&!appearanceUnsafe&&(!!ledger||!!currentType);
      // Restore runs after the More menu's confirmation; for at least 10 s Undo puts back the theme, mode, size, type edits and the open draft. Saved themes are never touched.
      function pressRestore(){if(!canRestore)return;return lockedAppearance(()=>{
        const state=restoreState(),snap={at:state.curr,after:state.target,ledger:state.ledger,type:currentType,fallback,ui:[draft,editedType,editedMode,editedScale,activeLook,colorKey,hermesBase,pinCustom]};
        if(!restoreOwned(state))return;disarm();rememberLook();set(baseDraft(state.target.theme,state.target.mode));setEditedType(false);setEditedMode(false);setEditedScale(null);setActiveLook(null);setColorKey(null);setHermesBase(null);setPinCustom(false);setFontEdit(null);
        // V6.12: 10 s, and never while the focus is on Undo itself (it waits until the focus leaves).
        globalThis.clearTimeout?.(undoTimer);setUndo(snap);const expire=()=>{if(globalThis.document?.activeElement?.classList?.contains('rt-undo')){undoTimer=globalThis.setTimeout?.(expire,2000);return;}setUndo(null);};undoTimer=globalThis.setTimeout?.(expire,10000);
        // Undo is at the far end of the panel; keyboard users get there at once, and back to Restore when it goes.
        afterPaint(()=>focusIn('.rt-undo'));});}
      function undoRestore(){const s=undo;if(!s)return;return lockedAppearance(()=>{globalThis.clearTimeout?.(undoTimer);const curr=now(),goal={...curr};
        for(const k of ['theme','mode','scale'])if(curr[k]===s.after[k])goal[k]=s.at[k];
        if(!transaction((store,step)=>{
          for(const [key,value] of [['geri',s.ledger],['current-type',s.type]])if(value){if(storage.get(key,null)!==null)throw Error(key);store(key,value);}
          changeHost(store,step,appearance,curr,goal);if(s.type)changeType(step,s.type);
        },reportFailure))return;
        syncUnified(goal.theme);setUndo(null);
        const [d,type,mode,size,active,key,base,pin]=s.ui;set(d);setEditedType(type);setEditedMode(mode);setEditedScale(size);setActiveLook(active);setColorKey(key);setHermesBase(base);setPinCustom(pin);setFallback(s.fallback);say('');afterPaint(()=>focusIn('.rt-restore'));});}
      async function pressDelete(name){
        globalThis.clearTimeout?.(deleteTimer);
        if(armed!==name){setArmed(name);deleteTimer=globalThis.setTimeout?.(()=>setArmed(null),3000);return;}
        setArmed(null);let before,at,raw;
        if(!await saveGroup((store,step,list)=>{before=list;at=recordAt(before,name);const row=before?.[at];
          if(at<0||row.id!==look?.id||cleanName(row.name)!==name||lookState(readDraft(row.draft))!==lookState(look.draft))throw Error('stale');
          raw=removeRecord(before,name);store('kayitlar',raw);}))return;
        // Undo puts back the stored record itself at its own place and the panel as it was. The applied theme is never touched by a delete, so it is still applied after Undo.
        const snap={deleted:{name,at,entry:before[at],kept:lookDrafts.get(name),after:raw},ui:[draft,editedType,editedMode,editedScale,activeLook,colorKey,orphan]};
        lookDrafts.delete(name);
        // Custom keeps its own colors: the panel returns to the applied look instead of adopting the deleted one.
        if(activeLook===name){setOrphan(look?paletteKey(look.draft):null);setColorKey(null);toApplied(readRecords(raw).rows);}
        say('');globalThis.clearTimeout?.(undoTimer);
        if(at<0){setUndo(null);refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');return;}
        // The delete is already stored: when the 5 s run out or the panel closes, it simply stays. Focus goes to Undo, and on to the selected card when Undo goes (as for Restore).
        setUndo(snap);undoTimer=globalThis.setTimeout?.(()=>{const onUndo=globalThis.document?.activeElement?.classList?.contains('rt-undo');setUndo(null);if(onUndo)afterPaint(()=>focusIn('.rt-tile[aria-pressed=true], .rt-panel .rt-add'));},5000);
        afterPaint(()=>focusIn('.rt-undo'));
      }
      async function undoDelete(){const s=undo?.deleted;if(!s)return;let next;
        if(!await saveGroup((store,step,list)=>{if(stableJSON(list)!==stableJSON(s.after))throw Error('stale');next=[...list.slice(0,s.at),s.entry,...list.slice(s.at)];store('kayitlar',next);}))return;
        globalThis.clearTimeout?.(undoTimer);setUndo(null);
        if(s.kept)lookDrafts.set(s.name,s.kept);
        const [d,type,mode,size,active,key,orph]=undo.ui;set(d);setEditedType(type);setEditedMode(mode);setEditedScale(size);setActiveLook(active);setColorKey(key);setOrphan(orph);say('');
        afterPaint(()=>focusIn('.rt-tile[aria-pressed=true], .rt-panel .rt-add'));
      }
      // Two presses, as for a delete. Only rows no version can read leave storage (removeDamaged).
      async function pressRemoveDamaged(){
        globalThis.clearTimeout?.(deleteTimer);
        if(armed!==DAMAGED){setArmed(DAMAGED);deleteTimer=globalThis.setTimeout?.(()=>setArmed(null),3000);return;}
        setArmed(null);
        // An open delete Undo would put its record back at a place this shifts, so that delete becomes final first.
        if(undo?.deleted){globalThis.clearTimeout?.(undoTimer);setUndo(null);}
        if(!await saveGroup((store,step,raw)=>store('kayitlar',removeDamaged(raw))))return;
        refocus('.rt-tile[aria-pressed=true], .rt-panel .rt-add');
      }
      const pickCustom=()=>{rememberLook();say('');setActiveLook(null);setPinCustom(true);
        const c=cardColors;setHermesBase(c.hermesBase??null);set(d=>{const {typeLayout,...rest}=d;return {...rest,family:c.family,light:c.light,dark:c.dark};});};
      // Two rows of presets, then retired and custom themes before New.
      const paletteName=store.rows.some(r=>r.name==='Custom')?'Custom (palette)':'Custom';
      const taken=(raw,name,at)=>raw.some((r,i)=>i!==at&&sameName(cleanName(r?.name),name));
      async function renameConflict(c){let next;const name=cleanName(title);
        if(!await saveGroup((store,step,raw)=>{if(!name||stableJSON(raw[c.at])!==stableJSON(c.raw)||taken(raw,name,c.at))throw Error('stale');
          next=raw.slice();next[c.at]={...raw[c.at],name};store('kayitlar',next);}))return;
        setNaming(false);setTitle('');saySaved();}
      const duplicate=!!naming&&!!store.snapshot&&taken(store.snapshot.raw,cleanName(title),naming.conflict?.at);
      const nameReady=!!cleanName(title)&&!duplicate&&(naming?.conflict||(!shapeBad&&scales.includes(percent)));
