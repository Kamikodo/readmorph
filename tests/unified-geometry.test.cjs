const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = part => fs.readFileSync(path.join(__dirname, '../src', part), 'utf8');
const engine = () => Function(source('addons/unified-geometry.js') + ';return unifiedGeometry')();

test('absent, invalid and unrelated settings generate no host or preview rules', () => {
  const g = engine();
  for (const target of ['preview','chat']) {
    for (const raw of [undefined, null, false, [], {}, {nav:true}, {radius:-1}, {borderColor:'red; padding:0'}, {outer:41}, {shadowBlur:Infinity}, {scrollVisibility:'sometimes'}, {trackVisible:'false'}, {shadowOpacity:23}, {scrollOpacity:11}]) {
      assert.equal(g.css(target, raw), '');
    }
    for (let radius=0; radius<=28; radius++) assert.match(g.css(target,{radius}), new RegExp(`border-radius: ${radius}px`));
    assert.equal(g.css(target,{radius:5,outer:0,nav:true}),g.css(target,{radius:5}));
  }
});

const scratch = process.env.TMPDIR || require('node:os').tmpdir();

test('five sibling groups own the geometry fields; a flat draft, paired density presets and group resets touch only owned fields',()=>{
  const controls=Function('uiText','spacings','normalizeLayout',source('addons/unified-geometry.js')+source('panel/unified-geometry.js')+';return unifiedLayoutControls')(v=>v,[],()=>({}));
  const draft={unified:{nav:true}}, writes=[], legacy=[];
  const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity)});
  // Test the panel/kit boundary without reimplementing the shared widgets in this fixture.
  const ui=Object.fromEntries(['button','range','select','switch','color','group','segment'].map(tag=>[tag,props=>h(tag,props,props.children)]));
  const shell={layout:{spacing:'normal'},layoutDraft:{},layoutDirty:false,current:true,say(){},setLayoutDraft:f=>legacy.push(f({})),changeLayout:(...a)=>legacy.push(a)};
  function nodes(lang='en') {const list=[];function visit(n){if(n && typeof n==='object'){list.push(n);n.children.forEach(visit)}}visit(controls({...shell,h,ui,t:k=>k==='sampleLocale'?lang:k,draft,change:(key,v)=>{assert.equal(key,'unified');writes.push(v);draft.unified=v}}));return list;}
  const field=(tag,name)=>nodes().find(n=>n.tag===tag && (n.props.label===name||n.props['aria-label']===name))?.props;
  const button=name=>{const b=field('button',name);assert.ok(!b.disabled,name);b.onClick()};
  function preset(group,name){const s=field('segment',group),val=s.options.find(o=>o.label===name).value;s.onChange(val);assert.equal(field('segment',group).value,val);}
  // V6.12: Spacing and Shape each nest a closed 'Fine adjustments' fold for their numeric values; the five owners are the other groups.
  const fine=['layout-spacing-fine','layout-shape-fine'],allGroups=lang=>nodes(lang).filter(n=>n.tag==='group');
  assert.deepEqual(allGroups().map(n=>n.props.label),['Chat','Code & tables','Spacing','Fine adjustments','Shape','Fine adjustments','Scrollbar']);
  assert.deepEqual(allGroups().filter(n=>fine.includes(n.props.id)).map(n=>[n.props.id,n.props.open,n.props.reset]),fine.map(id=>[id,undefined,undefined]));
  assert.deepEqual(allGroups('tr').filter(n=>fine.includes(n.props.id)).map(n=>n.props.label),['İnce ayarlar','İnce ayarlar']);
  const groups=lang=>allGroups(lang).filter(n=>!fine.includes(n.props.id)),inside=g=>{const list=[];(function visit(n){if(n&&typeof n==='object'){list.push(n);n.children.forEach(visit)}})(g);return list.filter(n=>['range','color'].includes(n.tag)).map(n=>n.props.label)};
  // V6 LA-01: Chat, Code & tables, Spacing, Shape (corners, borders, shadows), Scrollbar. Surviving groups keep their ids.
  assert.deepEqual(groups().map(n=>n.props.label),['Chat','Code & tables','Spacing','Shape','Scrollbar']);
  assert.deepEqual(groups().map(n=>n.props.id),['chat','code-tables','spacing','shape','scrollbar'].map(id=>'layout-'+id));
  assert.deepEqual(groups().map(inside),[[],[],['Padding','Outer spacing'],['Corner radius','Border width','Border color','Border opacity','Shadow blur','Shadow distance','Shadow opacity'],[]]);assert.equal(writes.length,0);
  // The fine folds hold exactly those values, presets stay outside them in the owning group.
  assert.deepEqual(allGroups().filter(n=>fine.includes(n.props.id)).map(inside),[['Padding','Outer spacing'],['Corner radius','Border width','Border color','Border opacity','Shadow blur','Shadow distance','Shadow opacity']]);
  const segs=g=>{const list=[];(function visit(n){if(n&&typeof n==='object'){list.push(n);n.children.forEach(visit)}})(g);return list.filter(n=>n.tag==='segment').map(n=>n.props.label)};
  assert.deepEqual(groups().slice(2,4).map(segs),[['Content spacing','Interface density presets'],['Corner radius presets']]);
  assert.deepEqual(allGroups().filter(n=>fine.includes(n.props.id)).map(segs),[[],[]]);
  assert.deepEqual(groups('tr').slice(1).map(n=>n.props.label),['Kod ve tablolar','Spacing','Şekil','Kaydırma çubuğu']); // 'Spacing' is translated by the shared widget
  // LA-02: one reset per group, carried by the group (its open header), none per field.
  assert.deepEqual(groups().map(n=>n.props.reset.label),['Reset chat','Reset code & tables','Reset spacing','Reset shape','Reset scrollbar']);
  assert.ok(!nodes().some(n=>n.tag==='button'));
  const groupReset=label=>{const r=groups().find(n=>n.props.label===label).props.reset;assert.ok(!r.disabled,label);r.run();assert.ok(groups().find(n=>n.props.label===label).props.reset.disabled,label);};
  field('switch','messageBubble').onChange(true);assert.deepEqual(legacy,[{messageBubble:true}]);assert.equal(writes.length,0);
  for(const [name,inner,outer] of [['Compact',6,12],['Default',12,20],['Comfortable',16,26],['Spacious',20,32]]) {preset('Interface density presets',name);assert.deepEqual(draft.unified,{nav:true,inner,outer});}
  for(const [name,radius] of [['Square',0],['Soft',6],['Rounded',14]]){preset('Corner radius presets',name);assert.equal(draft.unified.radius,radius);}
  function edit(name,value,key){const spec=engine().ranges[key],p=field(spec?'range':key==='scrollVisibility'?'select':'color',name);
    if(spec)assert.deepEqual([p.min,p.max,p.step,p.unit],[...spec.slice(0,3),key.endsWith('Opacity')?'%':'px']);
    if(key==='scrollVisibility')assert.deepEqual(p.options.map(o=>o.value),['always','hover','scroll']);p.onChange(value);}
  const controlsAndValues=[['Corner radius',27,'radius'],['Border width',4,'borderWidth'],['Border color','#010203','borderColor'],['Border opacity',0,'borderOpacity'],['Shadow blur',22,'shadowBlur'],['Shadow distance',0,'shadowDistance'],['Shadow opacity',45,'shadowOpacity'],['Padding',29,'inner'],['Outer spacing',38,'outer']];
  for(const [name,value,key] of controlsAndValues){edit(name,value,key);assert.equal(draft.unified[key],value);}
  edit('Corner radius',32,'radius');assert.equal(draft.unified.radius,27);
  groupReset('Shape');assert.deepEqual(draft.unified,{nav:true,inner:29,outer:38});
  edit('Border width',2,'borderWidth');edit('Shadow opacity',0,'shadowOpacity');preset('Corner radius presets','Original');assert.deepEqual(draft.unified,{nav:true,inner:29,outer:38,borderWidth:2,shadowOpacity:0});groupReset('Shape');assert.deepEqual(draft.unified,{nav:true,inner:29,outer:38});
  field('switch','Customize scrollbar').onChange(true);
  for(const [name,value,key] of [['Scrollbar width',11,'scrollWidth'],['Thumb color','#223344','scrollThumb'],['Thumb radius',12,'scrollRadius'],['Thumb opacity',25,'scrollOpacity'],['Visibility','scroll','scrollVisibility']]) {edit(name,value,key);assert.equal(draft.unified[key],value);}
  assert.equal(field('color','Track color'),undefined);field('switch','Show track').onChange(true);edit('Track color','#445566','scrollTrack');assert.equal(draft.unified.scrollTrack,'#445566');
  groupReset('Scrollbar');assert.deepEqual(draft.unified,{nav:true,inner:29,outer:38});
  field('switch','Customize scrollbar').onChange(true);edit('Thumb opacity',25,'scrollOpacity');field('switch','Customize scrollbar').onChange(false);assert.deepEqual(draft.unified,{nav:true,inner:29,outer:38});groupReset('Spacing');assert.deepEqual(draft.unified,{nav:true});
});

