
      const nameForm=naming&&h('form',{className:'look-name','aria-label':naming.conflict?t('rename'):uiText('New theme'),onSubmit:e=>{e.preventDefault();if(nameReady)createLook();},onKeyDown:e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stopNaming();}}},
        h(sdkKit().Input||'input',{id:'rt-new-name',autoFocus:true,maxLength:24,...(sdkKit().Input?{size:'sm'}:{}),placeholder:uiText('Theme name'),'aria-label':uiText('New theme name'),'aria-invalid':duplicate,'aria-describedby':duplicate?'rt-name-error':undefined,value:title,onChange:e=>setTitle(e.target.value)}),
        sdkButton({type:'submit',className:'primary',variant:'default',disabled:!nameReady,children:naming.conflict?t('rename'):uiText('Create')}),button('Cancel',()=>stopNaming(),false,undefined,'ghost'),
        duplicate?h('small',{role:'alert',id:'rt-name-error'},t('conflict')):notice==='Not saved'&&h('small',{role:'alert'},t('notSaved')));
      // The notice and its Remove have a row of their own under the title, so Restore defaults is never squeezed; the row is there only while damage is.
      const removeArmed=armed===DAMAGED,removeLabel=removeArmed?uiText('Press again to remove damaged records'):uiText('Remove damaged records');
      const damagedRow=store.unavailable?h('p',{role:'alert'},uiText('Saved themes are unavailable. Reopen settings after checking your backup.')):store.damaged&&h('div',{className:'rt-damaged'},h('small',{role:'status',className:'rt-warn rt-skipped',title:uiText('Damaged records were skipped. Valid records were kept.')},uiText('⚠ Damaged records skipped'),h('span',{style:{position:'absolute',width:1,height:1,overflow:'hidden',clip:'rect(0 0 0 0)',whiteSpace:'nowrap'}},uiText('. Valid records were kept.'))),
        store.snapshot&&hasDamaged(store.snapshot.raw)&&withTip(removeLabel,h('button',{type:'button',className:'rt-removebad','data-armed':removeArmed,'aria-label':removeLabel,...tipProps(removeLabel),onClick:pressRemoveDamaged,onPointerLeave:disarm,onBlur:disarm},uiText('Remove'))));
      const paletteBase=hermesBase??look?.draft??(current?null:preset(family));
      const conflictRows=store.conflicts.map(c=>h('div',{key:c.at,className:'rt-damaged'},h('span',{},t('conflict')+': '+c.name),naming?.conflict===c?nameForm:button(t('rename'),()=>{say('');setNaming({conflict:c});setTitle(c.name);})));
      const section=(text,after)=>h('div',{className:'sectionhead'},typeof text==='string'?uiText(text):text,after);
      const seg=(label,value,opts,choose,disabledReason)=>h('div',{className:'seg',role:'group','aria-label':uiText(label),'aria-describedby':disabledReason||undefined},opts.map(([v,text,,desc])=>h('button',{key:v,type:'button',className:value===v?'active':'','aria-pressed':value===v,'aria-label':typeof text==='string'?undefined:uiText(desc),title:desc&&uiText(desc),disabled:!!disabledReason,onClick:disabledReason?undefined:()=>choose(v)},typeof text==='string'?uiText(text):text)));
      const setting=(label,control)=>h('div',{className:'setting'},typeof label==='string'?uiText(label):label,control);
      const group=(spec,open,...children)=>{const {id,label}=typeof spec==='string'?{label:spec}:spec,key=id??(tab+label),shown=folds[key]??open,Caret=sdkKit().DisclosureCaret;return h('details',{key,id,className:'rt-v9-fold',open:shown},h('summary',{onClick:e=>{e.preventDefault();setFolds(f=>({...f,[key]:!(f[key]??open)}));}},uiText(label),Caret&&h(Caret,{open:shown,className:'rt-caret'})),...children);};
      const range=(label,value,min,max,step,unit,update,disabled=false,resolve=n=>n)=>{
        const lang=panelLocale(),formatted=value.toLocaleString(lang),id='rt-range-'+label.replace(/\s+/g,'-');
        const commit=e=>{const input=e.target,n=input.valueAsNumber;
          const next=!Number.isFinite(n)||n===value?value:resolve(+Math.min(max,Math.max(min,min+Math.round((n-min)/step)*step)).toFixed(2));
          input.value=next;if(next!==value)update(next);
        };
        const Field=sdkKit().Input,shown=step<1&&h('span',{className:'localized-number','aria-hidden':true},formatted),unitText=unit&&h('span',{className:'unit',id:id+'-unit'},unit);
        // Never remounted, so Enter commits and the keyboard stays here; the field takes the stored value only when that changes, which keeps a draft through unrelated renders.
        const field={ref:node=>{if(node&&node.rtValue!==value)node.value=node.rtValue=value;},type:'number',lang,disabled,min,max,step,defaultValue:value,'aria-label':uiText('{0} value',uiText(label)),'aria-describedby':unit?id+'-unit':undefined,onBlur:commit,onKeyDown:e=>{if(e.key==='Enter')commit(e);}};
        return h('div',{className:'range'},h('div',{className:'labels'},h('label',{htmlFor:id},uiText(label)),h('div',{className:'numeric'},
          // SDK field: the locale-formatted value shows in the suffix beside the unit while the raw digits stay transparent.
          ...(Field?[h(Field,{...field,size:'sm',suffix:(shown||unitText)&&h('span',{className:'rt-suffix'},shown,unitText)})]:[h('input',field),shown,unitText]))),
          h('input',{id,type:'range',disabled,'aria-label':uiText(label),'aria-valuetext':formatted+(unit??''),min,max,step,value,style:{'--fill':(max>min?100*(value-min)/(max-min):0)+'%'},onChange:e=>update(resolve(+e.target.value))}));
      };
      const font=(key,label,opts)=>{
        const value=layout[key],display=opts.find(([v])=>v===value)?.[1]??okumaDuzeni.customFontName(value)??retiredCodeFonts[value]??'Default';
        const open=fontEdit===key,id='rt-font-'+key,storedText=value==='keep'?'':display,text=open?fontDraft:storedText,at=opts.findIndex(([,s])=>s.toLowerCase()===(text||'Default').toLowerCase());
        const begin=()=>{if(!open){setFontDraft(storedText);setFontEdit(key);}};
        const finish=raw=>{const s=cleanFontName(raw).trim(),v=s===storedText?value:opts.find(([,n])=>n.toLowerCase()===s.toLowerCase())?.[0]??(s?'custom:'+s:'keep');if(v!==value)changeLayout(key,v);setFontEdit(null);};
        return h('div',{},setting(h('label',{htmlFor:id},uiText(label)),h('div',{className:'font-picker'},h(sdkKit().Input||'input',{id,className:'font-name',...(sdkKit().Input?{size:'sm'}:{}),role:'combobox','aria-autocomplete':'list','aria-expanded':open,'aria-controls':open?id+'-list':undefined,'aria-activedescendant':open&&at>=0?id+'-'+at:undefined,'aria-describedby':value!=='keep'?id+'-status':undefined,autoComplete:'off',placeholder:uiText('Select or type'),title:uiText('Select or type'),value:text,
          onFocus:begin,onClick:begin,onChange:e=>{setFontDraft(cleanFontName(e.target.value));setFontEdit(key);},onBlur:e=>{if(open)finish(e.target.value);},onKeyDown:e=>{
            if(e.nativeEvent?.isComposing)return;
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setFontEdit(key);const [v,n]=opts[e.key==='ArrowDown'?(at+1)%opts.length:(at<=0?opts.length-1:at-1)];setFontDraft(v==='keep'?'':n);}
            else if(open&&e.key==='Enter'){e.preventDefault();finish(text);}else if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();setFontEdit(null);}
          }}),open&&h('div',{id:id+'-list',className:'font-options',role:'listbox','aria-label':uiText(label)},opts.map(([v,n],i)=>h('div',{key:v,id:id+'-'+i,role:'option','aria-selected':at===i,onMouseDown:e=>e.preventDefault(),onClick:()=>finish(v==='keep'?'':n)},v==='keep'?uiText('Default'):n))))),value!=='keep'&&h('p',{id:id+'-status',className:'hint font-status'},(value==='system'||value==='serif'||fontExists(display))?uiText('Font appears available'):uiText('Font not detected · fallback may be used')));
      };
      const typography=()=>h('div',{},h('h3',{className:'sectionhead'},uiText('Text')),
        font('bodyFont','Body font',bodyFonts),
        range('Text size',percent,scales[0],scales.at(-1),5,'%',v=>setEditedScale(v),false,v=>scales.includes(v)?v:v>percent?scales.find(s=>s>v):scales.findLast(s=>s<v)),
        range('Line height',line,Math.min(1.2,line),Math.max(2.2,line),.05,'×',v=>changeLayout('lineHeight',v)),
        range('Paragraph gap',layout.paragraphEm,Math.min(.5,layout.paragraphEm),Math.max(1.5,layout.paragraphEm),.05,'em',v=>changeLayout('paragraphEm',v)),
        setting('Reading width',api.ui.segment({label:'Reading width',sizing:'content',value:layout.lineWidthCh,options:lineWidths.map(([value,label,,description])=>({value,label,description})),onChange:v=>changeLayout('lineWidthCh',v)})),
        group('Code',false,font('codeFont','Code font',codeFonts),
          range('Code size',layout.codeSize,Math.min(75,layout.codeSize),125,5,'%',v=>changeLayout('codeSize',v)),
          api.ui.switch({label:'Ligatures',checked:layout.ligatures==='on',onChange:on=>changeLayout('ligatures',on?'on':'off')})));
      const tile=(id,name,d,click)=>{const p=d.family==='Current'?null:d[side],on=selected===id;return h('button',{key:id,type:'button',className:'theme rt-tile'+(on?' active':''),'aria-pressed':on,'aria-label':name,onClick:click},h('span',{className:'swatch','aria-hidden':true,style:{background:p?.bg??roleColor('bg'),color:p?.textRoles.heading??roleColor('heading')}},h('strong',{},'Aa'),h('i',{style:{background:p?.accent??roleColor('accent')}}),h('i',{style:{background:p?.muted??roleColor('muted')}}),on&&h('span',{className:'check'},icon(14,'m5 12 4 4L19 6'))),h('span',{className:'personal-name'},name));};
      const native=()=>{rememberPalette();rememberLook();const base=baseDraft(target.theme,target.mode);set({...base,readingLayout:draft.readingLayout,...(draft.unified?{unified:draft.unified}:{})});setActiveLook(null);setPinCustom(false);setHermesBase(null);setEditedType(stableJSON(base.readingLayout)!==stableJSON(draft.readingLayout));say('');};
      const themes=()=>{const originalNote=current?(panelLocale()==='tr'?'Özgün temanın görünüm modunu Hermes belirler.':'Hermes controls the mode for its original theme.'):'';return h('div',{className:'rt-view'},
        api.ui.segment({label:'Appearance mode',value:mode,options:Object.keys(modePaths).map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)})),onChange:v=>{setEditedMode(true);change('mode',v);},disabledReason:current&&'rt-original-mode'}),
        // One line kept in both states (empty when a palette is chosen), so choosing Hermes original moves nothing.
        h('p',{id:'rt-original-mode',className:'hint rt-mode-hint',title:originalNote||undefined},originalNote),
        api.ui.button({label:'Hermes original',className:'native-theme',pressed:current&&selected===null,onClick:native}),
        h('div',{className:'themes rt-tiles'},[...themeTiles,...[...seenRetired].map(v=>[v,v])].map(([v,n])=>tile(v,n,{...preset(v),...bank[v]},()=>{rememberLook();resetPalette(v);})),cardColors&&tile('Custom',uiText(paletteName),cardColors,pickCustom)),damagedRow,conflictRows,
        h('div',{className:'inline-looks'},section('My themes',naming&&!naming.conflict?nameForm:h('button',{type:'button',className:'new-theme rt-add',id:'saveLook',disabled:store.unavailable||store.loading,onClick:()=>{setNaming({draft,editedScale,editedType,editedMode,activeLook,hermesBase,pinCustom});setTitle('');}},uiText('+ New theme'))),
          h('div',{id:'savedList'},store.rows.map(r=>h('div',{key:r.id,className:'personal-card'},tile('look:'+r.name,r.name,look?.name===r.name?draft:lookDrafts.get(r.name)??r.draft,()=>{rememberLook();openLook(r);say('');}),look?.name===r.name&&h('button',{type:'button',className:'delete-theme','aria-label':uiText('Delete {0}',r.name),onClick:()=>pressDelete(r.name)},armed===r.name?uiText('Confirm'):'×'))))))};
      const colorsView=()=>h('div',{},roleGroups.map(([title,a,b])=>h('section',{className:'color-group',key:title,'aria-labelledby':'rt-colors-'+a},h('h3',{id:'rt-colors-'+a},uiText(title)),
        h('div',{className:'rolegrid'},allRoles.slice(a,b).map(([k,n])=>{const tip=uiText(n)+' · '+roleColor(k);return withTip(tip,h('button',{type:'button',className:'role',key:k,'data-role':k,...tipProps(tip),onClick:()=>openColor(k)},h('span',{className:'color-dot','aria-hidden':true,style:{background:roleColor(k)}}),uiText(n)),k);})))),
        (current||hardToRead.length>0)&&h('div',{className:'readability'},current?uiText('Native colors · Bold is editable'):uiText('{0} contrast checks need attention',hardToRead.length),hardToRead.length>0&&button('Fix all',fixAll)),
        !current&&setting('Code colors',api.ui.segment({label:'Code colors',value:draft.codeColors===false?'hermes':'theme',options:[{value:'theme',label:'Theme'},{value:'hermes',label:'Hermes'}],onChange:v=>set(d=>{const {codeColors,...rest}=d;return v==='hermes'?{...rest,codeColors:false}:rest;})})));
      const layoutView=ui=>h(unifiedLayoutControls,{h,t,ui,draft,change,current,layout,changeLayout,
        layoutDraft,setLayoutDraft,layoutDirty,say,
        shortAnswers:h(ShortAnswers,{state:short})});
