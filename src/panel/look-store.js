// Legacy JSON has no missing/invalid distinction. Only replace an observed array;
// the first save anywhere else publishes a new file, never a legacy set/remove.
function showLookSnapshot(s){const result=readRecords(s.raw);return {...result,damaged:result.damaged||s.legacy!==undefined,snapshot:s};}
function createLookStore(ctx,protectedAppearance=()=>false){
  const key='kayitlar',files=ctx.files;
  let prefix;
  const lock=fn=>globalThis.navigator?.locks?.request('okuma-temasi:saved-looks',fn)??Promise.reject(Error(key));
  async function filePrefix(){
    // Desktop's data folder is per userData/plugin, not per renderer origin.
    if(!prefix){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.origin));
      prefix='looks-v1-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');}
    return prefix+'-';
  }
  function validRows(rows){return Array.isArray(rows)&&rows.every((r,i)=>sound(r)&&typeof r.id==='string'&&r.id&&r.name===cleanName(r.name)&&!rows.slice(0,i).some(q=>q.id===r.id||sameName(q.name,r.name)));}
  async function read(){
    const slots=[];
    if(files){const start=await filePrefix(),list=await files.list(files.dataFolder);
      if(!list.ok||list.truncated!==false)throw Error(key);
      for(const {name:path,isDirectory} of list.entries){if(!path.startsWith(start))continue;
      if(isDirectory)throw Error(key);
      const data=await files.readText(files.dataFolder,path);if(!data.ok)throw Error(key);
      const payload=JSON.parse(data.text);if(!payload||Object.keys(payload).some(k=>!['revision','rows'].includes(k)))throw Error(key);
      const {revision,rows}=payload;
      if(!Number.isSafeInteger(revision)||revision<1||path!==start+revision+'.json'||!validRows(rows))throw Error(key);
      slots.push({revision,raw:rows,path});
    }}
    const missing=Symbol(),legacy=ctx.storage.get(key,missing);
    if(Array.isArray(legacy)){if(slots.length)throw Error(key);return {source:'legacy',raw:legacy};}
    if(!files)throw Error(key);
    slots.sort((a,b)=>a.revision-b.revision);
    return {source:'files',legacy:legacy===missing?undefined:stableJSON(legacy),raw:[],revision:0,...slots.at(-1),obsolete:slots.slice(0,-2)};
  }
  const matches=(a,b)=>a&&b&&a.source===b.source&&a.revision===b.revision&&a.legacy===b.legacy&&stableJSON(a.raw)===stableJSON(b.raw);
  const unconfirmed=()=>Object.assign(Error(key),{lookUnconfirmed:true});
  async function write(before,rows){
    const current=await read();if(protectedAppearance()||!matches(before,current))throw Error('stale');
    if(!Array.isArray(rows)||!rows.every(r=>sound(r)||before.raw.some(old=>stableJSON(old)===stableJSON(r))))throw Error(key);
    if(current.source==='legacy'){
      // No async gap between the final legacy check and set. A failed read-back is
      // unknown, never permission to compensate this key with set or remove.
      if(stableJSON(ctx.storage.get(key,null))!==stableJSON(before.raw))throw Error('stale');
      ctx.storage.set(key,rows);
      const actual=ctx.storage.get(key,null);if(stableJSON(actual)!==stableJSON(rows)){if(stableJSON(actual)===stableJSON(before.raw))throw Error(key);throw unconfirmed();}
      return {source:'legacy',raw:rows};
    }
    const revision=current.revision+1;if(!Number.isSafeInteger(revision)||!validRows(rows))throw Error(key);
    const path=await filePrefix()+revision+'.json';
    const text=JSON.stringify({revision,rows});
    const result=await files.writeText(files.dataFolder,path,text,{exclusive:true});
    if(!result.ok)throw unconfirmed();
    let after;try{after=await read();if(after.legacy!==current.legacy||after.revision!==revision||stableJSON(after.raw)!==stableJSON(rows))throw Error(key);}catch{throw unconfirmed();}
    // Only after the new snapshot is confirmed. A refused cleanup leaves extra
    // history, not a missing look or an obstacle to the next exclusive create.
    for(const old of after.obsolete){try{const data=await files.readText(files.dataFolder,old.path);
      if(data.ok&&stableJSON(JSON.parse(data.text))===stableJSON({revision:old.revision,rows:old.raw}))await files.trash(files.dataFolder,old.path);}catch{}}
    return after;
  }
  return {read,write,lock,matches};
}

// Wrap ctx.storage once, at register entry, before apply.js (including its transaction/Undo).
// The SDK fallback means either absent OR invalid JSON. Never initialize that legacy key.
// A single origin-local product record, not a backup, has an unambiguous null getItem result.
function createAppearanceStorage(sdk,area){
  const keys=['geri','uygulanan','current-type'],missing=Symbol(),blocked=Symbol();
  if(area===undefined)try{area=globalThis.localStorage;}catch{area=null;}
  const path=k=>'readmorph.appearance.v1.'+k;
  function inspect(k){
    try{const legacy=sdk.get(k,missing),text=area?area.getItem(path(k)):null;
      if(legacy!==missing){if(text!==null||!validAppearanceRecord(k,legacy))return blocked;return {source:'legacy',value:legacy};}
      if(text===null)return {source:'primary'};
      const record=JSON.parse(text);if(!dataKeys(record,['version','value'])||record.version!==1||!validAppearanceRecord(k,record.value))return blocked;
      return {source:'primary',value:record.value};
    }catch{return blocked;}
  }
  const signature=s=>s===blocked?blocked:stableJSON(s),seen=new Map(keys.map(k=>[k,signature(inspect(k))]));
  function write(k,value){
    if(!seen.has(k))return value===undefined?sdk.remove(k):sdk.set(k,value);
    const s=inspect(k);if(s===blocked||signature(s)!==seen.get(k)||value!==undefined&&!validAppearanceRecord(k,value))throw Error(k);
    if(s.source==='legacy'){if(value===undefined)sdk.remove(k);else sdk.set(k,value);}
    else if(!area)throw Error(k);
    else if(value===undefined)area.removeItem(path(k));else area.setItem(path(k),JSON.stringify({version:1,value}));
    const actual=inspect(k);if(actual===blocked||stableJSON(actual.value)!==stableJSON(value))throw Error(k);
    seen.set(k,signature(actual));
  }
  return {get(k,f){if(!seen.has(k))return sdk.get(k,f);const s=inspect(k);return s===blocked||s.value===undefined?f:s.value;},
    set:(k,v)=>write(k,v),remove:k=>write(k,undefined),
    // First-run auto-apply must not interpret an unreadable key as a fresh installation.
    appearanceBlocked:()=>keys.some(k=>inspect(k)===blocked),
    appearanceStale:()=>keys.some(k=>signature(inspect(k))!==seen.get(k))};
}
