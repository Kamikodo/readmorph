'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{host,launch,expect}=require('./polish-visual-host.cjs');

test('Saved and Draft scroll independently; only Draft paints its on-scroll thumb and track',async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();t.after(()=>browser.close());
  const {p,close}=await open(browser);try{

    await p.setViewportSize({width:1440,height:660});
    await p.getByRole('button',{name:'Beacon',exact:true}).click();await p.getByRole('button',{name:'Dark',exact:true}).click();await p.getByRole('tab',{name:'Layout'}).click();
    await p.locator('#layout-scrollbar>summary').click();
    await p.getByRole('switch',{name:'Customize scrollbar'}).click();await p.getByRole('switch',{name:'Show track'}).click();
    await p.getByRole('combobox',{name:'Visibility'}).selectOption('scroll');
    await p.getByRole('button',{name:'Compare',exact:true}).click();
    const chats=p.locator('.rt-compare-content .rt-compare-paper>.rt-chat');await expect(chats).toHaveCount(2);
    const [saved,draft]=await chats.all();assert.equal(await saved.innerText(),await draft.innerText());
    const state=el=>({height:el.clientHeight,content:el.scrollHeight,top:el.scrollTop,marked:el.hasAttribute('data-rt-geometry-scrolling'),
      paper:getComputedStyle(el.parentElement).backgroundColor,thumb:getComputedStyle(el,'::-webkit-scrollbar-thumb').backgroundColor,track:getComputedStyle(el,'::-webkit-scrollbar-track').backgroundColor});
    const a=await saved.evaluate(state),b=await draft.evaluate(state);
    console.log(`Compare scrollHeight/clientHeight: Saved ${a.content}/${a.height}, Draft ${b.content}/${b.height}`);
    for(const s of [a,b])assert.ok(s.height>0&&s.content>s.height,JSON.stringify(s));
    assert.notEqual(a.paper,b.paper);assert.equal(b.marked,false);
    await draft.evaluate(el=>el.scrollTop=64);await expect(draft).toHaveAttribute('data-rt-geometry-scrolling',/\d+/);
    const active=await draft.evaluate(state);assert.equal(active.top,64);assert.notEqual(active.thumb,b.thumb);assert.notEqual(active.track,b.track);
    assert.deepEqual(await saved.evaluate(state),a);await saved.evaluate(el=>el.scrollTop=32);
    assert.deepEqual(await saved.evaluate(state),{...a,top:32});assert.equal(await draft.evaluate(el=>el.scrollTop),64);
    await expect(draft).not.toHaveAttribute('data-rt-geometry-scrolling',/\d+/);assert.deepEqual(await draft.evaluate(state),{...b,top:64});
  }finally{await close();}
});
