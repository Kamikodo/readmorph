
      const nameForm=naming&&h('form',{className:'look-name','aria-label':naming.conflict?t('rename'):uiText('New theme'),onSubmit:e=>{e.preventDefault();if(nameReady)createLook();},onKeyDown:e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stopNaming();}}},
        h('input',{id:'rt-new-name',autoFocus:true,maxLength:24,placeholder:uiText('Theme name'),'aria-label':uiText('New theme name'),'aria-invalid':duplicate,'aria-describedby':duplicate?'rt-name-error':undefined,value:title,onChange:e=>setTitle(e.target.value)}),
        h('button',{type:'submit',className:'primary',disabled:!nameReady},naming.conflict?t('rename'):uiText('Create')),button('Cancel',()=>stopNaming()),
        duplicate?h('small',{role:'alert',id:'rt-name-error'},t('conflict')):notice==='Not saved'&&h('small',{role:'alert'},t('notSaved')));
      // The notice and its Remove have a row of their own under the title, so Restore defaults is never squeezed; the row is there only while damage is.
      const removeArmed=armed===DAMAGED,removeLabel=removeArmed?uiText('Press again to remove damaged records'):uiText('Remove damaged records');
      const damagedRow=store.unavailable?h('p',{role:'alert'},uiText('Saved themes are unavailable. Reopen settings after checking your backup.')):store.damaged&&h('div',{className:'rt-damaged'},h('small',{role:'status',className:'rt-warn rt-skipped',title:uiText('Damaged records were skipped. Valid records were kept.')},uiText('⚠ Damaged records skipped'),h('span',{style:{position:'absolute',width:1,height:1,overflow:'hidden',clip:'rect(0 0 0 0)',whiteSpace:'nowrap'}},uiText('. Valid records were kept.'))),
        store.snapshot&&hasDamaged(store.snapshot.raw)&&h('button',{type:'button',className:'rt-removebad','data-armed':removeArmed,'aria-label':removeLabel,title:removeLabel,onClick:pressRemoveDamaged,onPointerLeave:disarm,onBlur:disarm},uiText('Remove')));
      const paletteBase=hermesBase??look?.draft??(current?null:preset(family));
      const conflictRows=store.conflicts.map(c=>h('div',{key:c.at,className:'rt-damaged'},h('span',{},t('conflict')+': '+c.name),naming?.conflict===c?nameForm:button(t('rename'),()=>{say('');setNaming({conflict:c});setTitle(c.name);})));
      const section=(text,after)=>h('div',{className:'sectionhead'},typeof text==='string'?uiText(text):text,after);
      const seg=(label,value,opts,choose)=>h('div',{className:'seg',role:'group','aria-label':uiText(label)},opts.map(([v,text,,desc])=>h('button',{key:v,type:'button',className:value===v?'active':'','aria-pressed':value===v,'aria-label':typeof text==='string'?undefined:uiText(desc),title:desc&&uiText(desc),onClick:()=>choose(v)},typeof text==='string'?uiText(text):text)));
      const setting=(label,control)=>h('div',{className:'setting'},typeof label==='string'?uiText(label):label,control);
      const toggle=(label,on,click,disabled=false)=>h('label',{className:'setting switchrow'},uiText(label),h('button',{type:'button',className:'switch',role:'switch','aria-label':uiText(label),'aria-checked':on,disabled,onClick:click}));
      const group=(spec,open,...children)=>{const {id,label}=typeof spec==='string'?{label:spec}:spec,key=id??(tab+label);return h('details',{key,id,className:'rt-v9-fold',open:folds[key]??open},h('summary',{onClick:e=>{e.preventDefault();setFolds(f=>({...f,[key]:!(f[key]??open)}));}},uiText(label)),...children);};
      const range=(label,value,min,max,step,unit,update,disabled=false)=>{
        const formatted=value.toLocaleString(panelLocale());
        return h('div',{className:'range'},h('div',{className:'labels'},uiText(label),h('label',{className:'numeric'},h('input',{key:value,type:'number',disabled,min,max,step,defaultValue:value,'aria-label':uiText('{0} value',uiText(label)),onBlur:e=>{let n=e.target.valueAsNumber;if(Number.isFinite(n))update(+Math.min(max,Math.max(min,min+Math.round((n-min)/step)*step)).toFixed(2));else e.target.value=value;},onKeyDown:e=>{if(e.key==='Enter')e.target.blur();}}),step<1&&h('span',{className:'localized-number','aria-hidden':true},formatted),unit)),h('input',{type:'range',disabled,'aria-label':uiText(label),'aria-valuetext':formatted+(unit??''),min,max,step,value,style:{'--fill':(max>min?100*(value-min)/(max-min):0)+'%'},onChange:e=>update(+e.target.value)}));
      };
      const font=(key,label,opts)=>{
        const value=layout[key],display=opts.find(([v])=>v===value)?.[1]??okumaDuzeni.customFontName(value)??retiredCodeFonts[value]??'Default';
        const open=fontEdit===key,id='rt-font-'+key,storedText=value==='keep'?'':display,text=open?fontDraft:storedText,at=opts.findIndex(([,s])=>s.toLowerCase()===(text||'Default').toLowerCase());
        const begin=()=>{if(!open){setFontDraft(storedText);setFontEdit(key);}};
        const finish=raw=>{const s=raw.trim(),v=opts.find(([,n])=>n.toLowerCase()===s.toLowerCase())?.[0]??(s===display?value:s?'custom:'+s:'keep');if(v!==value)changeLayout(key,v);setFontEdit(null);};
        return h('div',{},setting(h('label',{htmlFor:id},uiText(label)),h('div',{className:'font-picker'},h('input',{id,className:'font-name',role:'combobox','aria-autocomplete':'list','aria-expanded':open,'aria-controls':open?id+'-list':undefined,'aria-activedescendant':open&&at>=0?id+'-'+at:undefined,autoComplete:'off',placeholder:uiText('Default'),value:text,
          onFocus:begin,onClick:begin,onChange:e=>{setFontDraft(cleanFontName(e.target.value));setFontEdit(key);},onBlur:e=>{if(open)finish(e.target.value);},onKeyDown:e=>{
            if(e.nativeEvent?.isComposing)return;
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setFontEdit(key);const [v,n]=opts[e.key==='ArrowDown'?(at+1)%opts.length:(at<=0?opts.length-1:at-1)];setFontDraft(v==='keep'?'':n);}
            else if(open&&e.key==='Enter'){e.preventDefault();finish(text);}else if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();setFontEdit(null);}
          }}),open&&h('div',{id:id+'-list',className:'font-options',role:'listbox','aria-label':uiText(label)},opts.map(([v,n],i)=>h('div',{key:v,id:id+'-'+i,role:'option','aria-selected':at===i,onMouseDown:e=>e.preventDefault(),onClick:()=>finish(n)},v==='keep'?uiText('Default'):n))))),display!=='Default'&&h('p',{className:'hint font-status'},(value==='system'||display==='System Serif'||display==='Monospace'||fontExists(display))?uiText('Font appears available'):uiText('Font not detected · fallback may be used')));
      };
      const typography=()=>h('div',{},h('h3',{className:'sectionhead'},uiText('Reading')),
        font('bodyFont','Body font',bodyFonts),
        range('Text size',percent,scales[0],scales.at(-1),5,'%',v=>setEditedScale(scales.includes(v)?v:v>percent?scales.find(s=>s>v):scales.findLast(s=>s<v))),
        range('Line height',line,Math.min(1.2,line),Math.max(2.2,line),.05,'×',v=>changeLayout('lineHeight',v)),
        range('Paragraph gap',layout.paragraphEm,Math.min(.5,layout.paragraphEm),Math.max(1.5,layout.paragraphEm),.05,'em',v=>changeLayout('paragraphEm',v)),
        setting('Reading width',seg('Reading width',layout.lineWidthCh,lineWidths,v=>changeLayout('lineWidthCh',v))),
        group('Code',true,font('codeFont','Code font',[...codeFonts.filter(x=>x[0]!=='custom'),['custom:JetBrains Mono','JetBrains Mono'],['menlo-system','Menlo'],['custom:Consolas','Consolas'],['system','Monospace']]),
          range('Code size',layout.codeSize,Math.min(75,layout.codeSize),125,5,'%',v=>changeLayout('codeSize',v)),
          api.ui.switch({label:'Ligatures',checked:layout.ligatures==='on',onChange:on=>changeLayout('ligatures',on?'on':'off')})));
      const tile=(id,name,d,click)=>{const p=d.family==='Current'?null:d[side],on=selected===id;return h('button',{key:id,type:'button',className:'theme rt-tile'+(on?' active':''),'aria-pressed':on,'aria-label':name,onClick:click},h('span',{className:'swatch','aria-hidden':true,style:{background:p?.bg??roleColor('bg'),color:p?.textRoles.heading??roleColor('heading')}},h('strong',{},'Aa'),h('i',{style:{background:p?.accent??roleColor('accent')}}),on&&h('span',{className:'check'},icon(14,'m5 12 4 4L19 6'))),h('span',{className:'personal-name'},name));};
      const native=()=>{rememberPalette();rememberLook();const base=baseDraft(target.theme,target.mode);set({...base,readingLayout:draft.readingLayout,...(draft.unified?{unified:draft.unified}:{})});setActiveLook(null);setPinCustom(false);setHermesBase(null);setEditedType(stableJSON(base.readingLayout)!==stableJSON(draft.readingLayout));say('');};
      const themes=()=>h('div',{className:'rt-view'},
        section('Appearance',seg('Appearance mode',mode,Object.keys(modePaths).map(v=>[v,icon(14,...modePaths[v]),,v[0].toUpperCase()+v.slice(1)]),v=>{setEditedMode(true);change('mode',v);})),
        api.ui.button({label:'Hermes original',className:'native-theme',pressed:current,onClick:native}),
        h('div',{className:'themes rt-tiles'},[...themeTiles,...[...seenRetired].map(v=>[v,v])].map(([v,n])=>tile(v,n,{...preset(v),...bank[v]},()=>{rememberLook();resetPalette(v);})),cardColors&&tile('Custom',uiText(paletteName),cardColors,pickCustom)),damagedRow,conflictRows,
        h('div',{className:'inline-looks'},section('My themes',naming&&!naming.conflict?nameForm:h('button',{type:'button',className:'new-theme rt-add',id:'saveLook',disabled:store.unavailable||store.loading,onClick:()=>{setNaming({draft,editedScale,editedType,editedMode,activeLook,hermesBase,pinCustom});setTitle('');}},uiText('+ New theme'))),
          h('div',{id:'savedList'},store.rows.map(r=>h('div',{key:r.id,className:'personal-card'},tile('look:'+r.name,r.name,look?.name===r.name?draft:lookDrafts.get(r.name)??r.draft,()=>{rememberLook();openLook(r);say('');}),look?.name===r.name&&h('button',{type:'button',className:'delete-theme','aria-label':uiText('Delete {0}',r.name),onClick:()=>pressDelete(r.name)},armed===r.name?uiText('Confirm'):'×'))))));
      const colorsView=()=>h('div',{},roleGroups.map(([title,a,b])=>h('section',{className:'color-group',key:title,'aria-labelledby':'rt-colors-'+a},h('h3',{id:'rt-colors-'+a},uiText(title)),
        h('div',{className:'rolegrid'},allRoles.slice(a,b).map(([k,n])=>h('button',{type:'button',className:'role',key:k,'data-role':k,title:uiText(n)+' · '+roleColor(k),onClick:()=>openColor(k)},h('span',{className:'color-dot','aria-hidden':true,style:{background:roleColor(k)}}),uiText(n)))))),
        (current||hardToRead.length>0)&&h('div',{className:'readability'},current?uiText('Native colors · Bold is editable'):uiText('{0} contrast checks need attention',hardToRead.length),hardToRead.length>0&&button('Fix all',fixAll)),
        !current&&setting('Code colors',seg('Code colors',draft.codeColors===false?'hermes':'theme',[['theme','Theme'],['hermes','Hermes']],v=>set(d=>{const {codeColors,...rest}=d;return v==='hermes'?{...rest,codeColors:false}:rest;}))));
      const layoutView=(section,geometry)=>{
        if(section==='actions')return h('div',{className:'rt-layout'},
          h('div',{className:'layout-reset'},button('Reset layout',()=>{setLayoutDraft(normalizeLayout());changeLayout('spacing','normal');},!layoutDirty&&layout.spacing==='normal','group-reset')),
          h('p',{className:'rt-hint'},uiText('Layout compatibility may change after Hermes updates.')),
          !current&&draft.codexStyle&&button('Disable Codex style',()=>change('codexStyle',false)));
        const tr=t('sampleLocale')==='tr',label=tr?{Conversation:'Sohbet',Appearance:'Görünüm',Behavior:'Davranış'}[section]:section;
        const category=g=>g.section==='Chat'?'Conversation':['wrapCode','tableCopy','wideTables'].includes(g.key)?'Behavior':'Appearance';
        const legacy=layoutGroups.filter(g=>category(g)===section).map(({key})=>h('div',{key},
          toggle(({sidebarEdges:'Sidebar styling',chatScrollbar:'Chat scrollbar',menusDialogs:'Menus & dialogs'})[key]??t(key),layoutDraft[key],()=>{
            say('');setLayoutDraft(l=>({...l,[key]:!l[key]}));
          },key==='chatScrollbar'&&!layoutDraft.sidebarEdges)));
        return group({id:'layout-'+section.toLowerCase(),label},section==='Conversation',
          section==='Conversation'&&setting('Content spacing',seg('Content spacing',layout.spacing,spacings,v=>changeLayout('spacing',v))),
          ...legacy,
          geometry,
          section==='Behavior'&&h('div',{className:'immediate'},h(ShortAnswers,{state:short})));
      };
