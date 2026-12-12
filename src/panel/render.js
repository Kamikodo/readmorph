      const fallbackView=()=>h('div',{className:'rt-view'},h('div',{className:'rt-viewhead'},backButton(()=>setFallback('')),h('h2',{},uiText('Choose a theme'))),h('p',{className:'rt-note'},uiText('Your previous theme is no longer available.')),
        api.ui.select({label:'Available Hermes themes',value:'',placeholder:'Choose a theme',options:appearance.availableThemes.filter(t=>!t.name.startsWith('okuma-temasi-')).map(t=>({value:t.name,label:t.label})),onChange:v=>{if(v){appearance.setTheme(v);setFallback('');}}}));

      // Giving up a new theme also takes back what was changed while it was being named, so the theme chosen before is selected again. naming holds the state New was pressed in.
      const stopNaming=()=>{const was=naming;setNaming(false);setTitle('');refocus('.rt-add');if(!was||was.conflict)return;set(was.draft);setEditedScale(was.editedScale);setEditedType(was.editedType);setEditedMode(was.editedMode);setActiveLook(was.activeLook);setHermesBase(was.hermesBase);setPinCustom(was.pinCustom);};
      // Another tab hides the color page, so it closes instead of waiting for an Escape the user cannot see act. An open name field and its selection wait on Themes.
      const goTab=n=>{if(n!==tab){if(fallback)setFallback('');setColorKey(null);setHexDraft(null);setFocusCtx('');const body=panelBody();if(body)body.scrollTop=0;}setTab(n);};
      // V6.4: the compact preview follows the setting in use (code settings show code, Code & tables a table); Colors follows the open role.
      const [focusCtx,setFocusCtx]=useState('');
      const ctxOf=node=>node?.closest?.('.rt-type-code,#layout-code-tables')?'code':node?.closest?.('#layout-chat')?'chat':node?.closest?.('#layout-scrollbar')?'scrollbar':'';
      const followCtx=e=>{const c=ctxOf(e.target);if(c!==focusCtx)setFocusCtx(c);};
      const [root,setRoot]=useState(null),[search,setSearch]=useState(null),[destination,setDestination]=useState(null);
      // V6.12: stacked (narrow panel) the preview comes first in the document as well as on screen, so Tab follows what is seen.
      const [stacked,setStacked]=useState(false);
      useEffect(()=>{if(!root||typeof ResizeObserver==='undefined')return;const o=new ResizeObserver(([e])=>setStacked(e.contentRect.width<=760));o.observe(root);return ()=>o.disconnect();},[root]);
      useEffect(()=>{
        if(!destination||!root)return;
        const {node,label,tab}=destination;
        const target=node?.isConnected?node:searchableSettings(root).find(r=>r.tab===tab&&r.label===label)?.node;
        if(target)revealSetting(target);
        else if(tab==='Layout'&&label===uiText('Reset layout'))root.querySelector('.rt-more')?.click();
        setDestination(null);
      },[destination,root]);

      const unsupported=supported?'':uiText('This version of Hermes does not support chat scaling.');
      const applyWarning=notice.startsWith(t('savedBut')+':'),saveError=notice==='Not saved'||notice.startsWith(t('partialSave')+':');
      const savedNow=notice==='Saved'||saveError||applyWarning||notice.startsWith(t('notApplied')+':');
      const alertNotice=/cannot|no longer|Enter a name/.test(notice)?notice.split(/(?<=\.)\s/)[0]:'';
      // Only states that need attention are shown; an idle panel has an empty status line.
      const restoredNow=!!undo&&!undo.deleted&&!fallback,deletedNow=undo?.deleted?uiText('{0} deleted',undo.deleted.name):'';
      const localBlocker=tab==='Colors'&&!fallback&&entryProblem&&blocker===uiText(entryProblem);
      const statusText=saveError?(notice==='Not saved'?t('notSaved'):notice):blocker&&!localBlocker?blocker:restoredNow?uiText('Restored'):deletedNow||(savedNow||notice==='Copy unavailable'||notice==='Eyedropper unavailable'?uiText(notice):'')||uiText(alertNotice)||unsupported||(dirty?uiText(readingEnabled?'Unsaved changes':'Readmorph is off, so Save cannot apply changes.'):'');
      const displayed=readingEnabled?draft:preset('Current',target.scale,target.mode);
      const sampleClick=e=>{if(e.target.closest('a'))e.preventDefault();const btn=e.target.closest('.copybtn');if(!btn)return;const text=btn.closest('pre,table')?.innerText;if(text)globalThis.navigator?.clipboard?.writeText(text).catch(()=>say('Copy unavailable'));};
      const api={h,t,draft,saved,change,extras,changeExtras,host,ctx,lookStore,store,setStore,showRecords,
        side,openColor,refocus,layoutDraft,appliedLayout,look,mode,percent,scale,appearance,tokensFor,fontFamily:previewFont,inheritedLine,sampleClick,short,
        themes,typography,layoutView,colorsView,pickerView,colorKey,hardToRead,fixAll,typographyReset,colorsReset,current,layout,changeLayout,setLayoutDraft,layoutDirty,say,icon,iconButton,setting,section,ui:nativeControls({h,range,setting,seg,group})};
      const preview=h(unifiedCompareView,{...api,key:'preview',tab,root,dirty,readingEnabled,displayed,nativeMode,previewContext:tab==='Colors'?colorKey||'':focusCtx,nativeMissing:target.theme!==appearance.themeName,busy:saving||store.loading,
        previewMode:readingEnabled?mode:target.mode,previewLayout:readingEnabled?layoutDraft:{},previewScale:readingEnabled?percent:target.scale,
        savedTokensFor:s=>nativeFor(appearance.themeName)?.[s]??(s===appearance.resolvedMode?appearance.theme?.colors:undefined),
        composer:h('div',{className:'composer'},h('span',{className:'rt-cp','aria-hidden':true},icon('plus',{size:16})),h('span',{className:'rt-cp-text'},uiText('Reply to Hermes ')),
          h('span',{className:'rt-cp','aria-hidden':true},h('span',{className:'rt-cp-pick'},'Model'),h('span',{className:'rt-cp-pick'},'Med'),icon(16,'M12 4a3 3 0 0 0-3 3v4a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z','M6 11a6 6 0 0 0 12 0','M12 17v3')),
          h('span',{className:'send'},icon(14,'M12 19V5m-6 6 6-6 6 6')))});
      // One top row: the title (hidden where Portal draws its own page title), the category tabs, then Search, Restore and the on/off switch (with its visible caption) at the end.
      // A reset without a title belongs beside Search. Keep the same category node for keyboard search and focus.
      const head=h(CategoryHead,{tab,reset:tab==='Layout'?null:categoryReset(api,tab),tools:tab==='Themes'&&!fallback?themeMode():null,folded:tab==='Layout'||tab==='Sidebar'||tab==='Colors'&&!!colorKey&&!fallback});
      const toolbarHead=tab==='Colors'&&!colorKey;
      const header=h('header',{},h('h1',{},'Readmorph'),nativeTabs(tab,goTab),h('span',{className:'spacer'}),h('div',{className:'rt-tools'},toolbarHead&&head,
        iconButton({icon:'search',label:'Search settings',iconSize:16,'aria-haspopup':'dialog',onClick:e=>setSearch(e.currentTarget)}),
        h(RestoreMenu,{layoutReset:tab==='Layout'?layoutCategoryReset(api):null,sidebarReset:tab==='Sidebar'?sidebarCategoryReset(api,api):null,canRestore,onConfirm:pressRestore,short,onShortOff:()=>{if(short?.enabled===true)syncShort(true);},onShortRead:()=>syncShort()}),
        h('span',{className:'rt-enable'},h('span',{className:'rt-enable-caption','aria-hidden':true},uiText('Enabled')),nativeSwitch(h,{label:'Enable Readmorph',checked:readingEnabled,busy:saving||store.loading,onChange:toggleReading}))));
      // Routine states (unsaved, saved, restored) are announced but not shown; problems the user must act on stay visible.
      // V6.12: an unsaved draft is shown too, in the signature's place; a problem still comes first (statusText puts it first).
      const statusShown=!!statusText&&![uiText('Saved'),uiText('Restored'),deletedNow].includes(statusText);
      // The footer closes the settings column, level with the preview's composer: the signature, then a problem the user must act on, then Discard and Save.
      const footer=h('footer',{className:'foot rt-foot'},!statusShown&&h('span',{className:'rt-byline'},'Designed by Kamikodo'),h('span',{className:statusShown?'quiet rt-status':'quiet rt-status rt-visually-hidden',role:'status','aria-live':'polite','aria-atomic':true,tabIndex:saveError||blocker&&statusText===blocker?0:undefined,'data-save-error':saveError||undefined},statusText),
        h('div',{className:'rt-actions'},undo&&button('Undo',undo.deleted?undoDelete:undoRestore,false,'rt-undo','ghost'),button('Discard',discard,!dirty,'rt-discard','ghost'),button('Save',saveChanges,!dirty||!!blocker||!supported||applyWarning||!readingEnabled,'primary','default')));
      const inspector=h('aside',{key:'inspector',className:'inspector rt-side',onFocusCapture:followCtx,onPointerDownCapture:followCtx,onKeyDown:e=>{if(e.key==='Escape'&&colorKey){e.stopPropagation();closeColor();}}},!toolbarHead&&head,
        tabNames.map(n=>h('div',{key:n,id:'rt-pane-'+n,'data-rt-category':n,className:n===tab?'pane active rt-body':'pane',hidden:n!==tab,role:'tabpanel','aria-labelledby':'rt-tab-'+n},
          ...[].concat((n===tab||search)&&(fallback&&n===tab?fallbackView():nativePane(api,n))))),footer);
      return h('section',{ref:setRoot,dir:'ltr','aria-label':uiText('Readmorph settings'),className:'rt-panel','data-rt-kit':sdkKit().Input?'sdk':undefined,inert:saving||store.loading?true:undefined,'aria-busy':saving||store.loading||undefined},
        // The top row runs across the whole panel; settings (first, at the left) and the preview scroll on their own below them.
        // Stacked (narrow panel), the preview is drawn above the settings (CSS order) so a change stays in view.
        h('style',{},v9CSS+hostPanelCSS+v3CSS),header,h('main',{className:'work rt-work'},...(stacked?[preview,inspector]:[inspector,preview])),

        search&&root&&h(NativeDialog,{title:'Search settings',initialFocus:'input',trigger:search,onDismiss:()=>setSearch(null)},h(NativeSettingsSearch,{root,extra:[...tabNames.flatMap(n=>{const r=categoryReset(api,n);return r&&!r.disabled?[{tab:n,label:uiText(r.label)}]:[];}),...(fallback?[]:['Appearance mode','System','Light','Dark'].map(l=>({tab:'Themes',label:uiText(l)})))],pick:(n,label,node)=>{setSearch(null);goTab(n);setDestination({tab:n,label,node});}})));
