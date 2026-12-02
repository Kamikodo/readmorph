'use strict';
// Serialized into Chrome. Keep scrollable sample content out of inspector defect counts.
module.exports=function measure(){
  const scope=document.querySelector('[role=dialog]')||document.querySelector('.rt-panel');
  const pick='button,input,select,textarea,summary,a[href],[role=switch],[role=slider],[role=combobox],[role=tab]';
  const nodes=[...scope.querySelectorAll(pick)].filter(e=>!e.closest('.rt-chat'));
  const box=e=>e.getBoundingClientRect(), txt=e=>(e?.textContent||'').trim().replace(/\s+/g,' ').slice(0,100);
  const id=e=>e.getAttribute('aria-label')||txt(e.labels?.[0])||txt(e)||e.title||e.id||e.tagName;
  function state(e){if(e.closest('[hidden],[inert]')||e.type==='hidden')return 'hidden';for(let a=e;a&&a!==scope;a=a.parentElement){if(a.tagName==='DETAILS'&&!a.open&&!a.querySelector(':scope > summary')?.contains(e))return 'closed'}if(!e.checkVisibility({visibilityProperty:true}))return 'hidden';return e.matches(':disabled,[aria-disabled=true]')?'disabled':'active'}
  const counts={},clip=[],overlap=[],horizontal=[],noLabel=[];
  const visible=[];for(const e of nodes){const s=state(e);counts[s]=(counts[s]||0)+1;if(s==='active'||s==='disabled')visible.push(e)}
  function clipped(e,r){let left=0,right=innerWidth;for(let a=e;a&&a!==document.body;a=a.parentElement){if(a===e||getComputedStyle(a).overflowX!=='visible'){const b=box(a);left=Math.max(left,b.left);right=Math.min(right,b.right)}}return r.left<left-1||r.right>right+1}
  for(const e of scope.querySelectorAll('button,summary,label,.labels,.setting span,.rt-row span,[role=tab]')){if(e.closest('.rt-chat')||!['active','disabled'].includes(state(e)))continue;const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=walk.nextNode()){if(!n.data.trim()||n.parentElement.closest('svg,option,button,summary,label,.labels,.setting span,.rt-row span,[role=tab]')!==e)continue;const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects())if(b.width&&clipped(e,b))clip.push(n.data.trim())}}
  // Keep raw mode for comparing historical reports; normally count only painted scrollport geometry.
  const boxes=visible.map(e=>{
    const r=box(e);if(arguments[0]?.rawOverlap)return r;
    let left=Math.max(0,r.left),right=Math.min(innerWidth,r.right),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);
    for(let a=e.parentElement;a;a=a.parentElement){const s=getComputedStyle(a);if(s.overflowX==='visible'&&s.overflowY==='visible')continue;
      const b=box(a),x=b.left+a.clientLeft,y=b.top+a.clientTop;
      if(s.overflowX!=='visible'){left=Math.max(left,x);right=Math.min(right,x+a.clientWidth)}
      if(s.overflowY!=='visible'){top=Math.max(top,y);bottom=Math.min(bottom,y+a.clientHeight)}}
    return {left,right,top,bottom};});
  for(const [i,e] of visible.entries()){const b=boxes[i];if(!id(e)||id(e)===e.tagName)noLabel.push(e.outerHTML.split('>')[0].slice(0,100));
    for(let j=i+1;j<visible.length;j++){const f=visible[j];if(e.contains(f)||f.contains(e))continue;const a=boxes[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)overlap.push([id(e),id(f)])}}
  for(const e of [document.documentElement,...scope.querySelectorAll('.rt-work,.rt-side,.rt-body,.rt-tabs,details,section,[role=tabpanel]')]){if(e.closest('.rt-chat')||!e.clientWidth||state(e)==='closed')continue;if(e.scrollWidth-e.clientWidth>1)horizontal.push([e.id||e.className||e.tagName,e.scrollWidth-e.clientWidth,getComputedStyle(e).overflowX])}
  return {width:innerWidth,height:innerHeight,scheme:document.documentElement.style.colorScheme,foreground:getComputedStyle(document.documentElement).getPropertyValue('--theme-foreground'),selected:scope.querySelector('[role=tab][aria-selected=true]')?.textContent,counts,clip:[...new Set(clip)],overlap,horizontal,noLabel,groups:[...scope.querySelectorAll('[role=tabpanel]:not([hidden]) details')].map(e=>[txt(e.querySelector('summary')),e.open])};
};
