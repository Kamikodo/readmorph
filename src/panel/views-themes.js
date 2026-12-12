      const nameForm=naming&&h('form',{key:'name',className:'look-name','aria-label':naming.conflict?t('rename'):uiText('New theme'),onSubmit:e=>{e.preventDefault();if(nameReady)createLook();},onKeyDown:e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stopNaming();}}},
        h(sdkKit().Input||'input',{id:'rt-new-name',autoFocus:true,maxLength:24,...(sdkKit().Input?{size:'sm'}:{}),placeholder:uiText('Theme name'),'aria-label':uiText('New theme name'),'aria-invalid':duplicate,'aria-describedby':duplicate?'rt-name-error':undefined,value:title,onChange:e=>setTitle(e.target.value)}),
        sdkButton({type:'submit',className:'rt-secondary',variant:'outline',disabled:!nameReady,children:naming.conflict?t('rename'):uiText('Create')}),button('Cancel',()=>stopNaming(),false,undefined,'ghost'),
        duplicate?h('small',{role:'alert',id:'rt-name-error'},t('conflict')):notice==='Not saved'&&h('small',{role:'alert'},t('notSaved')));
      // The notice and its Remove have a row of their own under the title, so Restore defaults is never squeezed; the row is there only while damage is.
      const removeArmed=armed===DAMAGED,removeLabel=removeArmed?uiText('Press again to remove damaged records'):uiText('Remove damaged records');
      const damagedRow=store.unavailable?h('p',{role:'alert'},uiText('Saved themes are unavailable. Reopen settings after checking your backup.')):store.damaged&&h('div',{className:'rt-damaged'},h('small',{role:'status',className:'rt-warn rt-skipped',title:uiText('Damaged records were skipped. Valid records were kept.')},uiText('⚠ Damaged records skipped'),h('span',{style:{position:'absolute',width:1,height:1,overflow:'hidden',clip:'rect(0 0 0 0)',whiteSpace:'nowrap'}},uiText('. Valid records were kept.'))),
        store.snapshot&&hasDamaged(store.snapshot.raw)&&withTip(removeLabel,h('button',{type:'button',className:'rt-removebad','data-armed':removeArmed,'aria-label':removeLabel,...tipProps(removeLabel),onClick:pressRemoveDamaged,onPointerLeave:disarm,onBlur:disarm},uiText('Remove'))));
      const conflictRows=store.conflicts.map(c=>h('div',{key:c.at,className:'rt-damaged'},h('span',{},t('conflict')+': '+c.name),naming?.conflict===c?nameForm:button(t('rename'),()=>{say('');setNaming({conflict:c});setTitle(c.name);})));
      // Current-family cards always represent the original theme, even while editing a different palette.
      const swatch=(p,on,name)=>{
        const original=p?null:tokensFor(nativeMode);
        const bg=p?.bg??original?.background,known=hex(bg);
        const dots=['heading','link','inlineCode'].map(k=>p?p.textRoles[k]:original?.[liveToken[k]]);
        const ink=known?legibleInk(bg):null,neutral=ink==='#FFFFFF'?'#EEEEF0':'#202125';
        const style={background:known?bg:'var(--rt-field-bg)',color:known?(contrast(neutral,bg)>=4.5?neutral:ink):'var(--rt-text)'};
        if(on&&known){
          const brand=appearance.theme?.colors?.primary;
          const accent=hex(brand)?brand:(ink==='#FFFFFF'?'#A4C5F5':'#345E99');
          style['--rt-card-mark']=[accent,mixHex(accent,ink,.35),mixHex(accent,ink,.7),ink].find(c=>contrast(c,bg)>=3);
        }
        return h('span',{key:'swatch',className:'swatch','aria-hidden':true,style},
          h('strong',{},name),on&&h('span',{className:'rt-check'},icon('check',{size:14})),
          known&&dots.every(hex)&&h('span',{key:'dots',className:'rt-dots'},dots.map((color,i)=>h('b',{key:i,style:{background:color}}))));
      };
      const tile=(id,name,d,click)=>{const on=selected===id;return h('button',{key:id,type:'button',className:'theme rt-tile'+(on?' active':''),'aria-pressed':on,'aria-label':name,onClick:click},swatch(d.family==='Current'?null:d[side],on,name));};
      const native=()=>{rememberPalette();rememberLook();const base=baseDraft(target.theme,target.mode);set({...base,readingLayout:draft.readingLayout,...(draft.unified?{unified:draft.unified}:{})});setActiveLook(null);setPinCustom(false);setHermesBase(null);setEditedType(stableJSON(base.readingLayout)!==stableJSON(draft.readingLayout));say('');};
      // Monitor/Sun/Moon sit at the right of the Themes title row (the shell draws it); the lock reason shares that row, so neither state adds or removes a line.
      // Locked segments stay focusable (aria-disabled) so keyboard and tooltip users still meet the reason.
      const modeIcons={system:'monitor',light:'sun',dark:'moon'};
      // One short visible line; the full reason is the tooltip and, via the hidden span, the group's description.
      const themeMode=()=>{const tr=panelLocale()==='tr',originalNote=current?(tr?'Özgün temanın görünüm modunu Hermes belirler.':'Hermes controls the mode for its original theme.'):'';
        return [h('span',{key:'label',className:'rt-mode-label','aria-hidden':true},uiText('Appearance')),h('p',{key:'note',id:'rt-original-mode',className:'hint rt-mode-hint',title:originalNote||undefined},current?[h('span',{key:'short','aria-hidden':true},tr?'Modu Hermes belirler':'Mode set by Hermes'),h('span',{key:'full',className:'rt-sr'},originalNote)]:''),
          h('div',{key:'mode',role:'group',className:'rt-mode-seg','aria-label':uiText('Appearance mode'),'aria-describedby':current?'rt-original-mode':undefined},
            Object.keys(modePaths).map(v=>{const name=uiText(v[0].toUpperCase()+v.slice(1));return withTip(name,h('button',{key:v,type:'button',className:'rt-mode-option','aria-label':name,...tipProps(name),'aria-pressed':mode===v,'aria-disabled':current||undefined,onClick:current?undefined:()=>{setEditedMode(true);change('mode',v);}},icon(modeIcons[v],{size:14})),v);}))];};
      // files: the shell passes a maker for the theme-file actions (Import, Export and the import review), which join the My themes heading row.
      const themes=files=>{
        const open=store.rows.find(r=>look?.name===r.name),deleteArmed=!!open&&armed===open.name,deleteLabel=open?uiText(deleteArmed?'Press again to delete {0}':'Delete {0}',open.name):uiText('Delete theme');
        // Hermes original and eight presets are one 3×3 block. A retired theme (Pastel, Moss, Contrast) shows in the row block
        // below only while it is the selected theme, so the selection is never invisible. Custom is the first card of My themes.
        const main=themeTiles,more=[...seenRetired].map(v=>tile(v,v,{...preset(v),...bank[v]},()=>{rememberLook();resetPalette(v);}));
        return h('div',{className:'rt-view rt-themes-view'},
        h('div',{className:'themes rt-tiles'},
          sdkButton({key:'native',className:'native-theme','aria-pressed':current&&selected===null,'aria-label':uiText('Hermes original'),onClick:native,children:[swatch(null,current&&selected===null,uiText('Hermes original'))]}),
          main.map(([v,n])=>tile(v,n,{...preset(v),...bank[v]},()=>{rememberLook();resetPalette(v);}))),
        more.length>0&&h('div',{className:'themes rt-tiles rt-tiles-more'},more),damagedRow,conflictRows,
        // My themes: one heading row. Delete (only while a personal theme is open; first in the group, so nothing after it moves), then Import and
        // Export, then New. The import review opens under the heading (the heading row wraps). While a new theme is named, the name form takes the row.
        h('div',{className:'inline-looks'},section('My themes',(make=>files?files(make):make.nameForm||h('div',{className:'rt-look-actions'},make.before,make.after))({nameForm:naming&&!naming.conflict?nameForm:null,
            before:open&&iconButton({key:'delete',icon:'trash',label:deleteLabel,size:'xs',className:'delete-theme'+(deleteArmed?' rt-armed':''),disabled:!!naming,onClick:()=>pressDelete(open.name)}),
            after:[iconButton({key:'new',icon:'plus',label:'New theme',size:'xs',id:'saveLook',className:'new-theme rt-add',disabled:store.unavailable||store.loading,onClick:()=>{setNaming({draft,editedScale,editedType,editedMode,activeLook,hermesBase,pinCustom});setTitle('');}}),
              h('span',{key:'status',role:'status',className:'rt-sr'},deleteArmed?deleteLabel:'')]})),
          h('div',{id:'savedList'},cardColors&&h('div',{key:'custom-palette',className:'personal-card'},tile('Custom',uiText(paletteName),cardColors,pickCustom)),store.rows.map(r=>h('div',{key:r.id,className:'personal-card'},tile('look:'+r.name,r.name,look?.name===r.name?draft:lookDrafts.get(r.name)??r.draft,()=>{rememberLook();openLook(r);say('');}))))))};
