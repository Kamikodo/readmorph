
      const section=(text,after)=>h('div',{className:'sectionhead'},typeof text==='string'?uiText(text):text,after);
      const seg=(label,value,opts,choose,disabledReason)=>h('div',{className:'seg',role:'group','aria-label':uiText(label),'aria-describedby':disabledReason||undefined},opts.map(([v,text,,desc])=>h('button',{key:v,type:'button',className:value===v?'active':'','aria-pressed':value===v,'aria-label':typeof text==='string'?undefined:uiText(desc),title:desc&&uiText(desc),disabled:!!disabledReason,onClick:disabledReason?undefined:()=>choose(v)},typeof text==='string'?uiText(text):text)));
      // hint: optional small line under the label; without it the row is the label and the control, as before. hintId names it for aria-describedby.
      // A switch row is one native label, so the text and empty space activate the same control.
      const setting=(label,control,hint,hintId,isSwitch=false)=>{
        const text=typeof label==='string'?uiText(label):label;
        return h(isSwitch?'label':'div',{className:'setting'},
          hint?h('span',{className:'rt-setting-label'},text,h('small',{className:'rt-setting-hint',id:hintId},typeof hint==='string'?uiText(hint):hint)):text,control);
      };
      // reset ({label,disabled,run}): the group's own reset, an icon right after the summary (never inside it), so it shows only while the group is open.
      const group=(spec,open,...children)=>{const {id,label,reset}=typeof spec==='string'?{label:spec}:spec,key=id??(tab+label),shown=folds[key]??open;return h('details',{key,id,className:'rt-v9-fold'+(reset?' rt-has-reset':''),open:shown},h('summary',{onClick:e=>{e.preventDefault();setFolds(f=>({...f,[key]:!(f[key]??open)}));}},uiText(label),icon('chevronRight',{size:12,className:'rt-caret'})),
        reset&&iconButton({icon:'reset',size:'xs',key:'reset',label:reset.label,className:'rt-fold-reset',disabled:reset.disabled,onClick:reset.run}),...children);};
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
        // Said only when there is something to say: a chosen font the system does not have.
        const missing=value!=='keep'&&value!=='system'&&value!=='serif'&&!fontExists(display);
        const begin=()=>{if(!open){setFontDraft(storedText);setFontEdit(key);}};
        const finish=raw=>{const s=cleanFontName(raw).trim(),v=s===storedText?value:opts.find(([,n])=>n.toLowerCase()===s.toLowerCase())?.[0]??(s?'custom:'+s:'keep');if(v!==value)changeLayout(key,v);setFontEdit(null);};
        return h('div',{},setting(h('label',{htmlFor:id},uiText(label)),h('div',{className:'font-picker'},h(sdkKit().Input||'input',{id,className:'font-name',...(sdkKit().Input?{size:'sm'}:{}),role:'combobox','aria-autocomplete':'list','aria-expanded':open,'aria-controls':open?id+'-list':undefined,'aria-activedescendant':open&&at>=0?id+'-'+at:undefined,'aria-describedby':missing?id+'-status':undefined,autoComplete:'off',placeholder:uiText('Select or type'),title:uiText('Select or type'),value:text,
          onFocus:begin,onClick:begin,onChange:e=>{setFontDraft(cleanFontName(e.target.value));setFontEdit(key);},onBlur:e=>{if(open)finish(e.target.value);},onKeyDown:e=>{
            if(e.nativeEvent?.isComposing)return;
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setFontEdit(key);const [v,n]=opts[e.key==='ArrowDown'?(at+1)%opts.length:(at<=0?opts.length-1:at-1)];setFontDraft(v==='keep'?'':n);}
            else if(open&&e.key==='Enter'){e.preventDefault();finish(text);}else if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();setFontEdit(null);}
          }}),open&&h('div',{id:id+'-list',className:'font-options',role:'listbox','aria-label':uiText(label)},opts.map(([v,n],i)=>h('div',{key:v,id:id+'-'+i,role:'option','aria-selected':at===i,onMouseDown:e=>e.preventDefault(),onClick:()=>finish(v==='keep'?'':n)},v==='keep'?uiText('Default'):n))))),missing&&h('p',{id:id+'-status',className:'hint font-status'},uiText('Font not detected · fallback may be used')));
      };
