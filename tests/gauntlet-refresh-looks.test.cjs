'use strict';
// The saved-look list is read asynchronously when the panel opens (drafts.js, behind a `live` flag).
// refreshLooks (render.js) was a second, unguarded read that nothing called; it was removed.
// A read that finishes after the panel is gone must not write state.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,mount,settle,desktop}=require('./gauntlet-harness.cjs');
const React=desktop('react'),{createRoot}=desktop('react-dom/client');

async function panel(t,{loaded=true}={}){
  const pg=page(),{w,d}=pg,{plugin}=load(w),setters=[],reads=[];
  global.window=w;global.document=d;global.IS_REACT_ACT_ENVIRONMENT=true;
  w.HTMLDialogElement.prototype.showModal??=function(){this.open=true;};w.HTMLDialogElement.prototype.close??=function(){this.open=false;};
  Object.defineProperty(w,'crypto',{configurable:true,value:{subtle:{digest:async()=>new ArrayBuffer(32)}}});w.TextEncoder=TextEncoder;
  // Every state write goes through here, so a write after unmount shows up in `setters`.
  Object.assign(w,{h:React.createElement,useEffect:React.useEffect,useState:init=>{const [v,set]=React.useState(init);
    return [v,React.useMemo(()=>a=>{setters.push(a);set(a);},[set])];}});
  // Each read of the saved looks waits on the test: files.list is where read() first suspends.
  const files={dataFolder:'data',list:()=>new Promise(res=>reads.push(()=>res({ok:true,truncated:false,entries:[]}))),readText:async()=>({ok:false})};
  const m=mount(pg,{plugin,initial:{kayitlar:[]},files});
  const root=createRoot(d.querySelector('main')),act=f=>React.act(async()=>f());
  let mounted=true;t.after(async()=>{if(mounted)await act(()=>root.unmount());for(const f of m.disposers)f();w.close();delete global.window;delete global.document;});
  await act(()=>root.render(m.ctx.page.render()));
  // The fiber that carries lookStore is the compare view; its props are what the panel passes down.
  const find=f=>{for(let n=f;n;n=n.sibling){if(n.memoizedProps?.lookStore)return n.memoizedProps;const r=n.child&&find(n.child);if(r)return r;}};
  const props=()=>find(root._internalRoot.current);
  const finish=async i=>{await act(()=>reads[i]());};
  if(loaded){await finish(0);A.equal(props().store.loading,undefined,'the first load finished');}
  return {m,p:pg.p,d,props,finish,reads,setters,act,unmount:async()=>{mounted=false;await act(()=>root.unmount());}};
}

test('the panel no longer offers refreshLooks (it had no caller)',async t=>{
  const {props}=await panel(t);
  A.equal(props().refreshLooks,undefined);A.equal(typeof props().setStore,'function','the compare view still gets its props');
});

test('the saved-look read that finishes after the panel was removed writes no state',async t=>{
  const {finish,reads,setters,unmount}=await panel(t,{loaded:false});
  A.equal(reads.length,1,'the first read is still waiting');await unmount();const before=setters.length;
  await finish(0);await settle();
  A.equal(setters.length,before,'state was written to a removed panel');
});

// afterPaint (controls.js) is an untracked setTimeout(fn,0). Every callback only looks up `.rt-panel ...` and focuses or scrolls it,
// so one that runs after the panel is gone finds nothing: no throw, no state write, no focus moved.
test('afterPaint work still queued when the panel is removed does nothing',async t=>{
  const {p,d,props,setters,act,unmount}=await panel(t);
  await act(()=>{props().openColor('text');props().refocus('.rt-add');});
  A.ok(p.timers.size>=2,'the afterPaint callbacks are queued');
  await unmount();const before=setters.length;d.activeElement?.blur?.();
  await p.run();
  A.equal(setters.length,before,'state was written to a removed panel');A.equal(d.activeElement,d.body);
});
