    const shortMessages={
      en:{shortAnswers:'Short answers',lookHint:'Changes how your chat looks.',shortHint:'Applies to future replies immediately.',unknown:'Unknown',reading:'Reading…',readError:'Could not read the short answers setting.',saveError:'Could not confirm the short answers change.',retry:'Read again'},
      tr:{shortAnswers:'Kısa yanıtlar',lookHint:'Sohbetinizin görünümünü değiştirir.',shortHint:'Sonraki yanıtlara hemen uygulanır.',unknown:'Bilinmiyor',reading:'Okunuyor…',readError:'Kısa yanıtlar ayarı okunamadı.',saveError:'Kısa yanıtlar değişikliği doğrulanamadı.',retry:'Yeniden oku'}
    };
    for(const g of layoutGroups){shortMessages.en[g.key]=g.label;shortMessages.tr[g.key]=g.trLabel;shortMessages.en[g.key+'Hint']=g.hint;shortMessages.tr[g.key+'Hint']=g.trHint;}
    Object.assign(shortMessages.en,{sampleLocale:'en',scrollIdle:'Available when Soften sidebar edges is on.'});
    Object.assign(shortMessages.tr,{sampleLocale:'tr',scrollIdle:'Kenar çubuğunu yumuşat açıkken kullanılabilir.'});
    Object.assign(shortMessages.en,{savedBut:'Saved, not applied',notApplied:'Not applied',partialSave:'Rollback not confirmed',contrastReason:'Main text and background are below 3:1.',missingReason:'Your previous theme is no longer available.',typeReason:'This host cannot apply type changes.',rename:'Rename',conflict:'Conflicting name',notSaved:'Not saved'});
    Object.assign(shortMessages.tr,{savedBut:'Kaydedildi, uygulanmadı',notApplied:'Uygulanmadı',partialSave:'Geri alındığı doğrulanamadı',contrastReason:'Ana metin ve arka plan kontrastı 3:1 altında.',missingReason:'Önceki tema artık kullanılamıyor.',typeReason:'Bu sürüm yazı ayarlarını uygulayamıyor.',rename:'Yeniden adlandır',conflict:'Çakışan ad',notSaved:'Kaydedilmedi'});
    ctx.i18n?.register?.(shortMessages);
    const fallbackText=()=>{
      const tr=/^tr(?:-|$)/i.test(globalThis.document?.documentElement?.lang || globalThis.navigator?.language || 'en');
      return key=>shortMessages[tr?'tr':'en'][key];
    };
    const useShortText=ctx.i18n?.register && typeof sdk!=='undefined' && sdk.usePluginI18n || fallbackText;
    // Share the lock across page mounts: reopening Settings must not race an unfinished PUT.
    const shortListeners=new Set();
    let shortState={enabled:null,busy:false,error:null}, shortRequest;
    function showShort(next){shortState=next;for(const notify of shortListeners)notify(next);}
    async function syncShort(write=false){
      if(shortState.busy || (write && (shortState.enabled===null || shortState.error)))return;
      const enabled=shortState.enabled, wanted=!enabled;
      const request=shortRequest={};
      const finish=(value,error)=>{
        // A timed-out request may still settle after a newer read or after disposal.
        if(shortRequest!==request)return;
        globalThis.clearTimeout?.(request.timer);shortRequest=null;showShort({enabled:value,busy:false,error});
      };
      const fail=()=>finish(null,write?'saveError':'readError');
      if(typeof globalThis.setTimeout!=='function'){fail();return;}
      request.timer=setTimeout(fail,10000);
      showShort({enabled:write?enabled:null,busy:true,error:null});
      try{
        const reply=write ? await ctx.rest('/short-answers',{method:'PUT',body:{enabled:wanted}}) : await ctx.rest('/short-answers');
        if(typeof reply?.enabled!=='boolean' || reply.ok===false || (write && reply.enabled!==wanted))throw Error('Unexpected short answers state');
        finish(reply.enabled,null);
      }catch{fail();}
    }
    function ShortAnswers({state}){
      const t=useShortText('okuma-temasi'), label=t('shortAnswers');

      const caption=h('span',{},label,h('small',{id:'rt-short-hint',className:'rt-hint'},t('shortHint')));
      if(state.enabled===null||state.error)return h('div',{},h('div',{className:'rt-switch'},caption,h('span',{role:'status'},t(state.busy?'reading':'unknown'))),
        state.error&&h('span',{role:'alert'},t(state.error)),state.error&&button(t('retry'),()=>syncShort(),false,'rt-outline'));
      return h('button',{type:'button',role:'switch',className:'rt-switch','aria-label':label,'aria-describedby':'rt-short-hint','aria-checked':state.enabled,'aria-disabled':state.busy,onClick:()=>syncShort(true)},caption,h('i',{'aria-hidden':'true'}));
    }
