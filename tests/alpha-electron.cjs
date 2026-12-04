'use strict';
// A real renderer, both versions in one disposable profile. Only the model is simulated.
const fs=require('node:fs'), path=require('node:path'), A=require('node:assert/strict');
const {execFileSync}=require('node:child_process'), {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const old=rel=>execFileSync('git',['-C',root,'cat-file','blob','4c9bcf24cadb9543113268e56eb6df21056db3c8:'+rel]);

const byte=n=>n.toString(16).padStart(2,'0').toUpperCase(), gray=n=>'#'+byte(n).repeat(3);
const percentages=[0,25,50,75,100], reference=fs.readFileSync(path.join(__dirname,'fixtures','contrast-reference-srgb.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(',').map(Number));
A.deepEqual(reference.map(r=>r.slice(0,3)),[0,255].flatMap(bg=>[0,64,128,191,255].map(a=>[a,255-bg,bg])));
const blend=(fg,bg,a)=>bg.map((v,i)=>Math.round((fg[i]*a+v*(255-a))/255));
function wcag(f,b){const lum=v=>v.reduce((s,x,i)=>{x/=255;return s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);const x=lum(f)+.05,y=lum(b)+.05;return Math.max(x,y)/Math.min(x,y);}
for(const [a,fg,bg,composite,ratio] of reference){A.equal(blend([fg],[bg],a)[0],composite);A(Math.abs(wcag(Array(3).fill(composite),Array(3).fill(bg))-ratio)<1e-7);}
const prep=process.argv[2]==='--prepare', check=process.argv[2]==='--check-fixture';A.deepEqual(process.argv.slice(2),prep?['--prepare']:check?['--check-fixture']:[]);
async function run(){let c,p;
  const oldJS=old('desktop/plugin.js');
  A.equal(createHash('sha256').update(oldJS).digest('hex'),'aa6c2d46b880d58acb8f26bb664adac19672af8df6541646bb5aca0e45edb432');
  const {fixture,listen,dir}=require('./electron-host.cjs'), {server,question}=require('./electron.cjs');
try{
  c=fixture(await listen(server));
  const qa=dir(path.join(c.root,'screenshots'));
  if(!prep)console.log('PNG directory:',qa);
  const plugin=dir(c.h+'/desktop-plugins/okuma-temasi')+'/plugin.js',backend=dir(c.h+'/plugins/okuma-temasi');
  for(const rel of ['plugin.yaml','__init__.py','sabit-kural.txt','dashboard/api.py','dashboard/manifest.json']){dir(path.dirname(path.join(backend,rel)));fs.writeFileSync(path.join(backend,rel),old(rel),{flag:'wx'});}
  fs.writeFileSync(plugin,oldJS,{flag:'wx'});
  const ex=c.pw.expect, panel=()=>p.locator('.rt-panel'), btn=name=>panel().getByRole('button',{name,exact:true}), tab=name=>panel().getByRole('tab',{name,exact:true}).click();
  const cell=(preview,row=2)=>(preview?panel().locator((preview==='saved'?'[data-rt-side="saved"]':'#rt-preview')+' .rt-chat'):p.locator('[data-slot="aui_assistant-message-content"]')).locator(`tbody tr:nth-child(${row}) td:nth-child(2)`).last();
  const open=async()=>{await p.getByRole('button',{name:'Open settings',exact:true}).first().click();const overlay=p.locator('[data-overlay-surface]').filter({has:p.getByRole('button',{name:'Close settings',exact:true})});await overlay.getByRole('button',{name:'Plugins',exact:true}).click();if(!await panel().isVisible())await overlay.getByRole('button',{name:/^Readmorph(?:$|\s)/}).first().click();await tab('Themes');};
  const close=()=>p.getByRole('button',{name:'Close settings',exact:true}).first().click();
  const role=k=>panel().locator(`[data-role="${k}"]`), field=()=>panel().locator('#picker input[type="text"],#picker input:not([type])').first();
  async function pick(k){await tab('Colors');await role(k).click();}
  async function type(v){await field().fill(v);await field().press('Enter');}
  async function set(k,v){await pick(k);await type(v);await btn('Back to colors').click();}
  async function look(n){await tab('Themes');await btn('+ New theme').click();const name=panel().locator('.look-name input');await name.fill(n);await name.press('Enter');await btn(n).waitFor();}
  async function save(){await btn('Save').click();await ex(panel().locator('.rt-foot [aria-live]')).toHaveText('Saved');}
  const records=()=>p.evaluate(()=>['uygulanan','kayitlar'].map(k=>localStorage.getItem('hermes.plugin.okuma-temasi.'+k)));
  async function size(n){const w=await c.app.browserWindow(p);await w.evaluate((w,n)=>{w.setMinimumSize(1,1);w.setContentSize(n,1000)},n);await ex.poll(()=>p.evaluate(()=>innerWidth)).toBe(n);}
  async function pixel(target){const png=await target.screenshot({scale:'css',animations:'disabled'});return c.app.evaluate(({nativeImage},s)=>{const img=nativeImage.createFromBuffer(Buffer.from(s,'base64')),{width:w,height:h}=img.getSize();if(w<12||h<8)throw Error('No cell padding to sample');const i=4*(Math.floor(h/2)*w+(w-5)),b=img.toBitmap();return [b[i+2],b[i+1],b[i]];},png.toString('base64'));}
  const near=(a,b,msg)=>{A.equal(a.length,3);A(a.every((v,i)=>Math.abs(v-b[i])<=2),`${msg}: ${a} != ${b}`);};
  async function paint(preview,alpha){const ground=await pixel(cell(preview,1));const want=blend([18,52,86],ground,alpha);A(ground.some((v,i)=>Math.abs(v-[18,52,86][i])>15),'indistinguishable ground');near(await pixel(cell(preview)),want,`${preview?'preview':'chat'} alpha ${alpha}`);}
  const legacyName='QA legacy opaque',alphaName='QA alpha';
  p=await c.open();await size(1400);const edit=p.locator('[data-slot="composer-rich-input"]:visible');await edit.fill(question);await edit.press('Enter');await cell(false).waitFor({timeout:30000});
  await open();await btn('Beacon').click();await set('tableStripe','#123456');await save();await look(legacyName);await cell(true).waitFor();
  const legacy=await records();for(const raw of legacy)A.match(raw,/#123456"/i);
  await close();await paint(false,255);await c.close();
  const store=path.join(c.root,'electron','Local Storage'),backup=path.join(c.root,'opaque-before-upgrade');
  fs.cpSync(store,backup,{recursive:true,errorOnExist:true,force:false});
  console.log('PASS 1.1.1 legacy: real Electron, local Markdown chat + preview table, opaque saved look, closed-profile backup');
  if(!prep){
    const js=fs.readFileSync(path.join(root,'desktop/plugin.js'));A.match(js.subarray(0,1024).toString(),/^\/\/ Version: 1\.1\.4$/m);A(!js.equals(oldJS));fs.writeFileSync(plugin,js);fs.copyFileSync(path.join(root,'plugin.yaml'),path.join(backend,'plugin.yaml'));
    const model=require('node:vm').runInNewContext(js.toString().split(/^import /m)[0]+'\n;({contrast,preset,applyProblem})');
    for(const [a,fg,bg,,ratio] of reference)A(Math.abs(model.contrast(gray(fg)+byte(a),gray(bg))-ratio)<1e-7);
    const corrupt=model.preset('Beacon');corrupt.dark.text='#12345600';A(model.applyProblem(corrupt),'unsupported RGBA text must not bypass Apply via NaN');
    p=await c.open();await open();await btn(legacyName).click();await pick('tableStripe');await ex(field()).toHaveValue(/^#123456(?:ff)?$/i);await btn('Back to colors').click();await tab('Themes');await btn('Beacon').click();
    const slider=()=>panel().getByRole('slider',{name:/opacity|alpha/i}), editor=()=>panel().getByRole('region',{name:'Color editor'});
    const format=async name=>{const b=editor().getByRole('combobox',{name:'Color format'});await b.selectOption({label:name});await ex(b).toHaveValue(name);};
    const hex=async v=>{await type(v);await ex(field()).toHaveValue(new RegExp('^'+v+'$','i'));};
    await pick('tableStripe');for(const v of ['#12345600','#12345681']){await hex(v);for(let i=0;i<4;i++){for(const f of ['RGB','HSL','HEX']){await format(f);if(f!=='HEX')await ex(field()).toHaveValue(new RegExp('^'+f+'a?\\(','i'));}await ex(field()).toHaveValue(new RegExp('^'+v+'$','i'));}}
    await slider().focus();await slider().press('Home');await ex(field()).toHaveValue(/^#12345600$/i);await slider().press('ArrowRight');await ex(field()).not.toHaveValue(/^#12345600$/i);await slider().press('Escape');await ex(role('tableStripe')).toBeFocused();
    for(const k of ['bg','surface','sidebar','text','muted','heading','label','link','inlineCode','accent','selection','error']){await pick(k);const original=await field().inputValue();await ex(slider()).toHaveCount(0);await type('#12345680');await btn('Back to colors').click();await pick(k);A.equal(await field().inputValue(),original,`unsupported ${k}`);await btn('Back to colors').click();}
    await btn('Discard').click();await tab('Themes');await btn('Hermes original').click();await pick('highlight');await ex(field()).not.toBeEditable();await ex(slider()).toHaveCount(0);await btn('Back to colors').click();await pick('label');await ex(field()).toBeEditable();await ex(slider()).toHaveCount(0);await btn('Back to colors').click();
    await tab('Themes');await btn('Beacon').click();await btn('Dark').click();await set('bg','#000000');await set('surface','#000000');await set('tableLine','#FFFFFF80');await pick('text');await type('#666666');await ex(panel().locator('#contrastHint')).toContainText('Hard to read');await btn('Back to colors').click();await save();
    const good=await records();await set('text','#111111');await btn('Save').click();await ex(panel().locator('.rt-foot [aria-live]')).toContainText('Not applied');A.deepEqual(await records(),good);await look('QA below threshold');const refused=await records();A.equal(refused[0],good[0]);A.match(refused[1],/QA below threshold/);await tab('Themes');await btn('Velvet').click();
    console.log('PASS CSV 10/10, NaN rejection, 4.5 warning vs 3.0 Apply, named draft, Current/Bold, zero-alpha RGB and keyboard');
    for(const side of ['light','dark']){
      await tab('Themes');const mode=side==='dark'?'Dark':'Light';await btn(mode).click();const bg=side==='dark'?0:255;
      await set('bg',gray(bg));await set('surface',gray(bg));const painted=await pixel(cell(true,1));await pick('tableLine');
      for(const [a,fg] of reference.filter(r=>r[2]===bg)){
        const v=gray(fg)+(a===255?'':byte(a));await type(v);const m=(await panel().locator('#ratio').innerText()).match(/^([\d.]+):1$/);A(m,'missing contrast: '+v);const want=wcag(blend(Array(3).fill(fg),painted,a),painted);A(Math.abs(Number(m[1])-want)<=0.055,`${v} on rendered ${painted}: expected ${want}, got ${m[1]}`);
      }
      await btn('Back to colors').click();await tab('Themes');await btn('Velvet').click();await btn(mode).click();await pick('highlight');await hex(side==='dark'?'#23456780':'#12345680');await btn('Back to colors').click();await save();await ex.poll(()=>p.locator('html').evaluate(e=>e.classList.contains('dark'))).toBe(side==='dark');A(await p.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--theme-foreground').trim()));
      for(const n of [700,1400]){await size(n);await pick('tableStripe');await hex('#12345680');await ex(slider()).toBeInViewport();await slider().click({trial:true});A(await panel().evaluate(e=>e.scrollWidth<=e.clientWidth+1),'panel overflow');if(n===1400)await p.screenshot({path:path.join(qa,`readmorph-1.1.4-${side}.png`)});await btn('Back to colors').click();}
      await save();await close();await paint(false,128);await open();await paint(true,128);
      // Start from a known applied value, then compare/discard without saving.
      const before=await records();await set('tableStripe','#12345640');await paint(true,64);await btn('Compare').click();await panel().getByRole('combobox',{name:'Content source'}).click();await p.getByRole('option',{name:'Built-in sample',exact:true}).click();if(await btn('Saved').isVisible())await btn('Saved').click();await paint('saved',128);await btn('Compare').click();await paint(true,64);A.deepEqual(await records(),before);await btn('Discard').click();await paint(true,128);await close();await paint(false,128);await open();
      for(const pct of percentages){const a=Math.round(255*pct/100);await pick('tableStripe');const opacity=editor().getByRole('spinbutton',{name:/opacity/i});await opacity.fill(String(pct));await opacity.press('Enter');await ex(field()).toHaveValue(new RegExp('^#123456'+(a===255?'(?:FF)?':byte(a))+'$','i'));await btn('Back to colors').click();await paint(true,a);await save();await close();await paint(false,a);await open();}
      console.log(`PASS ${side}: 5 painted-ground contrasts, narrow/wide editor, 5 real chat + preview composites, Compare/Discard/Save, PNG`);
    }
    await set('tableStripe','#12345680');await save();await look(alphaName);await btn('Beacon').click();await btn(alphaName).click();await paint(true,128);
    await btn('Restore defaults').click();await ex(panel().locator('.rt-foot [aria-live]')).toHaveText('Restored');await btn('Undo').click();await paint(true,128);
    const prior=await records();const applied=JSON.parse(prior[0]),named=JSON.parse(prior[1]).find(r=>r.name===alphaName);for(const r of [applied,named])A.equal(r.draft.dark.tableStripe.toUpperCase(),'#12345680');await close();await paint(false,128);await c.close();
    p=await c.open();await open();A.deepEqual(await records(),prior);await btn(alphaName).click();await paint(true,128);await close();await paint(false,128);await c.close();
    console.log('PASS 1.1.4 restart: exact applied + named alpha records, restored chat + preview; Restore/Undo');
  }
  // Offline rollback, never ask an older parser to read the new representation.
  fs.renameSync(store,store+'-before-rollback');fs.cpSync(backup,store,{recursive:true,force:false,errorOnExist:true});fs.writeFileSync(plugin,oldJS);fs.writeFileSync(path.join(backend,'plugin.yaml'),old('plugin.yaml'));
  p=await c.open();await open();A.deepEqual(await records(),legacy);await btn(legacyName).click();await pick('tableStripe');await ex(field()).toHaveValue(/^#123456$/i);await btn('Back to colors').click();await paint(true,255);await close();await paint(false,255);
  console.log(`PASS ${prep?'fixture rehearsal':'1.1.4 -> 1.1.1 rollback'}: restored pre-upgrade opaque records and named look on pinned 1.1.1`);
}finally{try{if(c?.app)await c.close();}finally{server.closeAllConnections();server.close();}}}
if(check)console.log(`PASS tests/fixtures/contrast-reference-srgb.csv: ${reference.length} sRGB vectors`);
else run().catch(e=>{console.error(e.message);process.exitCode=1;});
