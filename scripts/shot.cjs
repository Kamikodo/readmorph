'use strict';
// Panel screenshot from the current sources, offline, with Hermes' native controls (tests/polish-visual-host.cjs).
// node scripts/shot.cjs <Tab> [light|dark] [width] [out.png] [editor]
// Tab: Themes, Typography, Colors, Layout, Reading, Accessibility. "editor" picks the first theme card (Hermes original is read-only), then opens the color editor on the first role.
// Needs ~/.hermes/hermes-agent/apps/desktop (Playwright, esbuild) and Google Chrome; reads only.
const path=require('path'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..'),{host,launch}=require(path.join(root,'tests/polish-visual-host.cjs'));
const [tab='Themes',scheme='dark',width='1440',out=path.join(require('os').tmpdir(),`readmorph-${tab}-${scheme}-${width}.png`),mode]=process.argv.slice(2);
(async()=>{
  const bundle=execFileSync(process.execPath,[path.join(root,'scripts/build.mjs'),'--print-js'],{encoding:'utf8'});
  const b=await launch();
  try{
    const f=await host(bundle,true)(b,{scheme,width:+width});
    if(+width<768)await f.p.setViewportSize({width:+width,height:844});
    if(mode==='editor')await f.p.locator('#rt-pane-Themes .rt-tile').first().click();
    await f.p.getByRole('tab',{name:mode==='editor'?'Colors':tab,exact:true}).click();
    if(mode==='editor')await f.p.locator('#rt-pane-Colors .role').first().click();
    await f.p.screenshot({path:out,animations:'disabled'});
    await f.close();
    console.log(out);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
