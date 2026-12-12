'use strict';
const test=require('node:test'), A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,'src',f),'utf8');
const desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),dist=path.resolve(root,'../audits/v1.1.3/compat/aa-fix/volume/Hermes Agent Canary.app/Contents/Resources/app.asar.unpacked/dist');
function parts(){const views=read('panel/views.js');return [read('entry.mjs').split('export default {')[0].replace(/^import .*$/gm,'').replace(/^\/\/ @part (.+)$/gm,(_,f)=>read(f)),views.slice(views.indexOf('      const seg='),views.indexOf('      const font=')), 'const ui=nativeControls({h,range,setting,seg,group});'].join('\n');}
test('fallback preserves typed values, disabled controls and named groups without SDK',()=>{
 const h=(tag,p,...kids)=>({tag,p,kids:kids.flat(Infinity)}),env={h,tab:'Layout',folds:{},setFolds(){},result:null};
 const ui=vm.runInNewContext(parts()+'\nui',env),options=[{value:0,label:'Zero'},{value:1,label:'One'}],onChange=v=>env.result=v;
 const sw=ui.switch({label:'Focus',checked:false,onChange});sw.kids.at(-1).p.onChange({target:{checked:true}});A.equal(env.result,true);
 const select=ui.select({label:'Width',value:0,options,onChange,disabled:true}).kids.at(-1);A.equal(select.p.disabled,true);select.p.onChange({target:{value:'1'}});A.strictEqual(env.result,1);
 A.equal(ui.button({label:'Reset',disabled:true,pressed:false}).p['aria-pressed'],false);
 const range=ui.range({label:'Gap',value:1,min:0,max:2,step:.5,unit:'×',disabled:true,onChange});A.equal(range.kids.at(-1).p.disabled,true);A.equal(range.kids[0].kids.at(-1).kids[0].p.disabled,true);
 const fold=ui.group({id:'gap',label:'Spacing',open:true,children:['inside']});A.equal(fold.p.id,'gap');A.ok(fold.kids.includes('inside'));
 const seg=ui.segment({label:'Width',value:1,options,onChange});A.equal(seg.kids[1].p['aria-pressed'],true);
 A.equal(typeof ui.color({label:'Border color',value:'#abcdef',onChange}).tag,'function');
});

test('eyedropper preserves alpha, ignores detached/cancelled picks and disables when unavailable',async()=>{
 const env={h:(tag,p,...kids)=>({tag,p,kids}),updates:[],errors:[]};const make=vm.runInNewContext(parts()+'\n()=>colorDrop(128,v=>updates.push(v),v=>errors.push(v))',env);
 A.ok(make().p.disabled);env.EyeDropper=class{async open(){return {sRGBHex:'#112233'}}};
 for(const isConnected of [false,true])await make().p.onClick({currentTarget:{isConnected}});
 env.EyeDropper=class{async open(){throw {name:'AbortError'}}};await make().p.onClick({currentTarget:{isConnected:true}});
 A.deepEqual(env.updates,['#11223380']);A.deepEqual(env.errors,[]);
});
const kit=['Button','Switch','Select','SelectValue','SelectItem','SelectTrigger','SelectContent','SegmentedControl','Dialog','DialogContent','DialogHeader','DialogTitle','Popover','PopoverTrigger','PopoverContent'];
const installed=path.join(desktop,'release/mac-arm64/Hermes.app/Contents/Resources/app.asar.unpacked/dist');
// Pin output and SDK together. Unknown builds must be audited before testing their exports.
const installedBuilds=new Map([
 // Hermes 1.0.3. The built SDK matches the packaged renderer.
 ['5342d11e193ed1ae0929aafe1f20aeede096c1e5446da5ac507820bd838b32d2',['sdk-CBz21HSO.js','d9241411cd5934626a50171cffcc20de7f2c33dbfd6c13f71cfc601c649428ce']],
 ['958e2e4377cecc5a4237eb017142e8b49716fad5f5e5cf7c90725b1d581a3e21',['capabilities-mx2xE2xy.js']],
 // Hermes 750c82d8: public SDK moved into a separate chunk. Verified against both dist and packaged assets.
 ['e0fe093a0ad7349e34586454ed6b83db2ae4f2f87a81427c63ff8cd4a0657286',['sdk-BKpLSsgY.js','49c2c8626a543b459f93a6ab7a20b603361de37edfc66f118a799661c7505a78']]
]);
const stockBuilds=new Map([['039f2842e0363a0b32640314770fe0d5e7560aa2f1651f0e2a0e7c8730096710',['sdk-DDM-ZOFM.js']]]);
for(const [name,dir,builds] of [
 ['installed',installed,installedBuilds],['stock',dist,stockBuilds]
])test(name+': public plugin namespace, not the chunk filenames',{skip:!fs.existsSync(dir)},()=>{
 const hash=JSON.parse(fs.readFileSync(dir+'/hermes-build.json')).outputHash;
 A.ok(builds.has(hash),'Unverified Hermes output '+hash);
 const [chunk,digest]=builds.get(hash),code=fs.readFileSync(path.join(dir,'assets',chunk),'utf8');
 if(digest)A.equal(require('node:crypto').createHash('sha256').update(code).digest('hex'),digest);
 const ns=code.match(/__HERMES_PLUGIN_SDK__:(\w+)/)[1];
 const table=code.match(new RegExp('\\b'+ns+'=\\w+\\(\\{([^}]+)\\}\\)'))[1],names=table.split(',').map(entry=>entry.split(':')[0]);
 for(const key of kit)A.ok(names.includes(key),key);for(const key of ['Slider','Range','Accordion','ColorPicker'])A.ok(!names.includes(key),key);
});

