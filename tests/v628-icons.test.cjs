'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),test=require('node:test');
const desktop=path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop');
const registry=path.join(desktop,'src/lib/pixel-icon-registry.ts');
const sb=Function(fs.readFileSync(path.join(__dirname,'../src/addons/sidebar-v6.js'),'utf8')+'\nreturn sidebarV6')();
const sheet=sb.navIcons({sbNavIcons:true});
test('Line icons are opt-in and mapped only to registered Portal glyphs',()=>{
  A.equal(sb.navIcons({sbNavIcons:false}),'');
  const names=[...sheet.split("&:is([data-pixel-icon=")[0].matchAll(/data-pixel-icon="([^"]+)"/g)].map(m=>m[1]);
  A.equal(sheet.split('& > path:first-child').length-1,1);
  A.equal(sheet.split('& > path ~ path').length-1,1);
  A.equal(names.length,194);A.equal(new Set(names).size,194);
  A.ok(!names.includes('github')&&!names.includes('loader'));
  A.ok(sheet.includes('@supports (d:path('));
});
test('Hermes registry at 1x and 2x: line geometry, retained marks, opt-out and restored paths',
 {skip:!fs.existsSync(registry)||!fs.existsSync('/Applications/Google Chrome.app')},async()=>{
  const req=require('node:module').createRequire(desktop+'/package.json');
  const code=req('esbuild').buildSync({entryPoints:[registry],platform:'node',bundle:true,external:['react'],write:false}).outputFiles[0].text;
  const mod={};Function('module','require',code)(mod,req);
  const icons=Object.entries(mod.exports.PIXEL_ICONS).map(([k,C])=>req('react-dom/server').renderToStaticMarkup(
    req('react').createElement(C,{'data-icon-set':'pixel','data-pixel-icon':k})));
  A.equal(icons.length,196);
  const b=await require('./polish-visual-host.cjs').launch();
  try{
    for(const scale of [1,2]){
      const p=await b.newPage({offline:true,deviceScaleFactor:scale});
      const errors=[];p.on('pageerror',e=>errors.push(String(e)));
      await p.setContent(`<!doctype html><html data-shell="portal"><style>
      svg{width:var(--size);height:var(--size)}body{background:white;color:black}.dark body{background:#191919;color:#ddd}
      @scope (:root[data-test]) {${sheet}}</style><main>${icons.join('')}</main>
      <aside>${icons.find(s=>s.includes('"search"')).replace('<svg','<svg class="animate-spin"')}</aside></html>`);
      for(const mode of ['light','dark'])for(const size of [12,14,16,20]){
        const report=await p.evaluate(({mode,size})=>{
          const root=document.documentElement;
          root.className=mode;root.style.setProperty('--size',size+'px');
          const list=[...document.querySelectorAll('svg')];
          const read=()=>list.map(svg=>[...svg.children].map(e=>getComputedStyle(e).d).join('|'));
          const original=read();root.dataset.test='';
          const after=read(),issues=[];
          for(const [i,svg] of list.entries()){
            const name=svg.dataset.pixelIcon,keep=['loader','github'].includes(name)||svg.closest('aside');
            if(Boolean(keep)!==(original[i]===after[i]))issues.push(name+' mapping');
            if(keep)continue;
            const path=svg.firstElementChild,style=getComputedStyle(path);
            if(!path.getTotalLength()||style.visibility!=='visible'||svg.getBoundingClientRect().width!==size)issues.push(name+' size');
            if([...svg.children].slice(1).some(n=>getComputedStyle(n).visibility!=='hidden'))issues.push(name+' duplicate');
            const box=path.getBoundingClientRect(),parent=svg.getBoundingClientRect();
            if(box.left<parent.left-.1||box.right>parent.right+.1||box.top<parent.top-.1||box.bottom>parent.bottom+.1)issues.push(name+' bounds');
          }
          delete root.dataset.test;
          if(read().join()!==original.join())issues.push('restore');
          return issues;
        },{mode,size});
        A.deepEqual(report,[]);
      }
      A.deepEqual(errors,[]);await p.close();
    }
  }finally{await b.close()}
});
