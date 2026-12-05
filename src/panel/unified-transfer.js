// @part at module scope after model, messages and look-store. Mount with h(unifiedTransferControls, api).
const lookFileLimit=131072, lookFileFormat='readmorph.saved-look';
function transferableLook(row){
  const name=cleanName(row?.name),draft=readDraft(row?.draft);
  if(!name||name.length>40||shapeProblem(draft)||!dataKeys(row.draft,draftFields)||row.layout!==undefined&&!layoutRecordOK(row.layout))throw Error('look');
  return {name,draft,...(row.layout===undefined?{}:{layout:row.layout})};
}
function exportLookJSON(row){
  // Inert, retired typography keys are not part of the portable appearance contract.
  if(!storedDraftFieldsOK(row?.draft))throw Error('look');
  const draft=Object.fromEntries(draftFields.filter(k=>Object.hasOwn(row.draft,k)).map(k=>[k,row.draft[k]]));
  const json=JSON.stringify({format:lookFileFormat,version:1,...transferableLook({...row,draft})},null,2);
  if(new TextEncoder().encode(json).length>lookFileLimit)throw Error('size');return json;
}
function parseLookJSON(text){
  if(typeof text!=='string'||text.length>lookFileLimit||new TextEncoder().encode(text).length>lookFileLimit)throw Error('size');
  const row=JSON.parse(text);
  if(!dataKeys(row,['format','version','name','draft','layout'])||row.format!==lookFileFormat||row.version!==1||!dataKeys(row.draft,draftFields)||!Object.hasOwn(row.draft,'family')||shapeProblem(row.draft))throw Error('look');
  return transferableLook(row);
}
const lookMatches=(raw,name)=>raw.filter(r=>sameName(cleanName(r?.name),name));
function previewLookImport(row,raw,current){
  const matches=lookMatches(raw,row.name),existing=matches.find(r=>sound(r));
  const before=existing?{draft:readDraft(existing.draft),layout:existing.layout}:current,diff=[];
  function compare(field,a,b){if(stableJSON(a)===stableJSON(b))return;
    if(dataObject(a)||dataObject(b)){for(const k of new Set([...Object.keys(a??{}),...Object.keys(b??{})]))compare(field+'.'+k,a?.[k],b?.[k]);}
    else diff.push({field,before:a,after:b});}
  compare('draft',before?.draft,row.draft);compare('layout',before?.layout&&normalizeLayout(before.layout),row.layout&&normalizeLayout(row.layout));
  return {diff,conflict:matches.length>0,replaceable:matches.length===1&&!!existing};
}
function importLookRows(raw,row,action){
  if(action==='cancel')return raw;
  row=transferableLook(row);const hits=lookMatches(raw,row.name);
  if(action==='replace'&&hits.length===1&&sound(hits[0]))return raw.map(r=>r===hits[0]?{...row,id:r.id??globalThis.crypto.randomUUID()}:r);
  if(action!=='copy'&&!(action==='add'&&!hits.length))throw Error('conflict');
  let name=row.name;
  for(let i=2;lookMatches(raw,name).length;i++){const suffix=` (${i})`;name=row.name.slice(0,40-suffix.length).replace(/[\uD800-\uDBFF]$/,'')+suffix;}
  return [...raw,{...row,name,id:globalThis.crypto.randomUUID()}];
}
function unifiedTransferControls({h,ui,store,lookStore,setStore,draft,percent,mode,layoutDraft,look}){
  const [pending,preview]=useState(null),[message,tell]=useState(''),[busy,setBusy]=useState(false),[job]=useState(()=>({generation:0}));
  useEffect(()=>()=>{job.generation++;},[job]);
  const tr=uiText('Themes')==='Temalar',label=(en,turkish)=>tr?turkish:en;
  const unavailable=label('File unavailable, unsupported, or larger than 128 KiB.','Dosya okunamadı, desteklenmiyor veya 128 KiB sınırını aşıyor.');
  let json;if(look)try{json=exportLookJSON(look);}catch{}
  async function choose(e){const file=e.target.files?.[0];e.target.value='';const generation=++job.generation;preview(null);tell('');if(!file)return;
    try{if(file.size>lookFileLimit)throw Error('size');const row=parseLookJSON(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
      if(generation===job.generation)preview({row,base:store.snapshot,...previewLookImport(row,store.snapshot.raw,{draft:{...draft,scale:percent??draft.scale,mode:mode??draft.mode},layout:layoutDraft})});}
    catch{if(generation===job.generation)tell(unavailable);}}
  async function confirm(action){if(!pending||busy)return;const {base,row}=pending;setBusy(true);const generation=++job.generation;
    try{const result=await lookStore.lock(async()=>{if(generation!==job.generation)throw Error('cancelled');return lookStore.write(base,importLookRows(base.raw,row,action));});
      if(generation===job.generation){setStore(showLookSnapshot(result));tell(label('Look imported.','Görünüm içe aktarıldı.'));}}
    catch{if(generation===job.generation)tell(label('Import not confirmed. Reopen settings before retrying.','İçe aktarım doğrulanamadı. Yeniden denemeden önce ayarları yeniden açın.'));}
    finally{if(generation===job.generation){preview(null);setBusy(false);}}}
  const button=(label,onClick,disabled=false,variant)=>ui.button({label,disabled:busy||disabled,onClick,variant});
  // One heading row with Import / Export icons; the import review opens below it only while a file is pending.
  const title=label('Theme files','Tema dosyaları');
  // aria-label keeps "Theme files" in Search; the heading is the visible title.
  return h('section',{id:'theme-files',className:'rt-theme-files','aria-label':title},h('div',{className:'sectionhead'},h('h3',{},title),h('div',{className:'rt-look-actions'},
      h('input',{key:'file',type:'file',hidden:true,ref:node=>{job.input=node;},accept:'.json,application/json',disabled:busy||!store.snapshot,onChange:choose}),
      iconButton({key:'import',icon:'upload',label:'Import look (JSON)',size:'xs',disabled:busy||!store.snapshot,onClick:()=>job.input?.click()}),
      // Export looks like Import in every state; the hidden link carries the file and is clicked for it.
      iconButton({key:'export',icon:'download',label:'Export selected look',size:'xs',disabled:!json,onClick:()=>job.link?.click()}),
      json&&h('a',{key:'link',hidden:true,tabIndex:-1,ref:node=>{job.link=node;},download:'readmorph-look.json',href:'data:application/json;charset=utf-8,'+encodeURIComponent(json)}))),
    pending&&h('div',{className:'rt-import-review',style:{overflowWrap:'anywhere'}},h('strong',{},pending.row.name),h('p',{},pending.conflict?label('Name already in use.','Bu ad kullanımda.'):label('Compared with the open draft.','Açık taslakla karşılaştırıldı.')),
      pending.diff.length?ui.group({id:'theme-file-differences',label:label('Differences: ','Fark: ')+pending.diff.length,children:h('ul',{},pending.diff.map(d=>h('li',{key:d.field},`${d.field}: ${d.before??'—'} → ${d.after??'—'}`)))}):h('p',{className:'rt-hint'},label('Differences: 0','Fark: 0')),
      h('div',{className:'rt-import-actions'},pending.conflict?button(label('Keep both','İkisini koru'),()=>confirm('copy')):button(label('Import','İçe aktar'),()=>confirm('add')),
        pending.conflict&&button(label('Replace','Üzerine yaz'),()=>confirm('replace'),!pending.replaceable),button(uiText('Cancel'),()=>{job.generation++;preview(null);}))),
    message&&h('p',{role:'status'},message));
}
