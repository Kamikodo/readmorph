'use strict';
// Shared by unified-shell.test.cjs and v6-sidebar-nav.test.cjs (V6.7): a component host with React-like hooks (state with updater
// functions, effects keyed on their dependencies, refs bound to mock elements) and a small element tree, so the navigation list's
// placement after Hermes' New chat block can be exercised without a browser.

// A small element tree: parentNode/children, attributes, matches() against a fixed list of selectors, after/appendChild/remove.
function makeDom(){
  const log=[];
  const detach=x=>{const p=x.parentNode;if(p){p.children.splice(p.children.indexOf(x),1);x.parentNode=null;}};
  const el=(name,selectors=[])=>{const e={name,attrs:new Map(),children:[],parentNode:null,isConnected:true,
    setAttribute(k,v){e.attrs.set(k,String(v));},removeAttribute(k){e.attrs.delete(k);},hasAttribute(k){return e.attrs.has(k);},getAttribute(k){return e.attrs.has(k)?e.attrs.get(k):null;},
    matches(s){return s.split(',').map(x=>x.trim()).some(x=>selectors.includes(x));},
    contains(x){for(let n=x;n;n=n.parentNode)if(n===e)return true;return false;},
    get previousElementSibling(){const p=e.parentNode;return p?p.children[p.children.indexOf(e)-1]||null:null;},
    get nextElementSibling(){const p=e.parentNode;return p?p.children[p.children.indexOf(e)+1]||null:null;},
    appendChild(x){log.push(['appendChild',e.name,x.name]);detach(x);e.children.push(x);x.parentNode=e;return x;},
    after(x){log.push(['after',e.name,x.name]);const p=e.parentNode;detach(x);p.children.splice(p.children.indexOf(e)+1,0,x);x.parentNode=p;},
    remove(){log.push(['remove',e.name]);detach(e);},
    focus(){}};return e;};
  // Hermes' chat list column: New chat block (the anchor), then the agent groups.
  const column=()=>{const col=el('column',['.portal-sidebar-content']),head=el('head'),anchor=el('anchor',['[data-slot="new-session-split"]']),groups=el('groups');
    for(const c of [head,anchor,groups]){c.parentNode=col;col.children.push(c);}return {col,anchor,head,groups};};
  return {log,el,column,detach};
}

// MutationObserver stand-in: records every observe() and disconnect(); fire() calls the callback of observers still connected.
function makeObservers(){
  const made=[];
  class MO{constructor(cb){this.cb=cb;this.targets=[];this.disconnected=0;made.push(this);}
    observe(target,opts){this.targets.push([target,opts]);}disconnect(){this.targets=[];this.disconnected++;}}
  const fire=pred=>{for(const o of made)if(o.targets.some(([t,opts])=>pred(t,opts)))o.cb([]);};
  return {MO,made,fire};
}

// A component host: mount() is one place the component is drawn, with its own state; draw(C) renders, runs the effects whose
// dependencies changed (cleaning up the previous run first) and renders again while state changed, like React does; gone()
// unmounts it. Each mount owns a wrapper element holding the list element; the component's two refs (list, then wrapper) get them.
function makeHost(dom){
  let cur=null;
  const hooks={useState:v=>cur.useState(v),useEffect:(f,d)=>cur.useEffect(f,d),useLayoutEffect:(f,d)=>cur.useEffect(f,d),useRef:v=>cur.useRef(v)};
  const mount=()=>{const s=[],deps=[],cleanups=new Map(),pending=[];let at=0,refs=0,dirty=false;
    const wrap=dom.el('wrap'),list=dom.el('list');list.parentNode=wrap;wrap.children.push(list);const bound=[list,wrap];
    const me={wrap,list,
      useState:v=>{const i=at++;if(!(i in s))s[i]=typeof v==='function'?v():v;return [s[i],x=>{const n=typeof x==='function'?x(s[i]):x;if(n!==s[i]){s[i]=n;dirty=true;}}];},
      useEffect:(f,d)=>{const i=at++;const old=deps[i];if(!old||!d||d.length!==old.length||d.some((v,k)=>v!==old[k])){deps[i]=d||[];pending.push([i,f]);}},
      useRef:v=>{const i=at++;if(!(i in s))s[i]={current:refs<bound.length?bound[refs++]:v};return s[i];},
      draw(C){for(let n=0;n<20;n++){cur=me;at=0;dirty=false;const out=C();
        for(const [i,f] of pending.splice(0)){cleanups.get(i)?.();const c=f();cleanups.set(i,typeof c==='function'?c:null);}
        if(!dirty){cur=me;at=0;return C();}}throw Error('render loop');},
      gone(){for(const c of cleanups.values())c?.();cleanups.clear();}};
    return me;};
  return {hooks,mount};
}

module.exports={makeDom,makeObservers,makeHost};
