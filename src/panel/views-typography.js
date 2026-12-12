      const basePx=textBasePx(),pxStep=basePx===14 ? .1 : .05;
      const toPx=scale=>+(Math.round(scale*basePx/100/pxStep)*pxStep).toFixed(2);
      const defaultPx=toPx(110).toLocaleString(panelLocale());
      const typography=()=>h('div',{className:'rt-typography'},
        font('bodyFont','Body font',bodyFonts),
        range('Text size',toPx(percent),toPx(80),toPx(175),pxStep,'px',v=>setEditedScale(scaleFromPx(v,basePx))),
        // Keep the default action in place when the slider moves.
        h('div',{className:'setting rt-size-hint'},h('span',{'aria-hidden':true}),h('div',{className:'rt-size-hint-body'},h('span',{className:'rt-setting-hint',id:'rt-hint-recommend'},uiText('Hermes default')),sdkButton({label:uiText('Use {0} px',defaultPx),className:'rt-recommend rt-text-action','aria-describedby':'rt-hint-recommend',disabled:percent===110,onClick:e=>{const size=e?.currentTarget?.closest?.('.setting')?.previousElementSibling?.querySelector?.('input,button');setEditedScale(110);size?.focus?.();}}))),
        range('Line height',line,Math.min(1.2,line),Math.max(2.2,line),.05,'×',v=>changeLayout('lineHeight',v)),
        range('Paragraph gap',layout.paragraphEm,Math.min(.5,layout.paragraphEm),Math.max(1.5,layout.paragraphEm),.05,'em',v=>changeLayout('paragraphEm',v)),
        setting('Reading width',api.ui.segment({label:'Reading width',sizing:'content',value:layout.lineWidthCh,options:lineWidths.map(([value,label,,description])=>({value,label,description})),onChange:v=>changeLayout('lineWidthCh',v)})),
        // V6.12: Code is a fold (closed until opened; Search opens it to reach a code setting).
        h('div',{className:'rt-type-code'},api.ui.group({id:'type-code',label:'Code',children:[font('codeFont','Code font',codeFonts),
          range('Code size',layout.codeSize,Math.min(75,layout.codeSize),125,5,'%',v=>changeLayout('codeSize',v)),
          api.ui.switch({label:'Ligatures',checked:layout.ligatures==='on',onChange:on=>changeLayout('ligatures',on?'on':'off')})]})));
      // Category reset for the title: the fields on this tab back to the model defaults, in the draft only. Text size is Hermes' own scale, not a model field, so it stays.
      const typeKeys=['bodyFont','lineHeight','paragraphEm','lineWidthCh','codeFont','codeSize','ligatures'];
      const typographyReset=()=>({label:'Reset typography',disabled:current||typeKeys.every(k=>okumaDuzeni.normalize(layout)[k]===okumaDuzeni.defaults[k]),
        run:()=>{setEditedType(true);say('');setFontEdit(null);set(d=>({...d,readingLayout:{...d.readingLayout,...Object.fromEntries(typeKeys.map(k=>[k,okumaDuzeni.defaults[k]]))}}));}});
