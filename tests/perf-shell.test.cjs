'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const files = ['addons/text-colors','addons/reading-layout','addons/codex-style','addons/dom-sweeps',
  'addons/layout','addons/color-extras','addons/table-code','addons/graphite-colors','model','addons/sidebar-v6','theme-css'];
const {appLayoutCSS,duzen,groupsCSS,tabloKod} = Function(files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n')+'\nreturn {appLayoutCSS,duzen,groupsCSS,tabloKod}')();

test('Known Classic omits only the Portal block across shell switches',()=>{
  const value = {messageBubble:true,smallImages:true};
  const prefix = ":where(:scope):root[data-shell='portal']";
  const block = duzen.css(prefix,value,undefined,{portal:true});
  const both = appLayoutCSS(value);
  assert.ok(block && both.includes(block));
  const classic = appLayoutCSS(value,false);
  assert.equal(classic.includes(prefix),false);
  assert.equal(classic,both.replace(block,''));
  assert.ok(appLayoutCSS(value,true).includes(block));
  assert.equal(appLayoutCSS(value,false),classic);
});

test('Portal keeps only Classic sidebar rules and configured table/code CSS before its full block',()=>{
  const scope = ':where(:scope)';
  for (const value of [undefined, {chatScrollbar:true,wrapCode:true,stripedRows:false},
    {sidebarEdges:false,smallImages:false,messageBubble:false,tableCopy:false,tableLines:false,wideTables:false}]) {
    const v = duzen.normalize(value);
    const sidebar = Object.fromEntries(Object.keys(v).map(key=>[key,false]));
    sidebar.sidebarEdges = v.sidebarEdges;
    sidebar.chatScrollbar = v.chatScrollbar;
    const kept = [duzen.css(scope,sidebar),tabloKod.css(scope,v)].filter(Boolean).join('\n');
    const both = appLayoutCSS(value);
    const common = groupsCSS(scope,value);
    assert.ok(common && both.includes(common));
    const expected = both.replace(common,()=>kept);
    const portal = appLayoutCSS(value,true);
    assert.equal(portal.length,expected.length);
    assert.equal(portal,expected);
  }
});
