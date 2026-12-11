      const layoutView=ui=>h(unifiedLayoutControls,{h,t,ui,draft,change,current,layout,changeLayout,
        layoutDraft,setLayoutDraft,layoutDirty,say,
        // LA-07: the saved look's Codex style keeps its switch in place after it is turned off in the draft.
        codexSaved:typeof saved!=='undefined'&&saved?.codexStyle===true,
        shortAnswers:h(ShortAnswers,{state:short})});
