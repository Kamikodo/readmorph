      // CO-01: a role's value, read-only, at the row end (11px quiet mono). Not part of the button's name, which stays the role (search, assistive technology); the tooltip keeps the value.
      const roleValueText=value=>/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value??'')&&h('span',{className:'rt-role-hex','aria-hidden':true},value.toUpperCase());
      const paletteBase=hermesBase??look?.draft??(current?null:preset(family));
      // V6.12: which palette the roles edit (the light or the dark one) is said first.
      const colorsView=()=>h('div',{className:'rt-colors'},setting('Palette',h('span',{className:'rt-palette-side','data-side':side},uiText(side==='dark'?'Dark':'Light'))),roleGroups.map(([title,a,b])=>h('section',{className:'color-group',key:title,'aria-labelledby':'rt-colors-'+a},section(h('h3',{id:'rt-colors-'+a},uiText(title))),
        h('div',{className:'rolegrid'},allRoles.slice(a,b).map(([k,n])=>{const tip=uiText(n)+' · '+roleColor(k);return withTip(tip,h('button',{type:'button',className:'role',key:k,'data-role':k,...tipProps(tip),onClick:()=>openColor(k)},h('span',{className:'color-dot','aria-hidden':true,style:{background:roleColor(k)}}),h('span',{className:'rt-role-name'},uiText(n))),k);})))),
        !current&&setting('Code colors',api.ui.segment({label:'Code colors',value:draft.codeColors===false?'hermes':'theme',options:[{value:'theme',label:'Theme'},{value:'hermes',label:'Hermes'}],onChange:v=>set(d=>{const {codeColors,...rest}=d;return v==='hermes'?{...rest,codeColors:false}:rest;})})),
        current&&h('div',{className:'readability'},uiText('Native colors. Bold is editable.')));
      // Category reset for the title: every role back to the selected theme's preset color on this side, like each role's Restore preset color. Draft only.
      const colorsReset=()=>{const keys=allRoles.map(([k])=>k),own=(o,k)=>isTextRole(k)?o?.[side]?.textRoles?.[k]:o?.[side]?.[k];
        return {label:'Reset colors',disabled:current||!paletteBase||keys.every(k=>own(draft,k)===own(paletteBase,k)),
          run:()=>{say('');setHexDraft(null);setOpacityDraft(null);commit(d=>{const q={...d[side],textRoles:{...d[side].textRoles}};
            for(const k of keys){const b=own(paletteBase,k);if(isTextRole(k))q.textRoles[k]=b;else if(b===undefined)delete q[k];else q[k]=b;}return {...d,[side]:q};});}};};
