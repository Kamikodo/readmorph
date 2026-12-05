'use strict';
// node tests/unified-browser.cjs. No server, installs, live profile, live Hermes or product writes.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),A=require('node:assert/strict');
const {createHash}=require('node:crypto'),{spawnSync}=require('node:child_process'),{createRequire}=require('node:module');
const fixture=require('./unified-browser-host.cjs'),cases=require('./unified-browser-cases.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.READMORPH_BROWSER_OUT||os.tmpdir()),desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),req=createRequire(desktop+'/package.json');
const read=p=>fs.readFileSync(p,'utf8'),sha=x=>createHash('sha256').update(x).digest('hex'),origin='https://readmorph.invalid';
const dist=path.resolve(root,'../audits/v1.1.3/compat/aa-fix/volume/Hermes Agent Canary.app/Contents/Resources/app.asar.unpacked/dist');
async function main(){
  const {chromium,expect}=req('@playwright/test'),esbuild=req('esbuild');
  const runtime=esbuild.buildSync({stdin:{contents:`import * as React from 'react';import * as DOM from 'react-dom/client';import {THEME_PRESET_PALETTES} from '@hermes/shared/theme-presets';export {React,DOM};export const nous=THEME_PRESET_PALETTES.nous;`,resolveDir:desktop},bundle:true,format:'esm',platform:'browser',define:{'process.env.NODE_ENV':'"production"'},write:false}).outputFiles[0].text;
  const renderer=JSON.parse(read(dist+'/hermes-build.json')).outputHash;A.equal(renderer,'039f2842e0363a0b32640314770fe0d5e7560aa2f1651f0e2a0e7c8730096710');
  console.log('HOST BASIS classic=no data-shell; redesigned=data-shell:portal; renderer='+renderer+' (reference only, not launched)');
  console.log('FIXTURE React='+req('react/package.json').version+' ReactDOM='+req('react-dom/package.json').version+' theme=@hermes/shared/theme-presets:nous runtime='+sha(runtime));
  const sdkSource=read(desktop+'/src/sdk/index.ts');for(const name of ['focusedSessionOwner','focusedSessionId','focusedStoredSessionId','activeSessionId','busyBySession'])A(sdkSource.includes(name+': readonlyAtom'),name);
  // READMORPH_BUNDLE=source: bundle the current sources in memory (--print-js); desktop/plugin.js is neither read nor written.
  const fromSource=process.env.READMORPH_BUNDLE==='source',check=spawnSync(process.execPath,['scripts/build.mjs',fromSource?'--print-js':'--check'],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
  const bundle=fromSource?check.stdout:read(root+'/desktop/plugin.js'),hash=sha(bundle),modules=['panel/native-shell.js','panel/unified-compare.js','panel/contrast-view.js','panel/unified-reading.js','panel/unified-geometry.js','panel/unified-transfer.js','addons/unified-chat.js','addons/unified-chat-reading.js','addons/unified-geometry.js'];
  const missing=modules.filter(m=>!bundle.includes(read(root+'/src/'+m).trim()));
  console.log('BUNDLE '+(bundle.match(/^\/\/ Version: .+$/m)||['no version'])[0]+' sha256='+hash);console.log(fromSource?'BUILD --print-js: current sources; desktop/plugin.js not read':'BUILD --check: '+(check.stdout.trim()||check.stderr.split('\n').find(s=>s.startsWith('Error:'))||'failed'));if(check.status!==0||missing.length){console.log('NOT_READY missing='+missing.join(',')+'; Chrome not started');process.exitCode=2;return}
  A(/from 'react';/.test(bundle)&&/from '@hermes\/plugin-sdk';/.test(bundle),'Unsupported module imports');
  const assets={'/runtime.js':runtime,'/react.js':`import {React} from './runtime.js';export const {createElement,useEffect,useState,useRef,useMemo,useCallback,useLayoutEffect}=React; export default React;`,'/sdk.js':`export const {host,THEMES_AREA,PALETTE_AREA,useTheme,requestTheme}=window.qa.sdk;`,'/plugin.js':bundle};
  const html=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><script type=importmap>{"imports":{"react":"/react.js","@hermes/plugin-sdk":"/sdk.js"}}</script><body></body>`;
  const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',chromiumSandbox:true,headless:true,args:['--disable-extensions','--disable-sync','--disable-component-update','--disable-background-networking','--disable-breakpad','--no-proxy-server','--password-store=basic','--host-resolver-rules=MAP * ~NOTFOUND']});
  fs.mkdirSync(out,{recursive:true});let pass=0,fail=0;const runDir=fs.mkdtempSync(out+'/run-');console.log('CHROME '+browser.version()+' PIPE offline; PNG='+runDir);
  const names=process.argv.slice(2),selected=names.length?cases.filter(([name])=>names.includes(name)):cases;A(selected.length&&names.every(n=>selected.some(([name])=>name===n)),'Unknown case');
  try{for(const [name,opts,probe] of selected){let p,ctx;const errors=[],blocked=[];
    try{const options={shell:'Classic',scheme:'light',lang:'en',width:1440,...opts};ctx=await browser.newContext({offline:true,serviceWorkers:'block',locale:options.lang,colorScheme:options.scheme,viewport:{width:options.width,height:options.width<400?780:900}});
      await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===origin&&r.request().method()==='GET'&&(u.pathname==='/'||Object.hasOwn(assets,u.pathname)))return r.fulfill({contentType:u.pathname==='/'?'text/html;charset=utf-8':'application/javascript;charset=utf-8',body:u.pathname==='/'?html:assets[u.pathname]});blocked.push(u.protocol);return r.abort()});
      p=await ctx.newPage();p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(e.message));await p.goto(origin);const id=await p.evaluate(async({options,fixtureText})=>{if(navigator.onLine)throw Error('not offline');const {React,DOM,nous}=await import('/runtime.js');window.qa=(0,eval)('('+fixtureText+')')(React,DOM,nous,options);
        const buf=await (await fetch('/plugin.js')).arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('');const plugin=(await import('/plugin.js')).default;if(plugin.id!=='okuma-temasi')throw Error('wrong plugin');plugin.register(qa.ctx);qa.settingsPage();return [hash,qa.version,qa.dom]}, {options,fixtureText:fixture.toString()});A.equal(id[0],hash);A.equal(id[1],req('react/package.json').version);A.equal(id[2],req('react-dom/package.json').version);
      await p.locator('.rt-panel:not([inert])').waitFor();const shot=label=>p.screenshot({path:path.join(runDir,name+'-'+label+'.png')});const result=await probe(p,expect,shot);await p.evaluate(()=>qa.dispose());A.deepEqual(errors,[]);A.deepEqual(blocked,[]);pass++;console.log('PASS '+name+' '+JSON.stringify(result??{}));
    }catch(e){fail++;console.log('FAIL '+name+' '+String(e.message).split('\n').filter(Boolean).slice(0,5).join(' | ')+' '+JSON.stringify({errors,blocked}));await p?.screenshot({path:path.join(runDir,name+'-fail.png'),timeout:3000}).catch(()=>{});}finally{await ctx?.close()}}
  }finally{await browser.close()}console.log(`RESULT passed=${pass} failed=${fail} total=${selected.length}`);if(fail||!pass)process.exitCode=1;
}
main().catch(e=>{console.error('BLOCKED '+e.message.split('\n').slice(0,4).join(' | '));process.exitCode=1});