const chrome = [process.env.CHROME_BIN,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p && fs.existsSync(p));
test('Chromium: both scoped roots paint, scroll, keep other surfaces untouched and restore native pixels', {skip:!chrome && 'No local Chromium'}, () => {
  const dir=fs.mkdtempSync(path.join(scratch,'geometry-'));
  const fixture=path.join(dir,'fixture.html');
  function measure() {
    const g=unifiedGeometry, by=id=>document.getElementById(id), roots=[by('preview'),by('live')], cards=[by('p'),by('c')], viewports=[by('pv'),by('lv')];
    const style=el=>getComputedStyle(el), read=el=>{const s=style(el);return [s.borderRadius,s.borderTopWidth,s.borderTopColor,s.boxShadow,s.paddingTop,s.marginBlockEnd]};
    const original=cards.map(read), headCount=document.head.childElementCount, cleanCount=roots.map(r=>r.childElementCount), unbound=read(by('foreign'));
    const clean=()=>roots.every((r,i)=>r.childElementCount===cleanCount[i]) && document.head.childElementCount===headCount && !document.querySelector('[data-rt-geometry-root],[data-rt-geometry-scrolling]');
    for(const r of roots) g.apply(r,{});
    const noChange=clean();
    const raw={radius:14,borderWidth:3,borderColor:'#204060',borderOpacity:50,shadowBlur:11,shadowDistance:7,shadowOpacity:40,inner:6,outer:12,scrollWidth:9,scrollOpacity:60,scrollThumb:'#112233',scrollRadius:5,trackVisible:true,scrollTrack:'#445566',scrollVisibility:'always'};
    const old=roots.map(r=>g.apply(r,raw)), painted=cards.map(read), outside=[read(by('nested')),read(by('inertCard')),read(by('foreign'))];
    const pseudo=(el,type,prop)=>getComputedStyle(el,'::-webkit-scrollbar'+type)[prop];
    const bars=viewports.map(el=>[style(el).scrollbarWidth,pseudo(el,'','width'),pseudo(el,'-thumb','backgroundColor'),pseudo(el,'-thumb','borderRadius'),pseudo(el,'-track','backgroundColor')]);
    const density=[[6,12],[12,20],[16,26],[20,32]].map(([inner,outer])=>roots.map((r,i)=>{
      g.apply(r,{inner,outer});old[i]();const box=cards[i].getBoundingClientRect(), next=cards[i].nextElementSibling.getBoundingClientRect();return [box.height,next.top-box.bottom];
    }));
    g.apply(roots[1],{outer:32},'wide');const wide=style(cards[1]).marginBlockEnd;
    const hiddenThumb=mode=>{g.apply(roots[0],{...raw,scrollVisibility:mode,trackVisible:false});return [pseudo(viewports[0],'-thumb','backgroundColor'),pseudo(viewports[0],'-track','backgroundColor')];};
    const hover=hiddenThumb('hover'), resting=hiddenThumb('scroll');viewports[0].dispatchEvent(new Event('scroll'));
    const scrolling=pseudo(viewports[0],'-thumb','backgroundColor');
    return new Promise(resolve=>setTimeout(()=>{
      const idle=pseudo(viewports[0],'-thumb','backgroundColor');
      g.apply(by('unknown'),raw); for(const r of roots) g.apply(r,{});
      resolve({noChange,original,painted,outside,unbound,bars,density,wide,hover,resting,scrolling,idle,restored:cards.map(read),unknown:by('unknown').childElementCount,
        clean:clean()});
    },1200));
  }
  const panel=source('panel.css');
  const card='data-slot="code-card"';
  fs.writeFileSync(fixture,`<!doctype html><html lang="en" style="--theme-foreground:#272727;--theme-background-seed:#ffffff"><style>${panel}</style><style>.measured{box-sizing:content-box;min-height:10px;height:10px}.stack{display:flex;flex-direction:column;align-items:flex-start}#pv,#lv{height:30px;overflow:auto}[data-slot=aui_thread-viewport]{scrollbar-width:none}[data-slot=code-card]{border-radius:2px}</style><div class="rt-panel"><section class="preview" data-okuma-preview id="preview"><div class="rt-chat chat stack" id="pv"><div class="question measured" id="p"></div><span></span></div></section></div><section data-chat-surface id="live"><div data-slot="aui_thread-viewport" class="stack" id="lv"><div ${card} class="measured" id="c"></div><span></span></div><div data-chat-surface><div ${card} id="nested"></div></div><div inert><div ${card} id="inertCard"></div></div></section><div ${card} id="foreign"></div><section id="unknown"></section><output></output><script>${source('addons/unified-geometry.js')}\n(async()=>{try{document.querySelector('output').textContent=JSON.stringify(await (${measure})())}catch(e){document.querySelector('output').textContent=String(e)}})()</script>`);
  const run=require('node:child_process').spawnSync(chrome,['--headless','--disable-background-networking','--disable-sync','--disable-component-update','--no-first-run','--no-default-browser-check','--host-resolver-rules=MAP * ~NOTFOUND',`--user-data-dir=${dir}/profile`,'--virtual-time-budget=1600','--dump-dom',require('node:url').pathToFileURL(fixture).href],{encoding:'utf8',timeout:25000});
  // A loaded machine can make Chrome's shutdown watchdog end the process with 2 after the DOM was dumped; the measurements below still decide.
  const teardown=run.status===2 && /Teardown watchdog expired/.test(run.stderr);
  assert.equal(teardown?0:run.status,0,run.error?.message || run.stderr?.slice(-400));
  const output=run.stdout.match(/<output>([^<]+)<\/output>/)?.[1]; assert.ok(output?.startsWith('{'),output || 'no measurements');
  const m=JSON.parse(output); assert.equal(m.noChange,true);
  for(const c of m.painted) assert.deepEqual(c,['14px','3px','rgba(32, 64, 96, 0.5)','rgba(0, 0, 0, 0.4) 0px 7px 11px 0px','6px','12px']);
  for(const c of m.outside) assert.deepEqual(c,m.unbound);
  for(const b of m.bars) assert.deepEqual(b,['auto','9px','rgba(17, 34, 51, 0.6)','5px','rgb(68, 85, 102)']);
  for(let i=0;i<2;i++) {assert.deepEqual(m.density.map(pair=>pair[i][1]),[12,20,26,32]);const heights=m.density.map(pair=>pair[i][0]);assert.deepEqual(heights.map(h=>h-heights[0]),[0,12,20,28]);}
  assert.equal(m.wide,'40px');assert.deepEqual(m.hover,['rgba(0, 0, 0, 0)','rgba(0, 0, 0, 0)']);assert.deepEqual(m.resting,m.hover);
  assert.equal(m.scrolling,'rgba(17, 34, 51, 0.6)');assert.equal(m.idle,m.hover[0]);assert.deepEqual(m.restored,m.original);assert.equal(m.unknown,0);assert.equal(m.clean,true);
});

test('Rounded messages: the bubble has no bottom margin, so outer spacing cannot push the action row away from it', () => {
  const layout = source('addons/layout.js');
  // The row keeps its own 1px (its content sits 8 to 9px lower inside it); the bubble's margin (outer spacing, not !important) is
  // cancelled on the same rule that already targets it.
  assert.match(layout, /rule\(\[ROW\], `position: static !important;[^`]*margin-top: 0\.0625rem !important;/);
  assert.match(layout, /rule\(\["\[data-slot='aui_user-bubble-actions'\] \[data-context-menu-skip\] > \.composer-human-message"\], '[^']*margin-block-end: 0 !important;'\)/);
  assert.doesNotMatch(engine().css('chat', {outer: 20}), /!important/);
});
