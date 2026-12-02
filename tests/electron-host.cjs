'use strict';
// Yalnız macOS'taki hazırlanmış, yerel Hermes Desktop geliştirme derlemesi.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), net=require('node:net'), A=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const listen=s=>new Promise((ok,no)=>s.once('error',no).listen(0,'127.0.0.1',()=>ok(s.address().port)));
const dir=p=>(fs.mkdirSync(p,{recursive:true,mode:0o700}),p);
function fixture(port, origin){
  A.equal(process.platform,'darwin');
  for(const k of ['QA_DESKTOP','QA_PYTHON']) A(process.env[k],`${k} gerekli`);
  const desktop=fs.realpathSync(process.env.QA_DESKTOP), repo=path.resolve(desktop,'../..');
  const python=path.resolve(process.env.QA_PYTHON), dist=path.resolve(fs.realpathSync(python),'../..');
  const pw=require(require.resolve('@playwright/test',{paths:[desktop]}));
  const executablePath=fs.realpathSync(desktop+'/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron');
  const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'kurulum-qa-')),home=dir(root+'/home'),h=dir(home+'/.hermes'),data=dir(root+'/electron'),work=dir(root+'/work'),tmp=dir(root+'/tmp');
  const realHome=os.userInfo().homedir,wrapper=root+'/backend',proxy='http://127.0.0.1:'+port;
  for(const s of [realHome,root,repo,dist,python]) A(!/[\x00-\x1f'"\\]/.test(s),'Sandbox için uygun olmayan yol');
  // Backend yalnız loopback'e çıkabilir. Gerçek Hermes verisi, kimlik dosyaları ve anahtarlık yasaktır.
  const policy=`(version 1)(allow default)(deny file-write* (subpath "${realHome}"))(allow file-write* (subpath "${root}"))(deny file-read-data (require-all (subpath "${realHome}/.hermes") (require-not (subpath "${repo}")) (require-not (subpath "${dist}")) (require-not (subpath "${root}"))))(deny file-read-data (regex #"/(auth[.]json|[.]env([^/]*)?|[^/]+[.]key)$") (subpath "${realHome}/.ssh") (subpath "${realHome}/Library/Keychains") (subpath "${realHome}/Library/Application Support/Hermes"))(deny network-outbound (remote ip "*:*"))(allow network-outbound (remote ip "localhost:*"))`;
  fs.writeFileSync(wrapper,`#!/bin/sh\nexec /usr/bin/sandbox-exec -p '${policy}' '${python}' "$@"\n`,{flag:'wx',mode:0o700});
  const target={provider:'custom',model:'qa-local-chat',base_url:proxy+'/v1'};
  fs.writeFileSync(h+'/config.yaml',JSON.stringify({display:{language:'en'},model:{provider:'custom',default:target.model,base_url:target.base_url,api_mode:'chat_completions'},auxiliary:{title_generation:target},plugins:{enabled:['okuma-temasi']}}),{flag:'wx'});
  const env={HOME:home,CFFIXED_USER_HOME:home,HERMES_HOME:h,HERMES_DESKTOP_USER_DATA_DIR:data,HERMES_DESKTOP_PYTHON:wrapper,HERMES_DESKTOP_HERMES_ROOT:repo,HERMES_DESKTOP_ISOLATED_BACKEND:'1',HERMES_DESKTOP_IGNORE_EXISTING:'1',HERMES_DESKTOP_APP_NAME:'HermesQA'+path.basename(root),HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION:'1',HERMES_DESKTOP_SKIP_QUIT_CONFIRM:'1',HERMES_DESKTOP_CDP_PORT:'off',HERMES_DESKTOP_CWD:work,API_SERVER_HOST:'127.0.0.1',LANG:'en_US.UTF-8',PATH:'/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',TMPDIR:tmp+'/',TMP:tmp,TEMP:tmp,PYTHONDONTWRITEBYTECODE:'1',HERMES_DISABLE_LAZY_INSTALLS:'1',UV_OFFLINE:'1',UV_NO_SYNC:'1',UV_PYTHON_DOWNLOADS:'never',PIP_NO_INDEX:'1',HTTP_PROXY:proxy,HTTPS_PROXY:proxy,ALL_PROXY:proxy,NO_PROXY:'localhost,127.0.0.1,::1',NODE_USE_ENV_PROXY:'1'};
  for(const [k,v] of Object.entries({XDG_CONFIG_HOME:'config',XDG_CACHE_HOME:'cache',XDG_STATE_HOME:'state',XDG_DATA_HOME:'data',XDG_RUNTIME_DIR:'runtime'})) env[k]=dir(root+'/'+v);
  const c={root,h,pw,desktop};
  if(origin){A.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);env.HERMES_DESKTOP_DEV_SERVER=origin;}
  c.open=async()=>{
    const portProbe=net.createServer();env.API_SERVER_PORT=String(await listen(portProbe));await new Promise(ok=>portProbe.close(ok));
    process.env.TMPDIR=env.TMPDIR;
    const app=c.app=await pw._electron.launch({cwd:work,executablePath,env,timeout:30000,args:['--force-color-profile=srgb','--enable-sandbox','--password-store=basic','--lang=en-US','--disable-background-networking','--disable-quic','--proxy-server='+proxy,'--proxy-bypass-list=127.0.0.1;localhost;[::1]','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1, EXCLUDE [::1]',desktop]});
    const p=c.p=await app.firstWindow({timeout:30000});p.setDefaultTimeout(9000);
    A(await app.evaluate(({app},x)=>process.env.HOME===x.home&&process.env.HERMES_HOME===x.h&&app.getPath('userData')===x.data&&process.env.HERMES_DESKTOP_PYTHON===x.wrapper&&process.env.HERMES_DESKTOP_ISOLATED_BACKEND==='1'&&app.commandLine.hasSwitch('enable-sandbox')&&!app.commandLine.hasSwitch('no-sandbox'),{home,h,data,wrapper}));
    await pw.expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible()&&w.webContents.getLastWebPreferences()?.sandbox===true))).toBe(true);
    await p.context().route(/^https?:\/\//,r=>['127.0.0.1','localhost','[::1]'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
    if(origin){await p.waitForURL(origin+'/**');return p;}
    const skip=p.getByRole('button',{name:/choose a provider later|skip setup|continue without setup/i}).first(),settings=p.getByRole('button',{name:'Open settings',exact:true}).first();
    await skip.or(settings).first().waitFor({timeout:30000});if(await skip.isVisible())await skip.click();
    await settings.click({trial:true,timeout:30000});await app.evaluate(({nativeTheme})=>{nativeTheme.themeSource='dark'});
    await p.emulateMedia({colorScheme:'dark'});await pw.expect.poll(()=>p.evaluate(()=>document.documentElement.classList.contains('dark')),{message:'Gerçek host koyu modda çizilmedi'}).toBe(true);
    return p;
  };
  const owners=f=>{if(!fs.existsSync(f))return [];A.equal(fs.realpathSync(f),f);const r=spawnSync('/usr/sbin/lsof',['-nP','-t',f],{encoding:'utf8',timeout:5000});A(!r.stderr && (r.status===1&&!r.stdout||r.status===0&&/^\d+(\s+\d+)*\s*$/.test(r.stdout)));return r.stdout.trim().split(/\s+/).filter(Boolean)};
  c.close=async()=>{if(!c.app)return;const app=c.app,child=app.process();c.app=null;try{await app.close()}finally{const lock=h+'/gateway.lock',db=h+'/state.db',pids=owners(lock);if(pids.length){const {pid}=JSON.parse(fs.readFileSync(lock));A(Number.isSafeInteger(pid)&&pid>1&&pids.length===1&&pids[0]===String(pid)&&owners(db).includes(String(pid)));process.kill(pid,'SIGTERM')}await pw.expect.poll(()=>owners(lock).length+owners(db).length,{timeout:15000}).toBe(0);await pw.expect.poll(()=>child.exitCode!==null||child.signalCode!==null).toBe(true)}};
  return c;
}
module.exports={fixture,listen,dir};
