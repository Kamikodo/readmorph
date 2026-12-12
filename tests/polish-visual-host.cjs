'use strict';
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), A=require('node:assert/strict');
const {createRequire}=require('node:module'),{createHash}=require('node:crypto');
const fixture=require('./unified-browser-host.cjs');
const desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'), req=createRequire(desktop+'/package.json');
const sha=x=>createHash('sha256').update(x).digest('hex'),{chromium,expect}=req('@playwright/test');
const origin='https://readmorph.invalid';
// scrollbars: paint scrollbars (headless hides them by default), for tests that read a scrollbar's pixels.
async function launch({scrollbars=false}={}){return chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',chromiumSandbox:true,headless:true,...(scrollbars?{ignoreDefaultArgs:['--hide-scrollbars']}:{}),args:['--disable-sync','--disable-extensions','--disable-background-networking','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server']})}
function host(bundle,native=false,tips=false){
  let exports='';const sdk=fs.readFileSync(desktop+'/src/sdk/index.ts','utf8'),sdkHash=sha(sdk);
  const v103=sdkHash==='81ade79b42d5d32cff9d0d1835f6639ab45e247829d8590272feb72d64e61bc9';
  if(!v103)A.equal(sdkHash,'17eabb42c7fc846c0ff464bbfbe888a2a416db07c160144191702be93abd7609'); // Hermes v1.0.0 (2e0157dd9307) SDK
  const groups={button:'Button',input:'Input',switch:'Switch',checkbox:'Checkbox','segmented-control':'SegmentedControl',select:'Select, SelectContent, SelectItem, SelectTrigger, SelectValue'};
  if(v103)groups.select='Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue';
  if(tips)groups.tooltip="Tip, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger";
  if(native)for(const [file,names] of Object.entries(groups)){A(sdk.replace(/\s+/g,' ').includes(`export { ${names} } from '@/components/ui/${file}'`),names);exports+=`export {${names}} from './src/components/ui/${file}';\n`}
  const runtime=req('esbuild').buildSync({absWorkingDir:desktop,stdin:{resolveDir:desktop,contents:`import * as React from 'react';import * as DOM from 'react-dom/client';import {THEME_PRESET_PALETTES} from '@hermes/shared/theme-presets';export {React,DOM};export const nous=THEME_PRESET_PALETTES.nous;\n${exports}`},jsx:'automatic',bundle:true,format:'esm',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'},write:false}).outputFiles[0].text;
  const assets={'/runtime.js':runtime,'/react.js':`import {React} from './runtime.js';export const {createElement,useEffect,useState,useRef,useMemo,useCallback,useLayoutEffect}=React;export default React;`,'/sdk.js':`export const {host,THEMES_AREA,PALETTE_AREA,requestTheme,useTheme}=window.qa.sdk;`+(native?`export {${Object.values(groups).join(',')}} from './runtime.js';`:''),'/plugin.js':bundle};
  const html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><script type=importmap>{"imports":{"react":"/react.js","@hermes/plugin-sdk":"/sdk.js"}}</script><body></body>';
  return async function open(browser,{lang='en',scheme='light',width=1440,hasTouch=false}={}){
    const ctx=await browser.newContext({offline:true,hasTouch,serviceWorkers:'block',locale:lang,colorScheme:scheme,deviceScaleFactor:1,viewport:{width,height:900}}),issues=[];
    try{await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin&&r.request().method()==='GET'&&(u.pathname==='/'||Object.hasOwn(assets,u.pathname)))return r.fulfill({contentType:u.pathname==='/'?'text/html;charset=utf-8':'text/javascript;charset=utf-8',body:u.pathname==='/'?html:assets[u.pathname]});issues.push('blocked '+u.origin);return r.abort()});
      const p=await ctx.newPage();p.setDefaultTimeout(2800);p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text())});await p.goto(origin);
      const hash=await p.evaluate(async({lang,scheme,body})=>{if(navigator.onLine)throw Error('not offline');const {React,DOM,nous}=await import('/runtime.js');window.qa=(0,eval)('('+body+')')(React,DOM,nous,{lang,scheme,shell:'Classic'});const plugin=(await import('/plugin.js')).default;if(plugin.id!=='okuma-temasi')throw Error('wrong plugin');plugin.register(qa.ctx);qa.settingsPage();const buf=await(await fetch('/plugin.js')).arrayBuffer();return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),n=>n.toString(16).padStart(2,'0')).join('')},{lang,scheme,body:fixture.toString()});A.equal(hash,sha(bundle));await p.locator('.rt-panel:not([inert])').waitFor();return {p,close:async()=>{await p.evaluate(()=>qa.dispose());await ctx.close();A.deepEqual(issues,[])}};
    }catch(e){await ctx.close();throw e}
  };
}
module.exports={host,launch,sha,expect};
