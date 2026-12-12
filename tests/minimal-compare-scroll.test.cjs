'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{host,launch,expect}=require('./polish-visual-host.cjs');

test('Draft paints its on-scroll thumb and track; holding Compare shows Saved at the same scroll',async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();t.after(()=>browser.close());
  const {p,close}=await open(browser);try{

    await p.setViewportSize({width:1440,height:660});
    await p.getByRole('button',{name:'Beacon',exact:true}).click();await p.getByRole('button',{name:'Dark',exact:true}).click();await p.getByRole('tab',{name:'Layout'}).click();
    await p.locator('#layout-scrollbar>summary').click();
    // V6.4: the full example (Full example toggle) is the sample that scrolls.
    /* V6.11: the full example shows without a toggle. */await expect(p.locator('.rt-preview-bar .rt-full-toggle')).toHaveCount(0);

    await p.getByRole('switch',{name:'Customize scrollbar'}).click();await p.getByRole('switch',{name:'Show track'}).click();
    await p.getByRole('combobox',{name:'Visibility'}).selectOption('scroll');
    // One paper: Draft paints its on-scroll thumb; holding Compare shows Saved in the same scroller, so the scroll position stays.
    const chat=p.locator('#rt-preview>.rt-chat'),button=p.locator('#compare');
    const state=el=>({height:el.clientHeight,content:el.scrollHeight,top:el.scrollTop,paper:getComputedStyle(el.parentElement).backgroundColor,thumb:getComputedStyle(el,'::-webkit-scrollbar-thumb').backgroundColor,track:getComputedStyle(el,'::-webkit-scrollbar-track').backgroundColor});
    const b=await chat.evaluate(state);assert.ok(b.height>0&&b.content>b.height,JSON.stringify(b));await expect(chat).not.toHaveAttribute('data-rt-geometry-scrolling',/\d+/);
    await chat.evaluate(el=>el.scrollTop=64);await expect(chat).toHaveAttribute('data-rt-geometry-scrolling',/\d+/);
    const active=await chat.evaluate(state);assert.equal(active.top,64);assert.notEqual(active.thumb,b.thumb);assert.notEqual(active.track,b.track);
    const r=await button.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(1);
    const held=await chat.evaluate(state);assert.equal(held.top,64);assert.notEqual(held.paper,b.paper);
    await p.waitForTimeout(320);await p.mouse.up();await expect(p.locator('#rt-preview[data-rt-saved]')).toHaveCount(0);
    await expect(chat).not.toHaveAttribute('data-rt-geometry-scrolling',/\d+/);assert.deepEqual(await chat.evaluate(state),{...b,top:64});
  }finally{await close();}
});
