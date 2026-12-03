      const fallbackView=()=>h('div',{className:'rt-view'},h('div',{className:'rt-viewhead'},backButton(()=>setFallback('')),h('h2',{},uiText('Choose a theme'))),h('p',{className:'rt-note'},uiText('Your previous theme is no longer available.')),
        h('label',{className:'rt-field-block'},h('span',{},uiText('Available Hermes themes')),h('select',{value:'',onChange:e=>{if(e.target.value){appearance.setTheme(e.target.value);setFallback('');}}},[['',uiText('Choose a theme')],...appearance.availableThemes.filter(t=>!t.name.startsWith('okuma-temasi-')).map(t=>[t.name,t.label])].map(([v,t])=>h('option',{key:v,value:v},t)))));

      // Giving up a new theme also takes back what was changed while it was being named, so the theme chosen before is selected again. naming holds the state New was pressed in.
      const stopNaming=()=>{const was=naming;setNaming(false);setTitle('');refocus('.rt-add');if(!was||was.conflict)return;set(was.draft);setEditedScale(was.editedScale);setEditedType(was.editedType);setEditedMode(was.editedMode);setActiveLook(was.activeLook);setHermesBase(was.hermesBase);setPinCustom(was.pinCustom);};
      // Another tab hides the color page and the name field, so they close instead of waiting for an Escape the user cannot see act.
      const goTab=n=>{if(n!==tab){if(fallback)setFallback('');setColorKey(null);setHexDraft(null);if(naming)stopNaming();const body=panelBody();if(body)body.scrollTop=0;}setTab(n);};
      const [root,setRoot]=useState(null),[search,setSearch]=useState(null),[destination,setDestination]=useState(null);
      useEffect(()=>{
        if(!destination||!root)return;
        const {node,label,tab}=destination;
        const target=node.isConnected?node:searchableSettings(root).find(r=>r.tab===tab&&r.label===label)?.node;
        if(target)revealSetting(target);
        setDestination(null);
      },[destination,root]);

      const unsupported=supported?'':uiText('This version of Hermes does not support chat scaling.');
      // One hard-to-read color whose own page (with its Fix) is open needs no Fix all.
      const fixOnPage=!!colorKey&&hardToRead.length===1&&(hardToRead[0]===side+':'+colorKey||(!current&&['bg','surface'].includes(colorKey)&&hardToRead[0].startsWith(side+':')));
      const applyWarning=notice.startsWith(t('savedBut')+':'),saveError=notice==='Not saved'||notice.startsWith(t('partialSave')+':');
      const savedNow=notice==='Saved'||saveError||applyWarning||notice.startsWith(t('notApplied')+':');
      const alertNotice=/cannot|no longer|Enter a name/.test(notice)?notice.split(/(?<=\.)\s/)[0]:'';
      // Only states that need attention are shown; an idle panel has an empty status line.
      const restoredNow=!!undo&&!undo.deleted&&!fallback,deletedNow=undo?.deleted?uiText('{0} deleted',undo.deleted.name):'';
      const statusText=saveError?(notice==='Not saved'?t('notSaved'):notice):restoredNow?uiText('Restored'):deletedNow||blocker||(savedNow||notice==='Command palette unavailable'||notice==='Copy unavailable'||notice==='Eyedropper unavailable'?uiText(notice):'')||uiText(alertNotice)||unsupported||uiText(dirty?'Unsaved changes':'No changes');
      const displayed=readingEnabled?draft:baseDraft(target.theme,target.mode);
      const sampleClick=e=>{if(e.target.closest('a'))e.preventDefault();const btn=e.target.closest('.copybtn');if(!btn)return;const text=btn.closest('pre,table')?.innerText;if(text)globalThis.navigator?.clipboard?.writeText(text).catch(()=>say('Copy unavailable'));};
      const api={h,t,draft,saved,change,host,ctx,lookStore,store,setStore,refreshLooks:async()=>setStore(showRecords(await lookStore.read())),showRecords,
        side,openColor,refocus,layoutDraft,appliedLayout,look,mode,percent,scale,appearance,tokensFor,fontFamily:previewFont,inheritedLine,sampleClick,short,unifiedChat,
        themes,typography,layoutView,colorsView,pickerView,colorKey,current,layout,changeLayout,setLayoutDraft,layoutDirty,say,shortAnswers:h(ShortAnswers,{state:short}),ui:nativeControls({h,t,range,toggle,setting,seg,group})};
      const preview=h(unifiedCompareView,{...api,root,comparing,setComparing,readingEnabled,displayed,nativeMode,nativeMissing:target.theme!==appearance.themeName,busy:saving||store.loading,
        previewMode:readingEnabled?mode:target.mode,previewLayout:readingEnabled?layoutDraft:{},previewScale:readingEnabled?percent:target.scale,
        savedTokensFor:s=>nativeFor(appearance.themeName)?.[s]??(s===appearance.resolvedMode?appearance.theme?.colors:undefined),
        composer:h('div',{className:'composer'},uiText('Reply to Hermes '),h('span',{className:'send'},icon(14,'M12 19V5m-6 6 6-6 6 6')))});
      const header=h('header',{},h('h1',{},'Readmorph'),h('button',{className:'switch',role:'switch','aria-label':uiText('Enable Readmorph'),'aria-checked':readingEnabled,onClick:toggleReading}),h('span',{className:'spacer'}),
        h('button',{type:'button','aria-haspopup':'dialog','aria-label':uiText('Search settings'),title:uiText('Search settings'),onClick:e=>setSearch(e.currentTarget)},icon(16,'M16 16l5 5','M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z')),
        h('button',{type:'button','aria-label':uiText('Open command menu'),className:'quiet rt-command',disabled:typeof ctx.runAction!=='function',onClick:()=>{const result=ctx.runAction?.('nav.commandPalette');if(!result?.ok)say('Command palette unavailable');}},'⌘K'),
        h('button',{className:'quiet rt-restore','aria-label':uiText('Restore defaults'),title:uiText('Restore defaults'),disabled:!canRestore,onClick:pressRestore},icon(14,...lucideRotateCCW)));
      const footer=h('footer',{className:'foot rt-foot'},h('div',{className:'rt-byline'},h('span',{},'Designed by Kamikodo'),h('span',{className:'quiet',role:'status','aria-live':'polite','aria-atomic':true,'data-save-error':saveError||undefined},statusText)),
        h('div',{className:'rt-actions'},undo&&button('Undo',undo.deleted?undoDelete:undoRestore,false,'rt-undo'),button('Discard',discard,!dirty,'rt-discard'),button('Save',saveChanges,!dirty||!!blocker||!supported||applyWarning,'primary')));
      const inspector=h('aside',{className:'inspector rt-side',onKeyDown:e=>{if(e.key==='Escape'&&colorKey){e.stopPropagation();closeColor();}}},nativeTabs(tab,goTab),
        tabNames.map(n=>h('div',{key:n,id:'rt-pane-'+n,'data-rt-category':n,className:n===tab?'pane active rt-body':'pane',hidden:n!==tab,role:'tabpanel','aria-labelledby':'rt-tab-'+n},
          ...[].concat((n===tab||search)&&(fallback&&n===tab?fallbackView():nativePane(api,n))))),footer);
      useEffect(()=>{if(!comparing||!root)return;const doc=root.ownerDocument;
        // A control that leaves the page can drop focus to body; Escape still belongs to this page then.
        const escape=e=>{if(e.key!=='Escape'||e.defaultPrevented||(!root.contains(e.target)&&e.target!==doc.body)||e.target.closest('dialog,[role="dialog"],[role="listbox"]'))return;
          e.preventDefault();e.stopPropagation();setComparing(null);comparing.trigger.focus();};
        doc.addEventListener('keydown',escape);return ()=>doc.removeEventListener('keydown',escape);},[root,comparing]);
      return h('section',{ref:setRoot,dir:'ltr','aria-label':uiText('Readmorph settings'),className:'rt-panel',inert:saving||store.loading?true:undefined,'aria-busy':saving||store.loading||undefined},
        h('style',{},v9CSS+hostPanelCSS),header,h('main',{className:'work rt-work'},preview,inspector),

        search&&root&&h(NativeDialog,{title:'Search settings',initialFocus:'input[type="search"]',trigger:search,onDismiss:()=>setSearch(null)},h(NativeSettingsSearch,{root,pick:(n,label,node)=>{setSearch(null);goTab(n);setDestination({tab:n,label,node});}})));
