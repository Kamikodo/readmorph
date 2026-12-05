      const pickerView=()=>{
        const k=colorKey,name=allRoles.find(r=>r[0]===k)[1],stored=roleColor(k),color=rgbaColor(stored)?stored:(cssHex(stored)??previewColor('.chat b','color')??'#808080');
        const alpha=alphaByte(color),opacity=Math.round(alpha/255*100),editableAlpha=!current&&alphaRole(k);
        const update=value=>{setHexDraft(null);setOpacityDraft(null);if(value.toUpperCase()!==stored.toUpperCase())setColor(k,value);};
        const scaleKey=side+k,hsv=pickState?.key===scaleKey&&pickState.hex===color?pickState:toHsv(color,pickState?.h);
        const pick=next=>{const value=colorWithAlpha(fromHsv(next),alpha);setPickState({...next,key:scaleKey,hex:value});update(value);};
        const onHex=e=>setHexDraft(e.target.value);
        const leaveHex=()=>{if(hexDraft!==null){const v=colorText(hexDraft,true);if(roleHex(k,v))update(v);}};
        const hexError=pickerDraftProblem(k,hexDraft,null),invalid=!!hexError,opacityError=pickerDraftProblem(k,null,opacityDraft);
        const changeOpacity=raw=>{if(!validOpacity(raw))return;update(colorWithAlpha(color,Math.round(Number(raw)/100*255)));};
        const info=current&&k!=='label',surfaces=current?surfacesFor(side):[];
        // Original is owned by Hermes. Only report a known text ink on known opaque surfaces.
        const pair=!current?previewWorstPair(draft,side,typeof layoutDraft==='undefined'?undefined:layoutDraft,k):
          hex(stored)&&['text','muted','heading','label','link','inlineCode','error'].includes(k)?surfaces.map((bg,i)=>({ink:k,bg:i?'surface':'bg',ratio:contrast(stored,bg)})).sort((a,b)=>a.ratio-b.ratio)[0]:null;
        const ratio=invalid||opacityError||previewSystemColors(draft)?NaN:pair?.ratio??NaN;
        const bad=info?ratio<4.5:(!current&&k!=='tableLine'&&ratio<4.5)||hardToRead.includes(side+':'+k)||(!current&&['bg','surface'].includes(k)&&hardToRead.some(x=>x.startsWith(side+':')));
        const measured=Number.isFinite(ratio),hint=k==='tableLine'?uiText('Decorative line · no minimum'):ratio<4.5?uiText('Minimum 4.5:1')+' · '+uiText('Hard to read'):'';
        // Fix leaves the picker once the color passes; a keyboard press then lands on the field that shows the repaired value.
        const fixHere=e=>{say('');setHexDraft(null);if(current){setEditedType(true);set(d=>({...d,[side]:{textRoles:{label:fixInkOn(color,surfacesFor(side))}}}));}else repair([side],k);if(byKeys(e))refocus('#picker .hexrow input');};
        const baseValue=paletteBase?(isTextRole(k)?paletteBase[side]?.textRoles?.[k]:paletteBase[side]?.[k]):undefined;
        const atBase=current?(k!=='label'||!hex(draft[side]?.textRoles?.label)):(isTextRole(k)?draft[side].textRoles[k]:draft[side][k])===baseValue;
        const resetColor=()=>{say('');setHexDraft(null);setOpacityDraft(null);if(current){setEditedType(true);set(d=>{const n={...d};delete n[side];return n;});return;}
          commit(d=>{const q={...d[side],textRoles:{...d[side].textRoles}};if(isTextRole(k))q.textRoles[k]=baseValue;else if(baseValue===undefined)delete q[k];else q[k]=baseValue;return {...d,[side]:q};});};

        // An open format list closes itself first and marks the key handled.
        const backOnEscape=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();closeColor();}};
        const swatch=(id,label,value)=>h('div',{className:'rt-swatch'},h('span',{id,className:'color-dot rt-checker',role:'img','aria-label':uiText(label)+': '+value,title:uiText(label)+': '+value,style:{'--overlay':value}}),h('small',{},uiText(label)));
        const shownColor=rgbaColor(stored)?formatColor(stored,colorFormat):stored;

        const copy=async()=>{try{await navigator.clipboard.writeText(shownColor);}catch{say('Copy unavailable');}};
        // Back keeps a plain title: it takes focus on open, where a focus tooltip would pop up every time.
        return h('div',{className:'popover open',id:'picker',role:'region','aria-label':uiText('Color editor'),onKeyDown:backOnEscape},
          section(h('span',{id:'roleName'},uiText(name)),[sdkButton({key:'back',id:'closePicker',autoFocus:true,className:'rt-icon-button',size:'icon-xs','aria-label':uiText('Back to colors'),title:uiText('Back to colors'),onClick:closeColor,children:icon('chevronLeft',{size:16})}),iconButton({key:'reset',id:'resetRole',icon:'reset',label:'Restore preset color',size:'xs',disabled:info||atBase,onClick:resetColor})]),
          !info&&h('div',{className:'picker-area'},colorPlane(color,hsv,pick)),
          !info&&colorHue(hsv,pick),
          editableAlpha&&h('div',{className:'opacity-row'},h('span',{},uiText('Opacity')),h('div',{className:'opacity-strip rt-checker',style:{'--overlay':color.slice(0,7)}},h('input',{type:'range','aria-label':uiText('Opacity'),'aria-valuetext':opacity+'%',min:0,max:100,value:opacity,onChange:e=>changeOpacity(e.target.value)})),
            colorField({type:'number','aria-label':uiText('Opacity (%)'),'aria-invalid':!!opacityError,'aria-describedby':opacityError?'opacityError':undefined,min:0,max:100,step:'any',value:opacityDraft??opacity,onChange:e=>setOpacityDraft(e.target.value),onBlur:()=>changeOpacity(opacityDraft),onKeyDown:e=>{if(e.key==='Enter')changeOpacity(opacityDraft);}}),'%'),
          editableAlpha&&opacityError&&h('p',{id:'opacityError',role:'alert',tabIndex:0},uiText(opacityError)),
          info&&h('p',{className:'hint'},uiText('Native colors · Bold is editable')),
          h('div',{className:'rt-picker-swatches'},swatch('previousSwatch','Previous color',previousColor),swatch('currentSwatch','Current color',stored)),
          h('div',{className:'hexrow',role:'group','aria-labelledby':'roleName'},
            colorFormatList(colorFormat,f=>{setColorFormat(f);setHexDraft(null);},!rgbaColor(stored)&&info),
            h('span',{className:'rt-code'},colorField({'aria-label':uiText(colorFormat+' color'),spellCheck:false,readOnly:info,maxLength:96,'aria-invalid':invalid,'aria-describedby':invalid?'hexError':undefined,value:hexDraft??(info?shownColor:formatColor(color,colorFormat)),onChange:onHex,onBlur:leaveHex,onKeyDown:e=>{if(e.key==='Enter')leaveHex();}}),
            colorDrop(alpha,update,say,info),
            iconButton({icon:'copy',label:'Copy color',size:'xs',disabled:!rgbaColor(stored)||invalid,onClick:copy}))),
          invalid&&h('p',{id:'hexError',role:'alert',tabIndex:0},uiText(hexError)),
          // Same order as the Colors contrast block: ratio, then the pair; Fix at the row end.
          h('div',{className:'contrast'},measured?[h('span',{key:'r',id:'ratio',className:'rt-ratio'},ratio.toFixed(2)+':1'),h('span',{key:'p'},contrastPairLabel(pair))]:uiText('Contrast unavailable'),bad&&!info&&button('Fix',fixHere)),
          measured&&hint&&h('p',{className:'hint',id:'contrastHint'},hint,bad&&editableAlpha&&alpha<255?' '+uiText('Change opacity or the text color.') : ''));
      };
