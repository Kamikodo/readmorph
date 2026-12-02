// Legacy JSON has no missing/invalid distinction. Only replace an observed array;
// the first save anywhere else publishes a new file, never a legacy set/remove.
function createLookStore(ctx){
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
      const {revision,rows}=JSON.parse(data.text);
      if(!Number.isSafeInteger(revision)||revision<1||path!==start+revision+'.json'||!validRows(rows))throw Error(key);
      slots.push({revision,raw:rows,path});
    }}
    const legacy=ctx.storage.get(key,null);
    if(Array.isArray(legacy)){if(slots.length)throw Error(key);return {source:'legacy',raw:legacy};}
    if(!files)throw Error(key);
    slots.sort((a,b)=>a.revision-b.revision);
    return {source:'files',raw:[],revision:0,...slots.at(-1),obsolete:slots.slice(0,-2)};
  }
  const matches=(a,b)=>a&&b&&a.source===b.source&&a.revision===b.revision&&stableJSON(a.raw)===stableJSON(b.raw);
  const unconfirmed=()=>Object.assign(Error(key),{lookUnconfirmed:true});
  async function write(before,rows){
    const current=await read();if(!matches(before,current))throw Error('stale');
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
    let after;try{after=await read();if(after.revision!==revision||stableJSON(after.raw)!==stableJSON(rows))throw Error(key);}catch{throw unconfirmed();}
    // Only after the new snapshot is confirmed. A refused cleanup leaves extra
    // history, not a missing look or an obstacle to the next exclusive create.
    for(const old of after.obsolete){try{const data=await files.readText(files.dataFolder,old.path);
      if(data.ok&&stableJSON(JSON.parse(data.text))===stableJSON({revision:old.revision,rows:old.raw}))await files.trash(files.dataFolder,old.path);}catch{}}
    return after;
  }
  return {read,write,lock,matches};
}
