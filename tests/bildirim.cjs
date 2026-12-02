// The host may send native notifications outside the renderer. Verify the actual SDK payload.
const fs=require('node:fs'),vm=require('node:vm'),A=require('node:assert/strict');
const code=fs.readFileSync(process.argv[2],'utf8').replace(/^import .*?;$/gm,'').replace(/^export default /m,'const plugin = ')+'\nplugin';
for(const lang of ['en','tr'])for(const enabled of [true,false]){
 const root={lang,dataset:{hermesTheme:'nous'}},timers=[],entries=new Map(),store=new Map(),notes=[];
 if(!enabled)store.set('etkin',false);
 const plugin=vm.runInNewContext(code,{document:{documentElement:root,getElementById:()=>null},THEMES_AREA:'themes',PALETTE_AREA:'palette',TITLEBAR_AREAS:{center:'titlebar'},
   setTimeout:fn=>timers.push(fn),clearTimeout(){},host:{settings:{get:()=>110,set(){},subscribe(){}},notify:n=>notes.push(n)},
   requestTheme:name=>{root.dataset.hermesTheme=name;return true},useTheme:()=>({themeName:'nous',mode:'system'}),useState:v=>[v,()=>{}],useEffect(){},h:(type,props)=>typeof type==='function'?type(props||{}):null});
 plugin.register({register:x=>{entries.set(x.id,x);return ()=>entries.delete(x.id)},storage:{get:(k,d)=>store.has(k)?store.get(k):d,set:(k,v)=>store.set(k,v),remove:k=>store.delete(k)}});
 if(enabled){for(const fn of timers)fn()}else{entries.get('hizli-menu').render();entries.get('palette-next').data.run()}
 A.equal(notes.length,1);A.equal(notes[0].title,'Readmorph');const want=enabled?(lang==='tr'?'Calm teması uygulandı. Geri almak için Ayarlar ▸ Eklentiler ▸ Readmorph bölümünde Varsayılanları geri yükle’ye basın.':'Calm theme applied. To undo, open Settings ▸ Plugins ▸ Readmorph and press Restore defaults.'):(lang==='tr'?'Readmorph kapalı. Ayarlar ▸ Eklentiler ▸ Readmorph bölümünden açın.':'Readmorph is off. Turn it on in Settings ▸ Plugins ▸ Readmorph.');A.equal(notes[0].message,want);
}console.log('PASS SDK bildirim metinleri: ilk uygulama ve kapalı komut, TR/EN');