// Boot the unmodified pinned dist, including its own shell controller, theme, React and ReactDOM.
// Only the probe is mounted separately; it needs neither Electron IPC nor an account/backend.
for(const [shell,flag] of [['Classic','classic'],['Redesigned','redesign']])test(shell+': stock renderer SDK edits, popover and modal focus',{skip:!fs.existsSync(dist)},async t=>{
 const {chromium,expect}=require(require.resolve('@playwright/test',{paths:[desktop]}));
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',chromiumSandbox:true,args:['--disable-background-networking','--disable-sync','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']});t.after(()=>browser.close());
 const p=await browser.newPage({offline:true,serviceWorkers:'block'});p.setDefaultTimeout(4000);
 await p.route('**/*',r=>{const url=new URL(r.request().url()),file=path.resolve(dist,'.'+(url.pathname==='/'?'/index.html':url.pathname));
   if(url.origin!=='http://localhost'||!file.startsWith(dist+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return r.abort();return r.fulfill({path:file});});
 await p.goto('http://localhost/?shell='+flag);await p.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--theme-foreground').trim()&&document.body.innerText.length>20,null,{timeout:15000});
 A.equal(await p.locator('html').getAttribute('data-shell'),flag==='classic'?null:'portal');
 // Without Electron IPC the stock setup dialog offers Close; dismiss it rather than bypassing its focus trap.
 await p.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
 await p.addStyleTag({content:read('panel.css')+read('panel/css/tokens.css')});
 await p.evaluate(async({parts,kit})=>{
   const sdk=(await import('/assets/sdk-DDM-ZOFM.js')).r,vendor=await import('/assets/vendor-react-DHp-ZeUN.js');
   const {createElement:h,useEffect,useState}=vendor.W(),{createRoot}=vendor.t();
   for(const k of kit)if(typeof sdk[k]!=='function'&&typeof sdk[k]!=='object')throw Error(k+' missing from public namespace');
   const mount=document.createElement('div');mount.className='rt-panel';mount.id='sdk-probe';mount.style.cssText='position:fixed;inset:0 auto auto 0;width:360px;padding:20px;z-index:10';document.body.append(mount);

   const tab='probe',folds={},setFolds=()=>{};
   // Only checked-in source fragments and this fixed probe, never runtime or user input.
   eval(parts+`\nfunction Probe(){const [checked,sw]=useState(false),[value,pick]=useState(0),[color,paint]=useState('#336699'),[trigger,modal]=useState(null);const options=[{value:0,label:'Zero'},{value:1,label:'One'}],select=()=>ui.select({label:'Choice',options,value,onChange:pick});return h('section',{},ui.switch({label:'Enabled',checked,onChange:sw}),ui.segment({label:'Presets',value,options,onChange:pick}),select(),ui.color({label:'Paint',value:color,onChange:paint}),ui.button({label:'Inspect',onClick:e=>modal(e.currentTarget)}),h('output',{},typeof value+':'+value+':'+color),trigger&&h(NativeDialog,{title:'Probe dialog',trigger,onDismiss:()=>modal(null)},select()));};createRoot(mount).render(h(Probe));`);
 },{parts:parts(),kit});
 const panel=p.locator('#sdk-probe'),sw=panel.getByRole('switch',{name:'Enabled'}),choice=panel.getByRole('combobox',{name:'Choice'}),out=panel.locator('output');
 await expect(sw).toHaveAttribute('data-slot','switch');await sw.click();await expect(sw).toBeChecked();
 await panel.getByRole('button',{name:'One'}).click();await expect(out).toHaveText('number:1:#336699');
 await expect(choice).toHaveAttribute('data-slot','select-trigger');await choice.click();await p.getByRole('option',{name:'Zero'}).click();await expect(out).toHaveText('number:0:#336699');
 const color=panel.getByRole('button',{name:'Paint'});await color.click();const pop=p.locator('[data-slot=popover-content].rt-color-layer');await expect(pop).toBeVisible();
 // The closing format list hands focus back to its trigger a moment later; wait for it, or that focus can steal the next key.
 await pop.getByRole('combobox',{name:'Color format'}).click();await p.getByRole('option',{name:'HSL'}).click();await expect(pop.getByRole('combobox',{name:'Color format'})).toBeFocused();const field=pop.getByLabel('HSL color');await field.fill('hsl(120, 100%, 50%)');await field.press('Enter');await expect(out).toHaveText('number:0:#00FF00');
 await field.fill('#11223388');await expect(field).toHaveAttribute('aria-invalid','true');await field.press('Enter');await expect(out).toHaveText('number:0:#00FF00');
 await pop.getByRole('combobox',{name:'Color format'}).click();await p.getByRole('option',{name:'RGB'}).click();await expect(pop.getByRole('combobox',{name:'Color format'})).toBeFocused();await expect(pop.getByLabel('RGB color')).toHaveValue('rgb(0, 255, 0)');
 await pop.getByRole('slider',{name:'Hue',exact:true}).press('ArrowRight');await expect(out).not.toHaveText('number:0:#00FF00');
 await pop.getByRole('slider',{name:'Saturation and brightness'}).press('ArrowLeft');await expect(pop.getByRole('slider',{name:'Saturation and brightness'})).toHaveAttribute('aria-valuenow','99');
 const plane=pop.getByRole('slider',{name:'Saturation and brightness'}),box=await plane.boundingBox();await plane.click({position:{x:Math.round(box.width/2),y:Math.round(box.height/2)}});await expect(plane).toHaveAttribute('aria-valuenow','50');
 await p.keyboard.press('Escape');await expect(pop).toHaveCount(0);await expect(color).toBeFocused();
 const inspect=panel.getByRole('button',{name:'Inspect'});await expect(inspect).toHaveAttribute('data-slot','button');await inspect.click();
 const dialog=panel.getByRole('dialog',{name:'Probe dialog'});await expect(dialog.locator('[data-slot=dialog-header]')).toBeVisible();
 const inside=dialog.locator('select');await inside.selectOption('1');await expect(out).toContainText('number:1:');await inside.focus();await p.keyboard.press('Tab');await expect(dialog.getByRole('button',{name:'Close'})).toBeFocused();await p.keyboard.press('Shift+Tab');await expect(inside).toBeFocused();await p.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(inspect).toBeFocused();
});
