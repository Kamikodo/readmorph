'use strict';
// Source-only, offline DOM geometry check. No screenshots, generated files or live Hermes.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {createRequire}=require('node:module'),{execFileSync}=require('node:child_process');
const hostFixture=require('./unified-browser-host.cjs');
const root=path.resolve(__dirname,'..'),desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),req=createRequire(desktop+'/package.json');
const {chromium}=req('@playwright/test');
function sources(){
  const app=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  return req('esbuild').buildSync({stdin:{resolveDir:desktop,contents:`import * as React from 'react';import * as DOM from 'react-dom/client';import {THEME_PRESET_PALETTES} from '@hermes/shared/theme-presets';
    const qa=(${hostFixture})(React,DOM,THEME_PRESET_PALETTES.nous,{lang:document.documentElement.lang,scheme:'dark',shell:'Classic'});const sdk=qa.sdk;
    ${app.replace(/^import \* as sdk from '@hermes\/plugin-sdk';$/m,'').replace('export default {','const plugin={')}
    plugin.register(qa.ctx);qa.settingsPage();`},bundle:true,format:'iife',write:false,define:{'process.env.NODE_ENV':'"production"'}}).outputFiles[0].text;
}
test('panel width, tab labels, signature, picker value and reading controls in the source Page',async t=>{
  const app=sources(),browser=await chromium.launch({channel:'chrome',chromiumSandbox:true,args:['--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND']});
  t.after(()=>browser.close());
  for(const lang of ['en','tr'])await t.test(lang,async()=>{
    const p=await browser.newPage({offline:true,locale:lang,serviceWorkers:'block',reducedMotion:'reduce'});p.setDefaultTimeout(3000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    try{
      await p.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html lang="${lang}"><body></body></html>`}));
      await p.goto('http://localhost/');await p.addScriptTag({content:app});
      const tabs=p.getByRole('tab'),side=p.locator('.rt-side'),byline=p.locator('.rt-byline');
      await p.locator('.rt-panel:not([inert])').waitFor();assert.equal(await tabs.count(),7);
      // `top` is what sits beside (wide) or above (compact) the inspector: the inline preview, or only its bar while collapsed.
      const measure=top=>p.locator('.rt-panel').evaluate((el,top)=>{
        const box=s=>el.querySelector(s).getBoundingClientRect(),preview=box(top),side=box('.rt-side');
        const textFits=e=>{const r=document.createRange();r.selectNodeContents(e);const text=r.getBoundingClientRect(),b=e.getBoundingClientRect();return text.width>0&&text.left>=b.left-1&&text.right<=b.right+1&&b.right<=el.getBoundingClientRect().right+1};
        return {panel:el.clientWidth,width:el.scrollWidth,wide:preview.right<=side.left&&preview.width>side.width,compact:preview.height>0&&preview.bottom<=side.top&&side.top<innerHeight/2,tabs:[...el.querySelectorAll('[role=tab]')].every(textFits),
          // Side by side, Discard/Save sit level with the composer: same bottom edge, same middle.
          level:(c=>{const f=box('.rt-foot .primary');return !!c&&Math.abs(c.bottom-side.bottom)<=1&&Math.abs((c.top+c.bottom)/2-(f.top+f.bottom)/2)<=1})(el.querySelector('.composer')?.getBoundingClientRect())};
      },top);
      const preview=p.locator('#rt-preview'),collapse=p.locator('.rt-preview-collapse');
      for(const [width,panel] of [[1440,1200],[1024,800],[1024,600],[768,740],[390,370],[320,300]]){
        await p.setViewportSize({width,height:680});await p.locator('.rt-panel').evaluate((el,w)=>el.parentElement.style.width=w+'px',panel);
        const check=async top=>{const geometry=await measure(top);assert.equal(geometry.panel,panel);assert.ok(geometry.width<=panel&&geometry.tabs&&(panel>760?geometry.wide&&geometry.level:geometry.compact),JSON.stringify({width,top,...geometry}));};
        // Narrow starts expanded; collapse and restore it before the next independent width check.
        if(panel<=760){
          await collapse.waitFor();assert.equal(await collapse.getAttribute('aria-expanded'),'true');await preview.waitFor();await check('#rt-preview');
          await collapse.click();await preview.waitFor({state:'detached'});assert.equal(await collapse.getAttribute('aria-expanded'),'false');await check('.rt-preview-bar');
          await collapse.click();await preview.waitFor();assert.equal(await collapse.getAttribute('aria-expanded'),'true');
        }else{await collapse.waitFor({state:'detached'});await preview.waitFor();}
        await check('#rt-preview');

      }
      const tr=lang==='tr',clickTab=n=>p.getByRole('tab',{name:n,exact:true}).click();
      await clickTab(tr?'Okuma':'Reading');const pane=p.getByRole('tabpanel'),range=pane.getByRole('slider'),number=pane.getByRole('spinbutton');
      // Shortcuts live in a closed fold; the ruler position exists only once focus and the ruler are on.
      const shortcuts=pane.locator('#reading-shortcuts');assert.equal(await shortcuts.evaluate(d=>d.open),false);await shortcuts.locator('summary').click();
      assert.match(await pane.innerText(),/Tab.*Alt.*←.*Escape/s);assert.equal(await number.count()+await range.count(),0);
      await pane.getByRole('switch',{name:tr?'Paragraf odağı':'Paragraph focus'}).click();await pane.getByRole('switch',{name:tr?'Okuma cetveli':'Reading ruler'}).click();
      await number.fill('80');await number.press('Enter');assert.equal(await range.inputValue(),'80');
      const status=p.locator('.rt-foot [role=status]');assert.equal(await byline.innerText(),'Designed by Kamikodo');assert.ok(await status.innerText());
      // Routine status (Unsaved changes) is announced, not shown: the settings column ends with Discard and Save only.
      const st=await status.boundingBox();assert.ok(st.width<=1&&st.height<=1,JSON.stringify(st));
      // The reset beside the category title presses the pane's own reset.
      const headReset=p.locator('.rt-category-head').getByRole('button',{name:tr?'Okuma ayarlarını sıfırla':'Reset reading'});await headReset.click();
      assert.equal(await pane.getByRole('switch',{name:tr?'Paragraf odağı':'Paragraph focus'}).isChecked(),false);await p.locator('.rt-category-head button:disabled').waitFor();
      await clickTab(tr?'Erişilebilirlik':'Accessibility');assert.equal(await pane.getByRole('switch').count(),4);
      await clickTab(tr?'Temalar':'Themes');await p.getByRole('button',{name:'Beacon',exact:true}).click();await clickTab(tr?'Renkler':'Colors');await p.locator('[data-role=tableStripe]').click();
      const field=p.locator('#picker .hexrow input'),format=p.locator('#picker .hexrow select');
      for(const f of ['HEX','RGB','HSL']){await format.selectOption(f);await field.focus();const box=await field.boundingBox(),bounds=await side.boundingBox();assert.ok(box.width>=150&&box.x>=bounds.x&&box.x+box.width<=bounds.x+bounds.width,JSON.stringify({f,box,bounds}));assert.ok(await field.inputValue());}
      await p.emulateMedia({forcedColors:'active'});await p.keyboard.press('Tab');assert.ok(await p.locator('#picker :focus-visible').count());
      assert.deepEqual(errors,[]);
    }finally{await p.close()}
  });
});
