'use strict';
// refreshLooks (src/panel/render.js, offered to the panel through its props): an async read that writes the saved-look list.
// Two reads that finish out of order, or one that finishes after the panel is gone, must not leave the wrong list or write state.
const test=require('node:test'),A=require('node:assert/strict');
const {page,load,mount,settle,desktop}=require('./gauntlet-harness.cjs');
const React=desktop('react'),{createRoot}=desktop('react-dom/client');

async function panel(t){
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
  // The fiber that carries refreshLooks is the compare view; its props are what the panel passes down.
  const find=f=>{for(let n=f;n;n=n.sibling){if(typeof n.memoizedProps?.refreshLooks==='function')return n.memoizedProps;const r=n.child&&find(n.child);if(r)return r;}};
  const props=()=>find(root._internalRoot.current);
  const finish=async i=>{await act(()=>reads[i]());};
  await finish(0);A.equal(props().store.loading,undefined,'the first load finished');
  return {m,props,finish,reads,setters,act,unmount:async()=>{mounted=false;await act(()=>root.unmount());}};
}
// The snapshot tells which read produced the list: storage holding [] gives 'legacy', no key at all gives 'files'.
const source=p=>p.store.snapshot.source;

test('two refreshLooks calls that finish in reverse order leave the result of the last call',{todo:'finding: render.js refreshLooks has no call counter or live flag, so a slower earlier read overwrites a newer one'},async t=>{
  const {m,props,finish,act}=await panel(t);A.equal(source(props()),'legacy');
  const refresh=props().refreshLooks,first=refresh(),second=refresh();await settle();
  m.raw.delete('kayitlar');await finish(2);await second;A.equal(source(props()),'files','the later call finished first');
  m.raw.set('kayitlar',[]);await finish(1);await first;await act(()=>{});
  A.equal(source(props()),'files','the earlier call, finishing last, replaced the newer list');
});

test('a refreshLooks call that finishes after the panel was removed writes no state',{todo:'finding: render.js refreshLooks has no live flag (the load effect next to it has one)'},async t=>{
  const {props,finish,setters,unmount}=await panel(t);
  const pending=props().refreshLooks();await settle();await unmount();const before=setters.length;
  await finish(1);await pending;await settle();
  A.equal(setters.length,before,'state was written to a removed panel');
});

test('refreshLooks alone, in order, does replace the list (the harness sees a real write)',async t=>{
  const {m,props,finish}=await panel(t);A.equal(source(props()),'legacy');
  const done=props().refreshLooks();await settle();m.raw.delete('kayitlar');await finish(1);await done;
  A.equal(source(props()),'files');
});
