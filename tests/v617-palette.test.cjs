'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {host,launch}=require('./polish-visual-host.cjs');
const desktop=path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop'),dist=path.join(desktop,'dist/assets');
const sheet=fs.existsSync(dist)&&fs.readdirSync(dist).find(f=>/^main-.*\.css$/.test(f));
for(const scheme of ['dark','light'])test('Command search typography, picker isolation and off/on / '+scheme,{skip:!sheet},async t=>{
  const browser=await launch();t.after(()=>browser.close());
  const {p,close}=await host(fs.readFileSync(path.join(__dirname,'../desktop/plugin.js'),'utf8'),true)(browser,{scheme,width:1280});
  try{
    const css=fs.readFileSync(path.join(dist,sheet),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none');
    await p.evaluate(({css,scheme})=>{
      const s=document.createElement('style');s.textContent=css;document.head.prepend(s);
      document.documentElement.dataset.shell='portal';document.documentElement.classList.toggle('dark',scheme==='dark');
    },{css,scheme});
    // Use the desktop's own Command components and HUD classes, with static local sample data.
    const req=require('node:module').createRequire(path.join(desktop,'package.json'));
    const content=req('esbuild').buildSync({absWorkingDir:desktop,stdin:{resolveDir:desktop,loader:'tsx',contents:`
      import {createRoot} from 'react-dom/client';
      import {Command,CommandGroup,CommandInput,CommandList,CommandItem} from './src/components/ui/command';
      import {HUD_ITEM,HUD_TEXT,HUD_HEADING,HUD_NOTE,HUD_SURFACE} from './src/app/floating-hud';
      for(const id of ['palette','picker']){
        const el=document.createElement('div');el.id=id;el.role='dialog';if(id==='palette')el.className=HUD_SURFACE;document.body.append(el);
        createRoot(el).render(<Command className="bg-transparent" shouldFilter={false}>
          <CommandInput className={HUD_TEXT}/><CommandList className="dt-portal-scrollbar max-h-[min(20rem,56vh)]"><CommandGroup heading="Tools & keys" className={HUD_HEADING}>
          <CommandItem className={HUD_ITEM+' '+HUD_TEXT}><svg className="size-3.5 shrink-0 text-muted-foreground" data-icon-set="pixel" /><span className="truncate">API_KEY</span><span className={HUD_NOTE}>Settings</span></CommandItem>
          {Array.from({length:18},(_,i)=><CommandItem key={i} className={HUD_ITEM+' '+HUD_TEXT}>Result {i}</CommandItem>)}
          </CommandGroup></CommandList></Command>);
      }`},bundle:true,write:false,loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'},jsx:'automatic'}).outputFiles[0].text;
    await p.addScriptTag({content});
    await p.locator('#palette [cmdk-item]').first().waitFor({state:'attached'});
    const read=id=>p.locator('#'+id).evaluate(el=>{
      const item=el.querySelector('[cmdk-item]'),note=item.lastElementChild,head=el.querySelector('[cmdk-group-heading]');
      return [getComputedStyle(item).fontSize,getComputedStyle(note).fontSize,getComputedStyle(head).fontSize,getComputedStyle(head).textTransform,item.querySelector(".truncate").textContent];
    });
    const native=await read('picker'),styled=['13px','12px','12px','none','API_KEY'];
    assert.equal(native[0],'14px');assert.deepEqual(await read('palette'),styled);
    const list=p.locator('#palette [cmdk-list]'),input=p.locator('#palette [cmdk-input]');
    assert.equal(await list.evaluate(e=>getComputedStyle(e).scrollPaddingTop),'4px');
    assert.equal(await p.locator('#palette [cmdk-item]').first().evaluate(e=>getComputedStyle(e).borderRadius),'6px');
    const geometry=id=>p.locator('#'+id).evaluate(el=>{
      const item=el.querySelector('[cmdk-item]'),style=getComputedStyle(item),icon=item.firstElementChild;
      return [item.offsetHeight,style.columnGap,style.paddingInlineStart,icon.getBoundingClientRect().width,
        el.querySelector('svg').getBoundingClientRect().width];
    });
    const original=await geometry('picker');
    assert.deepEqual(await geometry('palette'),[31,'8px','8px',14,14]);
    await input.focus();
    await input.press('ArrowDown');
    assert.equal(await p.locator('#palette [cmdk-item][aria-selected=true]').textContent(),'Result 0');
    await p.emulateMedia({contrast:'more'});
    assert.equal(await p.locator('#palette [cmdk-item][aria-selected=true]').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
    await p.emulateMedia({contrast:'no-preference'});
    for(const key of ['End','Home']){
      await input.press(key);
      await p.waitForTimeout(150);
      assert.ok(await list.evaluate(e=>{
        const item=e.querySelector('[cmdk-item][aria-selected=true]').getBoundingClientRect(),box=e.getBoundingClientRect();
        return item.top>=box.top-1&&item.bottom<=box.bottom+1;
      }),key);
    }
    const enabled=p.locator('.rt-panel>header [role=switch]');
    await enabled.click();await p.locator('#okuma-temasi-palette-type').waitFor({state:'detached'});assert.deepEqual(await read('palette'),native);
    assert.deepEqual(await geometry('palette'),original);
    await enabled.click();await p.locator('#okuma-temasi-palette-type').waitFor({state:'attached'});assert.deepEqual(await read('palette'),styled);
    assert.deepEqual(await read('picker'),native);
    await p.evaluate(()=>document.documentElement.dataset.shell='classic');
    assert.deepEqual(await read('palette'),await read('picker'));
  }finally{await close()}
});
