      const pickerView=()=>{
        const k=colorKey,name=allRoles.find(r=>r[0]===k)[1],stored=roleColor(k),color=rgbaColor(stored)?stored:(previewColor('.chat b','color')??'#808080');
        const alpha=alphaByte(color),opacity=Math.round(alpha/255*100),editableAlpha=!current&&alphaRole(k);
        const update=value=>{setHexDraft(null);setOpacityDraft(null);if(value.toUpperCase()!==stored.toUpperCase())setColor(k,value);};
        const scaleKey=side+k,hsv=pickState?.key===scaleKey&&pickState.hex===color?pickState:toHsv(color,pickState?.h);
        const pick=next=>{const value=colorWithAlpha(fromHsv(next),alpha);setPickState({...next,key:scaleKey,hex:value});update(value);};
        const onHex=e=>setHexDraft(e.target.value);
        const leaveHex=()=>{if(hexDraft!==null){const v=colorText(hexDraft,true);if(roleHex(k,v))update(v);}};
        const invalid=hexDraft!==null&&!roleHex(k,colorText(hexDraft,true));
        const changeOpacity=raw=>{if(!validOpacity(raw))return;update(colorWithAlpha(color,Math.round(Number(raw)/100*255)));};
        const surfaces=current?surfacesFor(side):textGrounds(draft[side]),worst=c=>Math.min(...surfaces.map(s=>contrast(c,s)));
        // On a Hermes theme a color with a known code shows its ratio as information only: Fix cannot change Hermes' own colors (Bold is stored by the panel and keeps Fix).
        const info=current&&k!=='label',known=!current||(hex(stored)&&surfaces.length>0);
        const paint=!current&&palettePaint(draft[side],family,side);
        const ratio=!known?NaN:alphaRole(k)?(!paint?NaN:k==='tableLine'?contrast(color,paint.ground):overlayRatio(k==='tableStripe'?paint.rowInk:draft[side].text,color,paint.ground)):['bg','surface'].includes(k)?Math.min(...['text','muted','accent','heading','label','link','inlineCode'].map(roleColor).map(worst)):k==='sidebar'?contrast(roleColor('text'),color):k==='selection'?contrast(color,legibleInk(color)):worst(color);
        const bad=info?ratio<4.5:hardToRead.includes(side+':'+k)||(!current&&['bg','surface'].includes(k)&&hardToRead.some(x=>x.startsWith(side+':')));
        const ratioText=!Number.isFinite(ratio)?uiText('Contrast unavailable'):k==='tableLine'?uiText('Contrast {0}:1 on the background (a line, no minimum)',ratio.toFixed(1)):uiText('{0} {1}:1 (needs 4.5:1), {2}',uiText(['bg','surface'].includes(k)?'Lowest contrast':'Contrast'),ratio.toFixed(1),uiText(ratio<4.5||bad?'Hard to read':ratio>=7?'Very easy to read':'Easy to read'));
        const fixHere=()=>{say('');setHexDraft(null);if(current){setEditedType(true);set(d=>({...d,[side]:{textRoles:{label:fixInkOn(color,surfacesFor(side))}}}));}else commit(d=>({...d,[side]:fixPalette(d[side],['bg','surface'].includes(k)?undefined:k,family,side)}));};
        const baseValue=paletteBase?(isTextRole(k)?paletteBase[side]?.textRoles?.[k]:paletteBase[side]?.[k]):undefined;
        const atBase=current?(k!=='label'||!hex(draft[side]?.textRoles?.label)):(isTextRole(k)?draft[side].textRoles[k]:draft[side][k])===baseValue;
        const resetColor=()=>{say('');setHexDraft(null);setOpacityDraft(null);if(current){setEditedType(true);set(d=>{const n={...d};delete n[side];return n;});return;}
          commit(d=>{const q={...d[side],textRoles:{...d[side].textRoles}};if(isTextRole(k))q.textRoles[k]=baseValue;else if(baseValue===undefined)delete q[k];else q[k]=baseValue;return {...d,[side]:q};});};

        const backOnEscape=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeColor();}};
        const swatch=(id,label,value)=>h('span',{id,className:'color-dot rt-checker',role:'img','aria-label':uiText(label)+': '+value,title:uiText(label)+': '+value,style:{'--overlay':value}});
        const shownColor=rgbaColor(stored)?formatColor(stored,colorFormat):stored;

        const copy=async()=>{try{await navigator.clipboard.writeText(shownColor);}catch{say('Copy unavailable');}};
        return h('div',{className:'popover open',id:'picker',role:'region','aria-label':uiText('Color editor'),onKeyDown:backOnEscape},
          section(h('span',{id:'roleName'},uiText(name)),[h('button',{key:'back',id:'closePicker',autoFocus:true,'aria-label':uiText('Back to colors'),onClick:closeColor},icon(14,'m15 6-6 6 6 6')),h('button',{key:'reset',id:'resetRole','aria-label':uiText('Restore preset color'),disabled:info||atBase,onClick:resetColor},icon(14,...lucideRotateCCW))]),
          !info&&h('div',{className:'picker-area'},colorPlane(color,hsv,pick)),
          !info&&colorHue(hsv,pick),
          !info&&h('div',{className:'opacity-row'},h('span',{},uiText('Opacity')),h('div',{className:'opacity-strip rt-checker',style:{'--overlay':color.slice(0,7)}},h('input',{type:'range','aria-label':uiText('Opacity'),'aria-valuetext':opacity+'%',min:0,max:100,value:opacity,disabled:!editableAlpha,onChange:e=>changeOpacity(e.target.value)})),
            h('input',{type:'number','aria-label':uiText('Opacity (%)'),'aria-invalid':opacityDraft!==null&&!validOpacity(opacityDraft),min:0,max:100,step:'any',value:opacityDraft??opacity,disabled:!editableAlpha,onChange:e=>setOpacityDraft(e.target.value),onBlur:()=>changeOpacity(opacityDraft),onKeyDown:e=>{if(e.key==='Enter')changeOpacity(opacityDraft);}}),'%'),
          !info&&!editableAlpha&&h('p',{className:'hint'},uiText('This role requires an opaque color.')),
          h('div',{className:'hexrow',role:'group','aria-labelledby':'roleName'},swatch('previousSwatch','Previous color',previousColor),swatch('currentSwatch','Current color',stored),
            h('select',{'aria-label':uiText('Color format'),value:colorFormat,disabled:!rgbaColor(stored)&&info,onChange:e=>{setColorFormat(e.target.value);setHexDraft(null);}},['HEX','RGB','HSL'].map(f=>h('option',{key:f,value:f},f))),
            h('input',{'aria-label':uiText(colorFormat+' color'),spellCheck:false,readOnly:info,maxLength:96,'aria-invalid':invalid,'aria-describedby':invalid?'hexError':undefined,value:hexDraft??(info?shownColor:formatColor(color,colorFormat)),onChange:onHex,onBlur:leaveHex,onKeyDown:e=>{if(e.key==='Enter')leaveHex();}}),
            colorDrop(alpha,update,say,info),
            h('button',{'aria-label':uiText('Copy color'),title:uiText('Copy color'),disabled:!rgbaColor(stored)||invalid,onClick:copy},icon(14,'M8 8h12v12H8z','M5 16H4V4h12v1'))),
          invalid&&h('p',{id:'hexError',role:'alert'},uiText(colorText(hexDraft,true)?'This role requires an opaque color.':'Enter a valid color.')),
          h('div',{className:'contrast'},uiText(editableAlpha?'On the chat background':'Contrast'),h('span',{id:'ratio'},Number.isFinite(ratio)?ratio.toFixed(2)+':1':'—'),bad&&!info&&button('Fix',fixHere)),h('p',{className:'hint',id:'contrastHint'},ratioText,bad&&editableAlpha&&alpha<255?' '+uiText('Change opacity or the text color.') : ''));
      };
