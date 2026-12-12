'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{host,launch}=require('./polish-visual-host.cjs');

// Compare is a hold button on the one preview: held shows Saved in place. Nothing moves or resizes, and the chat keeps its scroll.
async function compareLayout(p){
  const button=p.locator('#compare');if(await button.isDisabled())return 'off';
  // V6.4: the compact sample is short; the full example (Full example toggle) is the one that scrolls.
  assert.equal(await p.locator('.rt-full-toggle').count(),0,'V6.11: the full example shows without a toggle');

  const boxes=()=>p.locator('.rt-preview-workspace').evaluate(w=>[w,w.querySelector('#compare'),w.querySelector('#rt-preview')].map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round).join(',')}).join(' '));
  const chat=p.locator('#rt-preview .rt-chat'),before=await boxes();assert.equal(await chat.evaluate(e=>{e.scrollTop=48;return e.scrollTop}),48);
  const r=await button.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
  assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await p.locator('#rt-preview[data-rt-saved]').count(),1);assert.equal(await p.locator('dialog[open]').count(),0);
  assert.equal(await boxes(),before);assert.equal(await chat.evaluate(e=>e.scrollTop),48);
  const g=await p.locator('.rt-panel').evaluate(geometry);assert.ok(g.foot&&g.tabs,JSON.stringify(g));
  await p.waitForTimeout(320);await p.mouse.up();assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal(await p.locator('#rt-preview[data-rt-saved]').count(),0);assert.equal(await boxes(),before);
  return 'held';
}
function rangeGeometry(row){
  const box=s=>row.querySelector(s).getBoundingClientRect(),l=box('label'),r=box('[type=range]'),n=box('[type=number]'),u=box('.unit');
  const level=(a,b)=>Math.abs(a.top+a.height/2-b.top-b.height/2)<=1;
  return {width:n.width,right:n.right,hit:r.height>=24&&n.height>=26,units:level(n,u)&&n.right<=u.left,
    single:level(l,r)&&level(r,n)&&l.right<=r.left&&r.right<=n.left,double:level(l,n)&&l.right<=n.left&&r.top>=n.bottom&&r.width>=n.right-l.left};
}
function geometry(el){
  const box=e=>e.getBoundingClientRect(),hit=e=>{const r=box(e);return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
  const side=box(el.querySelector('.rt-side')),preview=box(el.querySelector('.rt-preview-workspace')||el.querySelector('#rt-preview'));
  const tabs=[...el.querySelectorAll('[role=tab]')],foot=el.querySelector('.rt-foot'),save=foot.querySelector('.primary');
  const search=el.querySelector('header>.rt-tools>button[aria-haspopup=dialog]'),s=box(search);
  const textFits=e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),b=box(e);return t.width>0&&t.left>=b.left-1&&t.right<=b.right+1};
  return {w:el.clientWidth,overflow:el.scrollWidth-el.clientWidth,preview:Math.round(preview.width),inspector:Math.round(side.width),stacked:preview.bottom<=side.top,
    sideBySide:side.right<=preview.left,search:hit(search)&&s.width>=28&&s.height>=28,tabs:tabs.length===5&&tabs.every(e=>{e.scrollIntoView({block:'nearest',inline:'nearest'});return hit(e)&&textFits(e)}),
    foot:hit(save)&&box(foot).bottom<=innerHeight&&!!foot.closest('.rt-side')&&!el.querySelector(':scope>header .rt-byline')&&
      // V6.12: the signature shows only while no status is visible; otherwise the visible status (e.g. Unsaved changes) takes its place, reachable on screen.
      (()=>{const b=foot.querySelector(':scope>.rt-byline'),s=foot.querySelector('.rt-status'),shown=!s.classList.contains('rt-visually-hidden');
        return b?b.textContent==='Designed by Kamikodo'&&!shown:shown&&s.textContent.length>0&&hit(s)&&textFits(s)})()};
}
test('V8.2 source shell and CSS Compare contract',async t=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();t.after(()=>browser.close());
  for(const lang of ['tr','en'])for(const scheme of ['dark','light'])await t.test(`${lang}/${scheme}`,async t=>{
    const {p,close}=await open(browser,{lang,scheme});try{
      for(const width of [320,820,1440]){
        // The work area is sized from its own top (header and tabs may wrap) by a ResizeObserver: let it settle for a frame.
        await p.setViewportSize({width,height:720});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const shell=p.locator('.rt-panel');
        const g=await shell.evaluate(geometry);assert.equal(g.w,width);assert.ok(g.overflow<=1&&g.search&&g.tabs&&g.foot,JSON.stringify(g));
        // V6.12: stacked, the preview precedes the settings in the document too (Tab order follows what is seen); side by side, settings come first.
        assert.deepEqual(await p.locator('.rt-work').evaluate(m=>[...m.children].map(e=>e.classList.contains('rt-side')?'side':e.classList.contains('rt-preview-workspace')?'preview':e.className)),width===320?['preview','side']:['side','preview']);
        if(width===320)assert.ok(g.stacked&&g.preview===g.inspector,JSON.stringify(g));
        // V5: about 55/45 (the settings column never under 300px; the work area stops at 1200px).
        else assert.ok(g.sideBySide&&g.preview>g.inspector&&g.inspector>=300&&Math.abs(g.inspector/(g.preview+g.inspector)-.45)<.02,JSON.stringify(g));
        if(width===320){await p.locator('.rt-preview-collapse').waitFor();assert.equal(await p.locator('.rt-preview-collapse').getAttribute('aria-expanded'),'true')}
        await p.locator('#rt-preview').waitFor();const rightGap=await p.locator('#compare').evaluate(e=>e.parentElement.getBoundingClientRect().right-e.getBoundingClientRect().right);assert.ok(rightGap>=0&&rightGap<=12,String(rightGap));
        const cards=await compareLayout(p);
        // V6.12: Code is the Typography tab's one fold (details#type-code, closed by default); opened, the code font is reachable.
        await p.locator('#rt-tab-Typography').click();
        {const folds=await p.locator('#rt-pane-Typography details').evaluateAll(d=>d.map(n=>[n.id,n.open,!!n.closest('.rt-type-code')]));
          assert.deepEqual(folds.map(([id,,inCode])=>[id,inCode]),[['type-code',true]]);
          if(width===320)assert.equal(folds[0][1],false,'closed by default');
          if(!folds[0][1]){assert.equal(await p.locator('#rt-font-codeFont').isVisible(),false);await p.locator('#type-code>summary').click();}
          assert.equal(await p.locator('#rt-font-codeFont').isVisible(),true);}
        const values=[];for(const row of await p.locator('#rt-pane-Typography .range:visible').all())values.push(await row.evaluate(rangeGeometry));
        assert.ok(values.length===4&&values.every(v=>v.hit&&v.units&&(g.inspector<=375?v.double:v.single)&&v.width===(g.inspector<=375?54:58)&&Math.abs(v.right-values[0].right)<=1),JSON.stringify(values));
        await p.locator('#rt-tab-Themes').click();const tile=p.getByRole('button',{name:'Beacon',exact:true});await tile.click();
        assert.equal(await tile.getAttribute('aria-pressed'),'true');assert.equal(await tile.locator('.check').count(),0);
        const selected=e=>{const s=getComputedStyle(e.querySelector('.swatch'));return [s.borderWidth,s.outlineStyle,getComputedStyle(e).boxShadow]};
        // G077 / V3: the selected swatch keeps its 1px border (accent) and adds no outline, so its content does not move.
        assert.deepEqual(await tile.evaluate(selected),['1px','none','none']);
        await p.locator('#rt-tab-Colors').click();await p.locator('[data-role=tableStripe]').click();
        // V6 CO-06: previous | current share one 28px sample.
        {const r=await p.locator('.rt-split-swatch').boundingBox();assert.ok(Math.abs(r.width-28)<1&&Math.abs(r.height-28)<1,JSON.stringify(r));
          for(const id of ['previousSwatch','currentSwatch']){const h=await p.locator('#'+id).boundingBox();assert.ok(Math.abs(h.width-14)<1&&Math.abs(h.height-28)<1,JSON.stringify({id,h}));}}
        await p.locator('#closePicker').click();await p.locator('#rt-tab-Themes').click();
        t.diagnostic(`${width}px: preview=${g.preview}, inspector=${g.inspector}, compare=${cards}`);
      }
      await p.emulateMedia({forcedColors:'active'});await p.locator('#rt-tab-Themes').focus();await p.keyboard.press('ArrowRight');
      assert.equal(await p.locator('.rt-tabs :focus-visible').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
      await p.keyboard.press('ArrowLeft');const beacon=p.getByRole('button',{name:'Beacon',exact:true});await beacon.focus();assert.equal(await beacon.evaluate(e=>e.matches(':focus-visible')&&getComputedStyle(e.querySelector('.swatch')).outlineStyle==='solid'),true); // V3: the card's focus ring is drawn on its swatch, apart from the selection border.
      assert.equal(await beacon.getAttribute('aria-pressed'),'true');assert.deepEqual(await beacon.locator('.swatch').evaluate(e=>{const s=getComputedStyle(e);return [s.borderWidth,s.outlineStyle,s.outlineWidth,s.outlineOffset]}),['1px','solid','2px','2px'],'selected and focused: the 2px focus ring, not the selection outline');
    }finally{await close()}
  });
});
