'use strict';
// What the chat snapshot reads (tail replies, the reply holding the selection, the selected text) over hidden rows,
// duplicate ids, nested rows and a session switch on reused DOM. The expected values were recorded on gauntlet-kabul-1,
// before rows() stopped checking the visibility of rows it neither claims nor reads.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {JSDOM}=require('node:module').createRequire(path.join(os.homedir(),'.hermes/hermes-agent/apps/desktop/package.json'))('jsdom');
const source=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const row=(id,html,attr='')=>`<div data-role="assistant" data-message-id="${id}" data-slot="aui_assistant-message-root"${attr}><div data-slot="aui_assistant-message-content"><div class="aui-md prose">${html}</div></div></div>`;
function atom(value){const subs=new Set();return {get:()=>value,listen:f=>(subs.add(f),()=>subs.delete(f)),set(v){value=v;for(const f of subs)f(v);}};}
function setup(rows){
  const w=new JSDOM(`<section data-chat-surface data-session-anchor="session-tile:A" data-composer-target="tile:A"><div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content">${rows}</div></div></section>`,{url:'https://fixture.invalid/#/A',runScripts:'outside-only'}).window;
  const state={focusedStoredSessionId:atom('A'),focusedSessionId:atom('rA'),activeSessionId:atom('rA'),focusedSessionOwner:atom({connectionId:'local',profile:'test'}),busyBySession:atom({}),busy:atom(false)};
  const chat=w.eval(source('addons/unified-geometry.js')+'\n'+source('addons/unified-chat-reading.js')+'\n'+source('addons/unified-chat.js')+'\ncreateUnifiedChat')({state},{});
  const d=w.document,select=(sel,from=0,to)=>{const n=d.querySelector(sel).firstChild,r=d.createRange();r.setStart(n,from);r.setEnd(n,to??n.length);w.getSelection().removeAllRanges();w.getSelection().addRange(r);};
  const snap=()=>{const s=chat.snapshot();return s&&JSON.parse(JSON.stringify({ids:s.responses.map(r=>r.id),texts:s.responses.map(r=>r.text),selection:s.selection}));};
  return {w,d,state,chat,select,snap};
}
const five=[1,2,3,4,5].map(i=>row('r'+i,`<p id="p${i}">reply ${i} text</p>`)).join('');

test('selection in the last, a middle and the first reply',()=>{
  const {chat,select,snap}=setup(five),out=[];
  out.push(snap());select('#p5',2,9);out.push(snap());select('#p3',0,7);out.push(snap());select('#p1');out.push(snap());chat.dispose();
  assert.deepEqual(out,[
    {ids:['r4','r5'],texts:['reply 4 text','reply 5 text'],selection:''},
    {ids:['r4','r5'],texts:['reply 4 text','reply 5 text'],selection:'ply 5 t'},
    {ids:['r3','r5'],texts:['reply 3 text','reply 5 text'],selection:'reply 3'},
    {ids:['r1','r5'],texts:['reply 1 text','reply 5 text'],selection:'reply 1 text'}]);
});

test('hidden and nested rows are skipped; a hidden twin is not a duplicate, a shown twin is',()=>{
  const {d,select,snap}=setup(row('a','<p>a</p>')+row('b','<p id="pb">b one</p>')+row('c','<p>c</p>',' hidden')+row('b','<p>b two</p>',' style="display:none"')+row('n','<p>outer</p>'+row('inner','<p>inner</p>'))),out=[];
  out.push(snap());select('#pb');out.push(snap());
  d.querySelectorAll('[data-message-id="b"]')[1].removeAttribute('style');out.push(snap());
  d.querySelector('[data-message-id="c"]').hidden=false;out.push(snap());
  assert.deepEqual(out,[
    {ids:['b','n'],texts:['b one','outer'],selection:''},
    {ids:['b','n'],texts:['b one','outer'],selection:'b one'},
    {ids:['a','n'],texts:['a','outer'],selection:''},
    {ids:['c','n'],texts:['c','outer'],selection:''}]);
});

test('after a session switch on reused DOM, rows the old session saw stay out; a row it never saw shown may join',()=>{
  const {d,state,select,snap}=setup(row('h','<p id="ph">hidden then</p>',' hidden')+five),out=[];
  out.push(snap());select('#p2');out.push(snap());
  state.focusedSessionOwner.set({connectionId:'local',profile:'other'});out.push(snap());
  d.querySelector('[data-message-id="h"]').hidden=false;select('#ph');out.push(snap());
  const fresh=d.createElement('div');fresh.innerHTML=row('r6','<p>reply 6</p>');d.querySelector('[data-slot="aui_thread-content"]').append(fresh.firstChild);out.push(snap());
  assert.deepEqual(out,[
    {ids:['r4','r5'],texts:['reply 4 text','reply 5 text'],selection:''},
    {ids:['r2','r5'],texts:['reply 2 text','reply 5 text'],selection:'reply 2 text'},
    null,
    {ids:['h'],texts:['hidden then'],selection:'hidden then'},
    {ids:['h','r6'],texts:['hidden then','reply 6'],selection:'hidden then'}]);
});
