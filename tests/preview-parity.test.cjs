'use strict';
// The Typography preview against Hermes' own chat, in real Chrome (tests/preview-parity-harness.cjs): Kamikodo, dark and light, Text size
// 14.2 px, line 1.3, paragraphs .75em, 75ch, code 100%. The preview's sample must draw what the chat draws for the same settings:
// headings, paragraphs, list spacing, inline code, the code card and its copy icon, and table cells (their row pitch).
// Colors and fonts the preview paints itself on purpose (palette tokens) are compared where the chat paints the same role.
const test=require('node:test'),A=require('node:assert/strict');
let H,skip=false;
try{H=require('./preview-parity-harness.cjs');if(!H.available())skip='needs Google Chrome and a built Hermes Desktop (apps/desktop/dist)';}catch(e){skip='needs Playwright from the Hermes source: '+String(e.message).split('\n')[0];}
const px=v=>parseFloat(v);
const near=(a,b,tol,msg)=>A.ok(Math.abs(px(a)-px(b))<=tol,`${msg}: preview ${a}, chat ${b} (±${tol})`);

for(const scheme of ['dark','light'])test(`Kamikodo ${scheme}: the Typography preview draws what the chat draws`,{skip,timeout:120000},async()=>{
  const {launch}=require('./polish-visual-host.cjs');
  const browser=await launch();
  try{
    const f=await H.open(browser,H.bundleFromSrc(),{scheme});
    try{
      const m=await H.measure(f.p),bad=[];
      const check=fn=>{try{fn();}catch(e){bad.push(e.message);}};
      const pair=n=>{const {preview,reference}=m[n];A.ok(reference,`reference ${n} missing`);return [preview,reference];};
      const same=(n,props,tol=0.05)=>{const [a,b]=pair(n);if(!a){bad.push(`${n}: missing in the preview`);return;}
        for(const k of props)check(()=>typeof b[k]==='string'&&!/^-?[\d.]+px$/.test(b[k])?A.equal(a[k],b[k],`${n} ${k}`):near(a[k],b[k],tol,`${n} ${k}`));};
      // Body text: the settings themselves.
      same('p',['fontSize','lineHeight','marginBottom','color','fontWeight']);
      A.equal(px(m.p.reference.fontSize),14.2,'the chat text is 14.2px');A.equal(px(m.p.reference.lineHeight)/14.2,1.3,'line height 1.3');
      // Headings: Kamikodo's sizes, weight, ink, line and Hermes' tracking.
      same('h2',['fontSize','fontWeight','lineHeight','color','letterSpacing']);
      same('h3',['fontSize','fontWeight','lineHeight','color','marginTop','marginBottom']);
      same('p',['width'],0.1);
      for(const n of ['p','h2','h3','td','code text'])same(n,['webkitFontSmoothing']);
      same('list',['marker','marginTop','marginBottom'],0.1);
      same('inline code',['backgroundColor']);
      same('table',['borderBottomWidth','borderBottomColor','width','height'],1);
      same('th',['borderBottomWidth','borderBottomColor']);
      for(const name of ['h2','h3','p','code text'])check(()=>{
        const [a,b]=pair(name);A.equal(a?.fontFamily.split(',')[0],b.fontFamily.split(',')[0],name+' primary font');
      });
      same('bold',['color','fontWeight']);same('link',['color','textDecorationLine']);
      // List: the item pitch (Kamikodo keeps items .25em apart over Hermes' prose margins) and the text's indent from the list edge.
      check(()=>near(m.list.preview.pitch,m.list.reference.pitch,0.5,'list item pitch'));
      check(()=>near(m.list.preview.textLeft,m.list.reference.textLeft,1,'list text indent'));
      // Inline code: size, padding and corner of the Layout tab's rounded style.
      same('inline code',['fontSize','paddingTop','paddingLeft','borderTopLeftRadius','color']);
      // Code card: text size and line, the text's inset from the card's edge, the card's corner.
      same('code text',['fontSize','lineHeight']);
      check(()=>near(m['code block'].preview.textLeft,m['code block'].reference.textLeft,1,'code text inset left'));
      check(()=>near(m['code block'].preview.textTop,m['code block'].reference.textTop,1,'code text inset top'));
      same('code block',['borderTopLeftRadius']);
      // Copy icon: Hermes' 12px icon in the muted ink.
      same('copy icon',['width','height','iconColor'],0.01);
      // Tables: cell text, line, padding, header weight, the 8px corner and the body row pitch (the 31 vs 38px rows at 13px).
      same('th',['fontSize','lineHeight','paddingTop','paddingLeft','fontWeight']);
      same('td',['fontSize','lineHeight','paddingTop','paddingLeft']);
      same('table',['borderTopLeftRadius']);
      check(()=>near(m['body row'].preview.height,m['body row'].reference.height,1,'table body row height'));
      // Use the installed lexer for Python too. The JS sample below covers the full line.
      const python=await H.highlightSample('python','n = 1 # sample');
      const comments=await f.p.evaluate(html=>{
        const pre=document.querySelector('#rt-ref pre.shiki'), holder=document.createElement('div');
        holder.innerHTML=html;pre.after(holder);
        const read=el=>{const s=getComputedStyle(el);return [s.color,s.fontStyle]};
        const result=[read(holder.querySelector('code .line span:last-child')),read(document.querySelector('#rt-v9-code .long-code'))];
        holder.remove();return result;
      },python);
      check(()=>A.deepEqual(comments[0],comments[1]));
      check(()=>A.equal(comments[0][1],'italic'));
      // Compare painted characters independently of token boundaries.
      const [sample,chat]=await f.p.evaluate(()=>['#rt-v9-code','#rt-ref pre.shiki code'].map(sel=>{
        const root=document.querySelector(sel),walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),ink=[];
        for(let n;n=walk.nextNode();){const s=getComputedStyle(n.parentElement);
          for(const ch of n.data)if(!/\s/.test(ch))ink.push(ch+':'+s.webkitTextFillColor+':'+s.fontStyle);}
        return {ink,text:root.innerText};
      }));
      check(()=>A.equal(sample.text,chat.text));
      const diffs=chat.ink.filter((v,i)=>sample.ink[i]!==v);
      check(()=>A.equal(diffs.length,0,`${diffs.length} token characters differ: ${[...new Set(diffs.map(x=>x.slice(2)))].join('; ')}`));
      await f.p.mouse.move(0,0);
      for(const sel of ['#rt-ref [data-slot="code-card"] button','#rt-v9-copyCode']){
        const btn=f.p.locator(sel),opacity=()=>btn.evaluate(el=>getComputedStyle(el).opacity);
        await btn.scrollIntoViewIfNeeded();
        const idle=await opacity();check(()=>A.equal(idle,'0',sel+' idle'));
        await btn.hover();await f.p.waitForFunction(s=>getComputedStyle(document.querySelector(s)).opacity==='1',sel);
        await f.p.mouse.move(0,0);await f.p.keyboard.press('Tab');await btn.focus();
        await f.p.waitForFunction(s=>document.querySelector(s).matches(':focus-visible')&&getComputedStyle(document.querySelector(s)).opacity==='1',sel);
        await btn.blur();
      }
      for(const sel of ['#rt-ref .aui-md-table','.preview .chat .tablewrap']){
        const box=await f.p.locator(sel).evaluate(el=>{
          const table=el.querySelector('table'),style=getComputedStyle(el);
          const stripe=row=>[row,row.cells[1]].map(node=>getComputedStyle(node).backgroundColor);
          const rows=Array.from(table.tBodies[0].rows,stripe);
          const frame=[style.borderWidth,style.padding];
          const line=getComputedStyle(table.querySelector('th')).borderBottomWidth;
          el.style.width='200px';
          table.style.setProperty('min-width','750px','important');
          el.scrollLeft=40;
          return {frame,line,rows,scroll:el.scrollLeft};
        });
        check(()=>A.deepEqual(box.frame,['0px','0px'],sel+' outer frame'));
        check(()=>A.equal(box.line,'2px',sel+' header rule'));
        check(()=>A.notDeepEqual(box.rows[0],box.rows[1],sel+' stripes'));
        check(()=>A.equal(box.scroll,40,sel+' horizontal scroll'));
      }
      // Page errors and blocked requests are checked by close() (polish-visual-host).
      A.deepEqual(bad,[],`${bad.length} differences:\n`+bad.join('\n'));
    }finally{await f.close();}
  }finally{await browser.close();}
});
