'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const desktop=require('node:module').createRequire(path.join(process.env.QA_DESKTOP || path.join(require('node:os').homedir(),'.hermes/hermes-agent/apps/desktop'),'package.json'));
const React=desktop('react'), {renderToStaticMarkup}=desktop('react-dom/server'),{JSDOM}=desktop('jsdom');
const src=file=>fs.readFileSync(path.join(__dirname,'../src',file),'utf8');
const parts=['addons/text-colors.js','addons/reading-layout.js','addons/codex-style.js','addons/layout.js','addons/table-code.js','addons/graphite-colors.js','addons/unified-geometry.js','model.js','addons/sidebar-v6.js','theme-css.js','sample.js','panel/messages.js','panel/native-controls.js','panel/icons.js','panel/controls.js','panel/native-shell.js','panel/unified-compare.js'];
const {preset,normalizeLayout,UnifiedPaper}=Function('h','useState','useEffect',parts.map(src).join('\n')+'\nreturn {preset,normalizeLayout,UnifiedPaper}')(React.createElement,React.useState,React.useEffect);
function render(systemSide){
  const h=React.createElement, saved=preset('Beacon',100,'light'),draft=structuredClone(saved);
  if(systemSide)({saved,draft})[systemSide].unified={...saved.unified,systemColors:true};
  // The fields panel/render.js passes to the preview: UnifiedPaper reads the host mode and tokens from them. Saved is what a held Compare shows.
  const appearance={themeName:'Native',mode:'light',resolvedMode:'light'},layout=normalizeLayout();
  const api={h,t:k=>k,saved,displayed:draft,appearance,previewMode:'light',nativeMode:'light',previewScale:100,scale:100,previewLayout:layout,appliedLayout:layout,
    tokensFor:()=>undefined,savedTokensFor:()=>undefined,inheritedLine:1.5};
  return [true,false].map(on=>renderToStaticMarkup(h(UnifiedPaper,{api,saved:on}))).join('');
}
for(const side of ['draft','saved'])test('Compare projects system colors only on '+side,()=>{
  const read=which=>{
    const w=new JSDOM(render(which)).window;
    try{return [...w.document.querySelectorAll('.preview')].map(el=>({markup:el.outerHTML,text:el.querySelector('.rt-chat').textContent}));}finally{w.close();}
  };
  const base=read(null),cards=read(side),index=side==='saved'?0:1;
  assert.equal(cards.length,2);assert.ok(base[0].text);assert.equal(cards[0].text,cards[1].text);
  assert.equal(cards[1-index].markup,base[1-index].markup);
  assert.equal(cards[index].markup!==base[index].markup,true,side+' systemColors changed but rendered card did not');
});
