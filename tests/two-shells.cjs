'use strict';
// Entry point: audits/v1.1.4/kabul/run.sh (private HOME and inherited macOS network sandbox).
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const {execFileSync:exec}=require('node:child_process'),{createHash}=require('node:crypto');
const {fixture,dir,listen}=require('./electron-host.cjs'),{server}=require('./electron.cjs');
const panel=require('./shell-panel.cjs'),src=path.resolve(__dirname,'..'),audit=path.resolve(src,'../audits');
const compat=path.join(audit,'v1.1.3/compat'),dist=compat+'/aa-fix/volume/Hermes Agent Canary.app/Contents/Resources/app.asar.unpacked/dist';
const assets=require(path.join(compat,'window-final/statik.cjs'))(dist);
const sha=b=>createHash('sha256').update(b).digest('hex'),old='47c05ee49a890f9fd8fcb9556aa5b802c9e976a1';
const readOld=f=>exec('git',['-C',src,'cat-file','blob',old+':'+f],{maxBuffer:16<<20});
const files=['desktop/plugin.js','plugin.yaml','sabit-kural.txt','__init__.py','dashboard/api.py','dashboard/manifest.json'];
let c,p,ui,phase='önkoşullar',origin,out,version,expected;
const ink0='rgb(206, 216, 218)',ink1='rgb(229, 201, 171)',ink2='rgb(188, 224, 208)';
function stage(label){phase=label;console.log('STAGE '+label);}
function put(read,initial){for(const f of files){const target=f==='desktop/plugin.js'?path.join(c.h,'desktop-plugins/okuma-temasi/plugin.js'):path.join(c.h,'plugins/okuma-temasi',f);dir(path.dirname(target));fs.writeFileSync(target,read(f),{flag:initial?'wx':'w'});}A.deepEqual(fs.readdirSync(c.h+'/desktop-plugins'),['okuma-temasi']);}
async function identity(){
  const session=await p.context().newCDPSession(p),scripts=[];
  session.on('Debugger.scriptParsed',s=>{if(s.url.startsWith('blob:'+origin+'/'))scripts.push(s.scriptId)});
  try{await session.send('Debugger.enable');const hashes=[];
    for(const scriptId of scripts){const {scriptSource:s}=await session.send('Debugger.getScriptSource',{scriptId});if(!s.includes("id:'okuma-temasi'")&&!s.startsWith('// Readmorph'))continue;
      // Desktop rewrites only the two static SDK/React import URLs before blob import.
      let i=0;const imports=[...expected.matchAll(/^import .+ from '([^']+)';$/gm)].map(m=>m[1]);A.deepEqual(imports,['react','@hermes/plugin-sdk']);
      const restored=s.replace(/^(import .+ from )'([^']+)';$/gm,(_,pre,url)=>{A(url.startsWith('blob:'+origin+'/')||new URL(url,origin).origin===origin);return pre+"'"+imports[i++]+"';";});
      A.equal(i,2);hashes.push(sha(restored));}
    A(hashes.length>0,'No evaluated Readmorph blob');A(hashes.every(h=>h===sha(expected)),'Unexpected renderer bundle');console.log('RUNTIME '+version+' sha256='+hashes[0]);
  }finally{await session.detach();}
}
async function boot(){p=await c.open();ui=panel(p,c.pw.expect);const win=await c.app.browserWindow(p);await win.evaluate(w=>{w.setMinimumSize(700,650);w.setContentSize(1400,960)});A.equal(new URL(p.url()).origin,origin);
  const skip=p.getByRole('button',{name:/choose a provider later|skip setup|continue without setup/i}).first(),welcome=p.getByRole('button',{name:'Make it yours',exact:true}),start=p.getByRole('button',{name:'Let’s get to work',exact:true});
  await ui.go('/');for(let step=0;step<4;step++){await skip.or(ui.editor).or(start).or(welcome).first().waitFor({timeout:30000});if(await skip.isVisible())await skip.click();else if(await welcome.isVisible())await welcome.click();else if(await start.isVisible())await start.click();else break;}
  await ui.editor.waitFor({timeout:30000});
}
async function shot(label){await p.screenshot({path:path.join(out,label+'.png')});}
async function expectState(n,font,size,ink,r,chat){const now=await ui.snapshot(n,font,size,ink);if(r)A.deepEqual(now,r,'Stored preferences changed');A.equal(fs.readFileSync(c.h+'/okuma-temasi-short-answers.json','utf8').trim(),'true');await ui.go(chat);const visible=await ui.live(font,ink);A.match(visible.theme,/^okuma-temasi-/);return {r:now,visible};}
async function main(){
  out=fs.realpathSync(process.env.QA_OUT);A.equal(path.dirname(out),path.join(audit,'v1.1.4/kabul'));A.equal(process.env.HOME,out+'/home');A.equal(process.env.HERMES_DESKTOP_USER_DATA_DIR,out+'/data');
  const candidate=fs.realpathSync(process.env.QA_CANDIDATE),read=f=>fs.readFileSync(path.join(candidate,f));
  A.equal(read('VERSION').toString().trim(),'1.1.4');for(const f of files)A.equal(sha(read(f)),sha(fs.readFileSync(path.join(src,f))),f);
  const current=read('desktop/plugin.js').toString(),legacy=readOld('desktop/plugin.js').toString();A.match(current,/^\/\/ Version: 1\.1\.4$/m);A.equal(sha(current),sha(exec(process.execPath,['scripts/build.mjs','--print-js'],{cwd:src,maxBuffer:16<<20})));A.equal(sha(legacy),'8d4da1f0144847d6191b7e7d95e79b43f12c919fb54c456a1b671ffd9a94c765');
  const renderer=JSON.parse(fs.readFileSync(path.join(dist,'hermes-build.json'))).outputHash;A.equal(renderer,'039f2842e0363a0b32640314770fe0d5e7560aa2f1651f0e2a0e7c8730096710');console.log('RENDERER '+renderer+'  EVIDENCE '+out);
  origin='http://127.0.0.1:'+await listen(assets);c=fixture(await listen(server),origin);
  stage('1.1.3 örnek tercihleri');version='1.1.3';expected=legacy;put(readOld,true);await boot();await ui.flip(false);await ui.go('/');await ui.seed();await identity();await ui.go('/');const chat=await ui.send(true),legacyState=await expectState('Legacy QA','Georgia',110,ink0,null,chat);await c.close();
  stage('güncelleme / Classic');put(read,false);version='1.1.4';expected=current;await boot();A.equal(await p.locator('html').getAttribute('data-shell'),null);const migrated=await expectState('Legacy QA','Georgia',110,ink0,legacyState.r,chat);await identity();A.deepEqual(migrated.visible,legacyState.visible);await ui.noQuick();
  let last;
  for(const [shell,name,hex,ink,previousInk] of [['Classic','Classic QA','#E5C9AB',ink1,ink0],['Portal','Portal QA','#BCE0D0',ink2,ink1]]){
    stage(shell+' panel + sohbet');if(last){await ui.flip(true);const portal=await expectState('Classic QA','Arial',120,ink1,last.r,chat);A.deepEqual(portal.visible,last.visible);await identity();}
    const measures=await ui.exercise({chat,name,hex,ink,previousInk,shot:n=>shot(shell+'-'+n)});last=await expectState(name,'Arial',120,ink,null,chat);if(shell==='Classic')A(parseFloat(last.visible.px)>parseFloat(legacyState.visible.px),'120% not larger than 110%');console.log('OBSERVED '+shell+' '+JSON.stringify(measures));
  }
  stage('Classic dönüş');await ui.flip(false);const back=await expectState('Portal QA','Arial',120,ink2,last.r,chat);await identity();await ui.noQuick();A.deepEqual(back.visible,last.visible);await shot('Classic-return');await c.close();
  stage('aynı profil yeniden başlatma');await boot();A.equal(await p.locator('html').getAttribute('data-shell'),null);const restarted=await expectState('Portal QA','Arial',120,ink2,back.r,chat);await identity();await ui.noQuick();A.deepEqual(restarted.visible,back.visible);await shot('Classic-restart');await c.close();console.log('PASS 1.1.4 fixture: upgrade / Classic / Portal / Classic / restart');
}
main().catch(e=>{console.error('STOP '+phase+': '+String(e.message).split('\n').slice(0,3).join(' '));process.exitCode=1;}).finally(async()=>{try{if(c?.app)await c.close();}finally{for(const s of [assets,server]){s.closeAllConnections();s.close();}}});
