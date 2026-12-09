'use strict';
const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const src=p=>fs.readFileSync(path.join(__dirname,'../src',p+'.js'),'utf8');
const model=['addons/text-colors','addons/reading-layout','addons/codex-style','addons/layout','model','addons/sidebar-v6','theme-css','panel/look-store'].map(src).join('\n');
function api(names,extra=''){return Function(model+'\n'+extra+'\nreturn {'+names+'}')();}
const transfer=()=>api('preset,normalizeLayout,exportLookJSON,parseLookJSON,previewLookImport,importLookRows',src('panel/unified-transfer'));
function storageFixture(initial={}){const raw=new Map(Object.entries(initial)),area=new Map(),writes=[];
 const sdk={get(k,f){try{return JSON.parse(raw.get(k));}catch{return f;}},set(k,v){writes.push(k);raw.set(k,JSON.stringify(v));},remove(k){writes.push(k);raw.delete(k);}};
 const web={getItem:k=>area.get(k)??null,setItem:(k,v)=>area.set(k,v),removeItem:k=>area.delete(k)};
 return {raw,area,writes,sdk,web};}
function pageFixture(f,appearance){
 const {createAppearanceStorage}=api('createAppearanceStorage'),storage=createAppearanceStorage(f.sdk,f.web);
 const ctx={storage,register:()=>()=>{}},states=[];let index=0;
 function useState(init){const i=index++;if(!(i in states))states[i]=typeof init==='function'?init():init;return [states[i],v=>{states[i]=typeof v==='function'?v(states[i]):v;}];}
 const env={ctx,storage,appearanceProtected:()=>storage.appearanceBlocked()||storage.appearanceStale(),unifiedChat:{apply(){}},globalThis:{crypto:globalThis.crypto,navigator:{locks:{request:async(k,fn)=>fn()}}},useState,useEffect:()=>{},useTheme:()=>appearance,useShortText:()=>x=>x,host:{},settings:{subscribe:()=>()=>{}},hostScale:()=>175,supported:true,shortListeners:new Set(),THEMES_AREA:'theme',nameOf:s=>'okuma-temasi-'+s};
 // Same order as entry.mjs: drafts.js needs the picker verdict, and repairChecks only uses the effective preview resolver when native-shell is loaded.
 const parts=['addons/dom-sweeps','addons/color-extras','addons/table-code','addons/graphite-colors','picker','panel/messages','panel/controls','panel/native-shell'];
 const factory=Function(...Object.keys(env),model+'\n'+parts.map(src).join('\n')+'\nlet readingOn=true;const lookStore=createLookStore(ctx);\n'+src('panel/apply')+'\nreturn function(){'+src('panel/drafts')+'\nreturn {draft,dirty,openLook,change,resetPalette,commitLook,discard,pressRestore,undoRestore,fixAll,restoreState,notice,store,setStore,showRecords,lookStore,pressDelete,undoDelete,look,toggleReading,readingEnabled};}');
 const page=factory(...Object.values(env));return {render(){index=0;return page();},storage};
}
test('real Page: native and applied save/reopen/discard; Fix all, preset, Restore and Undo keep their drafts',async()=>{
 const f=storageFixture({kayitlar:'[]',shortAnswers:'true'}),appearance={themeName:'Native',mode:'dark',resolvedMode:'dark',availableThemes:[{name:'Native'}],setTheme(v){this.themeName=v;},setMode(v){this.mode=v;}};
 let p=pageFixture(f,appearance),v=p.render();v.change('unified',{focus:false,radius:14});A.ok(await p.render().commitLook(null));
 p=pageFixture(f,appearance);v=p.render();A.deepEqual(v.draft.unified,{focus:false,radius:14});v.change('unified',{radius:2});p.render().discard();A.deepEqual(p.render().draft.unified,v.draft.unified);
 p.render().resetPalette('Calm');v=p.render();A.equal(v.draft.unified.radius,14);v.fixAll();A.equal(p.render().draft.unified.radius,14);A.ok(await p.render().commitLook(null));
 p=pageFixture(f,appearance);v=p.render();A.equal(v.draft.family,'Calm');A.deepEqual(v.draft.unified,{focus:false,radius:14});await v.pressRestore();A.equal(p.render().draft.unified,undefined);await p.render().undoRestore();A.equal(p.render().draft.unified.radius,14);A.equal(f.raw.get('shortAnswers'),'true');
});
test('real Saved Look edit, failed list publication rollback, delete/Undo: raw neighbors, ID, layout and 175% survive',async()=>{
 const {preset}=api('preset'),draft=preset('Graphite',175,'dark');draft.family='Grafit';draft.readingLayout.codeFont='custom:Özel Mono';draft.unified={focus:false};const row={id:'old',name:'Işık',draft,layout:{wrapCode:true}},neighbor={version:8,name:'future'};
 const f=storageFixture({kayitlar:JSON.stringify([row,neighbor])}),appearance={themeName:'Native',mode:'dark',resolvedMode:'dark',availableThemes:[{name:'Native'}],setTheme(v){this.themeName=v;},setMode(v){this.mode=v;}};
 const p=pageFixture(f,appearance),v=p.render();v.setStore(v.showRecords(await v.lookStore.read()));p.render().openLook(p.render().store.rows[0]);p.render().change('unified',{radius:21});p.render().discard();A.deepEqual(p.render().draft.unified,{focus:false});p.render().change('unified',{radius:21});
 const set=f.sdk.set;f.sdk.set=(k,v)=>{if(k!=='kayitlar')set(k,v);};A.equal(await p.render().commitLook(p.render().look),false);A.deepEqual(JSON.parse(f.raw.get('kayitlar')),[row,neighbor]);A.equal(appearance.themeName,'Native');A.equal(p.storage.get('geri',null),null);A.equal(p.storage.get('uygulanan',null),null);f.sdk.set=set;
 A.ok(await p.render().commitLook(p.render().look));const result=JSON.parse(f.raw.get('kayitlar'));A.equal(result[0].draft.scale,175);A.deepEqual(result[0].draft.unified,{radius:21});A.equal(result[0].draft.readingLayout.codeFont,'custom:Özel Mono');A.deepEqual(result[1],neighbor);A.equal(result[0].id,'old');
 await p.render().pressDelete(row.name);await p.render().pressDelete(row.name);A.deepEqual(JSON.parse(f.raw.get('kayitlar')),[neighbor]);await p.render().undoDelete();A.deepEqual(JSON.parse(f.raw.get('kayitlar')),result);
});
test('toggle cannot leave the switch off or change theme when its ledger write is refused',async()=>{
 const {preset}=api('preset'),before={theme:'Native',mode:'dark',scale:175},last={...before,theme:'okuma-temasi-a'};
 const f=storageFixture({geri:JSON.stringify({before,last}),uygulanan:JSON.stringify({slot:'a',draft:preset('Calm',175,'dark')})}),appearance={themeName:last.theme,mode:'dark',resolvedMode:'dark',availableThemes:[{name:'Native'}],setTheme(v){this.themeName=v;}};
 const p=pageFixture(f,appearance),set=f.sdk.set;f.sdk.set=(k,v)=>{if(k!=='geri')set(k,v);};await p.render().toggleReading();A.equal(p.render().readingEnabled,true);A.equal(appearance.themeName,last.theme);A.equal(f.raw.has('etkin'),false);
});
test('appearance storage: missing vs corrupt SDK fallback, protected schemas, reopen, stale writes and rollback',()=>{
 const {createAppearanceStorage,preset}=api('createAppearanceStorage,preset');const before={theme:'native',mode:'system',scale:175},ledger={before,last:before},entry={slot:'a',draft:preset('Calm',175)};
 for(const [k,valid] of [['geri',ledger],['uygulanan',entry]]){
  for(const raw of ['null','false','0','[]','{"version":9}',JSON.stringify({...valid,schemaVersion:2})]){const f=storageFixture({[k]:raw}),s=createAppearanceStorage(f.sdk,f.web);A.throws(()=>s.set(k,valid));A.throws(()=>s.remove(k));A.equal(f.raw.get(k),raw);A.equal(f.area.size,0);}
  for(const raw of [undefined,'[{']){const f=storageFixture(raw===undefined?{}:{[k]:raw}),open=()=>createAppearanceStorage(f.sdk,f.web),a=open(),stale=open();a.set(k,valid);A.deepEqual(open().get(k,null),valid);A.throws(()=>stale.set(k,valid));A.deepEqual(f.writes,[]);A.equal(f.raw.get(k),raw);a.remove(k);A.equal(open().get(k,'absent'),'absent');}
  const f=storageFixture({[k]:JSON.stringify(valid)}),s=createAppearanceStorage(f.sdk,f.web);f.raw.set(k,'null');A.throws(()=>s.set(k,valid));A.deepEqual(f.writes,[]);
 }
 const f=storageFixture({geri:JSON.stringify(ledger)}),s=createAppearanceStorage(f.sdk,f.web),code=src('panel/apply').split("    const absent=Symbol('missing')")[1].split('    const part=')[0];
 const tx=Function('storage','stableJSON',"const absent=Symbol('missing')"+code+';return transaction')(s,JSON.stringify);
 const run=(outside)=>tx(put=>{put('geri',{...ledger,off:true});if(outside)f.raw.set('geri',JSON.stringify({...ledger,off:false}));throw Error('host refused');},()=>{});
 A.equal(run(false),false);A.deepEqual(s.get('geri'),ledger);A.equal(run(true),false);A.equal(s.get('geri').off,false);
});
test('real UTF-8 JSON file roundtrip: 175%, Turkish custom font, colors/layout only; strict schema and byte limit',async()=>{
 const {preset,normalizeLayout,exportLookJSON,parseLookJSON}=transfer(),draft=preset('Graphite',175,'dark');draft.readingLayout.bodyFont='custom:Çağrı Serif';draft.unified={focus:false,radius:0,borderColor:'#ee00AA'};
 const row={id:'local',name:'İnci',draft,layout:normalizeLayout(),shortAnswers:true};
 const file=path.join(require('node:os').tmpdir(),'unified-look-'+require('node:crypto').randomUUID()+'.json');fs.writeFileSync(file,exportLookJSON(row),{flag:'wx'});const text=fs.readFileSync(file,'utf8');A.deepEqual(parseLookJSON(text),{name:row.name,draft,layout:row.layout});A.doesNotMatch(text,/shortAnswers|"id"/);
 const max=text+' '.repeat(131072-Buffer.byteLength(text));A.deepEqual(parseLookJSON(max),parseLookJSON(text));A.throws(()=>parseLookJSON(max+' '));
 const base=JSON.parse(text);for(const change of [d=>d.version++,d=>d.short=true,d=>d.name='ş'.repeat(41),d=>d.draft.unified={selection:'text'},d=>d.draft.readingLayout.bodyFont='bad',d=>d.draft.light.textRoles.session='chat',d=>d.layout.wrapCode=0]){const d=structuredClone(base);change(d);A.throws(()=>parseLookJSON(JSON.stringify(d)));}
});
test('preview compares values; cancel, keep both and replace preserve unrelated data and local identity',()=>{
 const {preset,previewLookImport,importLookRows}=transfer(),a={name:'İNCİ',id:'local',draft:preset('Calm',175)},b={name:'inci',draft:{...a.draft,unified:{radius:14}}},raw=[{bad:1},a];
 const p=previewLookImport(b,raw,{draft:a.draft});A.equal(p.conflict,true);A.deepEqual(p.diff,[{field:'draft.unified.radius',before:undefined,after:14}]);
 A.deepEqual(importLookRows(raw,b,'cancel'),raw);A.deepEqual(importLookRows(raw,b,'replace'),[raw[0],{...b,id:'local'}]);const copy=importLookRows(raw,b,'copy');A.equal(copy[2].name,'inci (2)');A.notEqual(copy[2].id,'local');A.deepEqual(copy.slice(0,2),raw);A.deepEqual(previewLookImport(b,[b],b).diff,[]);
 A.throws(()=>importLookRows([...raw,{...a,id:'other'}],b,'replace'));A.throws(()=>importLookRows([{...a,version:9}],b,'replace'));
});
test('mounted transfer controls: download bytes, choose File, no write before consent, cancel and stale confirmation',async()=>{
 const states=[];let i=0;const useState=init=>{const n=i++;if(!(n in states))states[n]=typeof init==='function'?init():init;return [states[n],v=>states[n]=v];};
 const {preset,createLookStore,unifiedTransferControls:component}=Function('useState','useEffect','uiText','iconButton','withTip','tipProps','icon','globalThis',model+'\n'+src('panel/unified-transfer')+'\nreturn {preset,createLookStore,unifiedTransferControls}')(useState,()=>{},s=>s,p=>({type:'button',props:p,children:[p.label]}),(tip,el)=>el,()=>({}),()=>null,{crypto:globalThis.crypto,navigator:{locks:{request:async(k,fn)=>fn()}}});
 const row={id:'old',name:'İnci',draft:preset('Current',175)},f=storageFixture({kayitlar:JSON.stringify([row])}),lookStore=createLookStore({storage:f.sdk});
 const props={look:row,draft:row.draft,lookStore,store:{snapshot:await lookStore.read()},h:(type,props,...children)=>({type,props,children}),setStore(s){props.store=s;}};
 props.ui={group:({children})=>props.h('details',{},children),button:({label,onClick,disabled})=>props.h('button',{onClick,disabled},label)};
 function nodes(){i=0;const list=[];function visit(n){if(Array.isArray(n))n.forEach(visit);else if(n?.type){list.push(n);n.children.forEach(visit);}}visit(component(props));return list;}
 const byType=t=>nodes().find(n=>n.type===t),button=text=>nodes().find(n=>n.type==='button'&&n.children.includes(text));
 const a=byType('a');A.match(a.props.download,/\.json$/);const json=decodeURIComponent(a.props.href.split(',')[1]);A.equal(JSON.parse(json).name,'İnci');
 const choose=()=>byType('input').props.onChange({target:{files:[new File([json],'appearance.json')],value:'file'}});
 await choose();A.equal(f.writes.length,0);button('Cancel').props.onClick();A.equal(f.writes.length,0);A.equal(button('Keep both'),undefined);
 await choose();await button('Keep both').props.onClick();A.deepEqual(props.store.rows.map(r=>r.name),['İnci','İnci (2)']);
 await choose();const winner=[row,{...row,id:'different',name:'external'}];f.raw.set('kayitlar',JSON.stringify(winner));await button('Replace').props.onClick();A.deepEqual(JSON.parse(f.raw.get('kayitlar')),winner);A.match(byType('p').children[0],/not confirmed/);
});
// Existing revision collision/rollback/isolation tests load the current look store, not the bundle.
require('./saved-looks.cjs');
test('stored schemas reject invalid raw values before migration, without dropping future rows',()=>{
 const {preset,sound,readRecords,removeDamaged,validAppearanceRecord}=api('preset,sound,readRecords,removeDamaged,validAppearanceRecord');
 const d=preset('Graphite',175);d.family='Grafit';d.readingLayout.bodyFont='custom:İzmir Yazı';const row={name:'İnci',draft:d};
 A.ok(sound(row));A.equal(readRecords([row]).rows[0].draft.family,'Graphite');A.equal(readRecords([row]).rows[0].draft.unified,undefined);
 const bad=[{...row,schemaVersion:2},{...row,draft:{...d,unified:{future:true}}},{...row,draft:{...d,readingLayout:false}},{...row,layout:{wrapCode:'yes'}},{...row,draft:{...preset('Calm'),light:{...preset('Calm').light,error:false}}}];
 for(const r of bad){A.equal(sound(r),false);A.deepEqual(readRecords([r,row]).rows.map(x=>x.name),['İnci']);}
 const future={...row,layout:{futureMenu:true}};A.deepEqual(removeDamaged([bad[0],bad[1],null,row,future]),[bad[0],bad[1],row,future]);
 const before={theme:'native',mode:'system',scale:175};for(const [key,valid] of [['geri',{before,last:before}],['uygulanan',{slot:'b',draft:d}]]){A.ok(validAppearanceRecord(key,valid));for(const v of [null,false,0,[],{},'no',{...valid,version:5}])A.equal(validAppearanceRecord(key,v),false);}
});
test('unified: every geometry step, reading flags, absent legacy and rejected inputs',()=>{
 const {normalizeUnified:n}=api('normalizeUnified');A.deepEqual(n(undefined),{});
 const ranges={radius:[0,28,1],borderWidth:[0,5,1],borderOpacity:[0,100,1],shadowBlur:[0,30,1],shadowOpacity:[0,100,5],shadowDistance:[0,20,1],inner:[4,30,1],outer:[8,40,1],scrollWidth:[2,16,1],scrollOpacity:[10,100,5],scrollRadius:[0,12,1],rulerPos:[5,95,1]};
 for(const [k,[lo,hi,step]] of Object.entries(ranges)){for(let v=lo;v<=hi;v+=step)A.deepEqual(n(n({[k]:v})),{[k]:v});for(const v of [lo-1,hi+1,lo+.5,String(lo),false])A.throws(()=>n({[k]:v}));}
 for(const k of ['nav','focus','ruler','systemColors','highContrast','reduceMotion','announce','trackVisible'])for(const v of [true,false])A.deepEqual(n({[k]:v}),{[k]:v});
 for(const v of [null,false,[],new Date(),{version:2},{focus:1},{scrollVisibility:'sometimes'},{borderColor:'#11223344'},JSON.parse('{"__proto__":{}}')])A.throws(()=>n(v));
 for(const v of ['hover','always','scroll'])A.deepEqual(n({scrollVisibility:v,scrollThumb:'#1020F0',scrollTrack:'#ff0000'}),{scrollVisibility:v,scrollThumb:'#1020F0',scrollTrack:'#ff0000'});
});
