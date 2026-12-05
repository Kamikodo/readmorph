      const typography=()=>h('div',{className:'rt-typography'},
        font('bodyFont','Body font',bodyFonts),
        range('Text size',percent,scales[0],scales.at(-1),5,'%',v=>setEditedScale(v),false,v=>scales.includes(v)?v:v>percent?scales.find(s=>s>v):scales.findLast(s=>s<v)),
        range('Line height',line,Math.min(1.2,line),Math.max(2.2,line),.05,'×',v=>changeLayout('lineHeight',v)),
        range('Paragraph gap',layout.paragraphEm,Math.min(.5,layout.paragraphEm),Math.max(1.5,layout.paragraphEm),.05,'em',v=>changeLayout('paragraphEm',v)),
        setting('Reading width',api.ui.segment({label:'Reading width',sizing:'content',value:layout.lineWidthCh,options:lineWidths.map(([value,label,,description])=>({value,label,description})),onChange:v=>changeLayout('lineWidthCh',v)})),
        group('Code',false,font('codeFont','Code font',codeFonts),
          range('Code size',layout.codeSize,Math.min(75,layout.codeSize),125,5,'%',v=>changeLayout('codeSize',v)),
          api.ui.switch({label:'Ligatures',checked:layout.ligatures==='on',onChange:on=>changeLayout('ligatures',on?'on':'off')})));
      // Category reset for the title: the fields on this tab back to the model defaults, in the draft only. Text size is Hermes' own scale, not a model field, so it stays.
      const typeKeys=['bodyFont','lineHeight','paragraphEm','lineWidthCh','codeFont','codeSize','ligatures'];
      const typographyReset=()=>({label:'Reset typography',disabled:current||typeKeys.every(k=>okumaDuzeni.normalize(layout)[k]===okumaDuzeni.defaults[k]),
        run:()=>{setEditedType(true);say('');setFontEdit(null);set(d=>({...d,readingLayout:{...d.readingLayout,...Object.fromEntries(typeKeys.map(k=>[k,okumaDuzeni.defaults[k]]))}}));}});
