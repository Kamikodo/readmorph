'use strict';
const test=require('node:test'), A=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const src=file=>fs.readFileSync(path.join(__dirname,'../src',file),'utf8');
const prefix=src('entry.mjs').split('export default {')[0].replace(/^import .*$/gm,'').replace(/^\/\/ @part (.+\.js)$/gm,(_,f)=>src(f));
const h=(type,props,...children)=>({type,props:props??{},children:children.flat(Infinity)});
const nodes=n=>n?.type?[n,...n.children.flatMap(nodes)]:[];
function mount(lang,overrides={}){
  const writes=[],record=(...args)=>writes.push(args),layout={bodyFont:'keep',codeFont:'keep',lineWidthCh:75,paragraphEm:.75,codeSize:100,ligatures:'on',...overrides.layout};
  const row={id:'personal',name:'İnci',draft:{family:'Current'}};
  const ctx={h,document:{documentElement:{lang,dataset:{shell:'portal'}},createElement:()=>({getContext:()=>({measureText(){return {width:this.font.includes('Fixture Serif')?110:100};}})})},
    naming:null,armed:null,store:{rows:[row],conflicts:[]},hermesBase:null,look:null,current:true,family:'Calm',side:'light',mode:'dark',selected:null,
    seenRetired:new Set(),bank:{},lookDrafts:new Map(),tokensFor:()=>undefined,nativeMode:'dark',appearance:{},cardColors:null,paletteName:'Custom',rememberLook(){},resetPalette:record,pickCustom:()=>record('custom'),openLook:r=>record(r.id),say(){},setEditedMode(){},change:record,
    tab:'Typography',folds:{},fontEdit:null,fontDraft:'',setFontDraft(){},setFontEdit(){},percent:100,line:1.5,changeLayout:record,setEditedScale:record,...overrides,layout};
  const view=vm.runInNewContext([prefix,'{',src('panel/views.js'),src('panel/views-themes.js'),src('panel/views-typography.js'),'const api={ui:nativeControls({h,range,setting,seg,group})};({themes,themeMode,typography});}'].join('\n'),ctx);
  ctx.setFolds=update=>{ctx.folds=update(ctx.folds)};
  const type=()=>nodes(view.typography());
  // V6.12: Code is the tab's one disclosure (details#type-code 'Code'/'Kod', closed by default) inside div.rt-type-code; its rows sit inside it.
  const openCode=()=>{const tree=type(),folds=tree.filter(n=>n.type==='details');A.deepEqual(folds.map(n=>n.props.id),['type-code'],'the Code fold is the only disclosure on the Typography tab');
    const fold=folds[0];A.equal(fold.props.open,ctx.folds[fold.props.key]??false);A.deepEqual(fold.children.find(n=>n.type==='summary').children.filter(c=>typeof c==='string'),[lang==='tr'?'Kod':'Code']);
    A.ok(tree.some(n=>n.props.className==='rt-type-code'&&n.children.includes(fold)));
    A.ok(['rt-font-codeFont','rt-range-Code-size'].every(id=>nodes(fold).some(n=>n.props.id===id)),'code font and size live inside the fold');A.ok(nodes(fold).some(n=>n.props.role==='switch'),'ligatures inside the fold');
    A.equal(tree.filter(n=>n.props.className==='setting rt-size-hint').length,1,'the Hermes default row is always drawn');};
  // The mode control is drawn in the shell's Themes title row; both parts are checked together.
  return {themes:()=>[...nodes(view.themes()),...view.themeMode().flatMap(nodes)],type,openCode,writes};
}
for(const lang of ['en','tr']){
  test(lang+': Original exposes the host mode and reason; palette modes still edit the draft',()=>{
    const native=mount(lang).themes(),group=native.find(n=>n.props.role==='group');
    const visible=native.flatMap(n=>n.children.filter(c=>typeof c==='string'));
    A.deepEqual(visible.filter(c=>/^(appearance|görünüm)/i.test(c)),[lang==='tr'?'Görünüm':'Appearance']);
    A.equal(native.find(n=>n.props.className==='rt-mode-label').props['aria-hidden'],true);
    A.equal(group.props['aria-label'],lang==='tr'?'Görünüm modu':'Appearance mode');
    // V6.11.2: an icon segment (monitor / sun / moon, 14px): each option is named, and tooltipped, by the localized word, and shows no text.
    const names=lang==='tr'?['Sistem','Açık','Koyu']:['System','Light','Dark'];
    A.deepEqual(group.children.map(n=>n.props['aria-label']),names);A.ok(group.children.every(n=>n.children.every(c=>typeof c!=='string')));
    A.deepEqual(group.children.map(n=>n.children[0].type==='svg'&&n.children[0].props.width),[14,14,14]);
    A.ok(group.children.every(n=>n.type==='button'&&n.props.type==='button'&&n.props.className==='rt-mode-option'&&!n.props.disabled));

    A.deepEqual(group.children.map(n=>n.props['aria-disabled']),[true,true,true]);
    A.deepEqual(group.children.map(n=>n.props['aria-pressed']),[false,false,true]);
    A.ok(group.children.every(n=>!n.props.onClick));
    // The reason is a visible note linked to the locked group; its line is kept (empty) when a palette is chosen, so nothing moves.
    const reason=lang==='tr'?'Özgün temanın görünüm modunu Hermes belirler.':'Hermes controls the mode for its original theme.',note=tree=>tree.find(n=>n.props.id==='rt-original-mode');
    A.deepEqual(note(native).children.map(n=>[n.props['aria-hidden']??n.props.className,...n.children]),[[true,lang==='tr'?'Modu Hermes belirler':'Mode set by Hermes'],['rt-sr',reason]]);A.equal(note(native).props.title,reason);A.equal(group.props['aria-describedby'],'rt-original-mode');
    const palette=mount(lang,{current:false,selected:'Calm'}).themes();A.deepEqual(note(palette).children,['']);A.equal(palette.find(n=>n.props.role==='group').props['aria-describedby'],undefined);
    A.equal(native.find(n=>n.props.className==='native-theme').props['aria-pressed'],true);
    const p=mount(lang,{current:false,selected:'Calm',cardColors:{family:'Current'}}),tree=p.themes();
    const tiles=tree.filter(n=>n.props.className?.startsWith('theme rt-tile'));
    // Eight presets after Hermes original (nine main cards); Custom is the first card of My themes.
    A.deepEqual(tiles.map(n=>n.props['aria-label']),['Calm','Beacon','Slate','Velvet','Midnight','Ember','Graphite','Kamikodo',lang==='tr'?'Özel':'Custom','İnci']);
    // The main 3x3 block is Hermes original plus the eight presets, nothing else: Custom and the saved look sit in My themes.
    const block=tree.find(n=>n.props.className==='themes rt-tiles'),inBlock=nodes(block).filter(n=>n.props.className==='native-theme'||n.props.className?.startsWith('theme rt-tile'));
    A.equal(inBlock.length,9);A.equal(inBlock[0].props.className,'native-theme');
    A.deepEqual(nodes(tree.find(n=>n.props.id==='savedList')).filter(n=>n.props.className?.startsWith('theme rt-tile')).map(n=>n.props['aria-label']),[lang==='tr'?'Özel':'Custom','İnci']);
    // Contrast is a retired theme: it shows under the block only while it is the selected theme (the panel then lists it as seen).
    const withContrast=mount(lang,{current:false,selected:'Contrast',seenRetired:new Set(['Contrast'])}).themes(),more=withContrast.find(n=>n.props.className==='themes rt-tiles rt-tiles-more');
    A.deepEqual(nodes(more).filter(n=>n.props.className?.startsWith('theme rt-tile')).map(n=>[n.props['aria-label'],n.props['aria-pressed']]),[['Contrast',true]]);
    A.equal(tree.some(n=>n.props.className==='themes rt-tiles rt-tiles-more'),false);
    A.deepEqual(tiles.filter(n=>n.props['aria-pressed']).map(n=>n.props['aria-label']),['Calm']);
    for(const i of [1,8,9])tiles[i].props.onClick();
    const modes=tree.find(n=>n.props.role==='group');A.ok(modes.children.every(n=>!n.props.disabled&&!n.props['aria-disabled']));modes.children[1].props.onClick();
    A.deepEqual(p.writes,[['Beacon'],['custom'],['personal'],['mode','light']]);
    const personal=mount(lang,{selected:'look:İnci'}).themes();A.equal(personal.find(n=>n.props.className==='native-theme').props['aria-pressed'],false);
  });
  test(lang+': labelled range and numeric inputs preserve units, pixel sizes and scale conversion',()=>{
    const p=mount(lang,{percent:150});p.openCode();const rows=p.type().filter(n=>n.props.className==='range').map(nodes);
    const controls=rows.map(row=>{
      const slider=row.find(n=>n.props.type==='range').props,num=row.find(n=>n.props.type==='number').props;
      A.ok(row.some(n=>n.type==='label'&&n.props.htmlFor===slider.id&&n.children.includes(slider['aria-label'])));
      const unit=row.find(n=>n.props.className==='unit');A.equal(unit.props.id,num['aria-describedby']);A.equal(num.lang,lang);
      for(const k of ['min','max','step'])A.equal(num[k],slider[k]);
      return {slider,num,spec:[num.min,num.max,num.step,...unit.children]};
    });
    A.deepEqual(controls.map(c=>c.spec),[[11.2,24.5,.1,'px'],[1.2,2.2,.05,'×'],[.5,1.5,.05,'em'],[75,125,5,'%']]);
    const {num,slider}=controls[0];
    for(const input of [80,85,90,95,100,105,110,115,120,125,130,135,140,145,150,175]){slider.onChange({target:{value:String(input*14/100)}});A.deepEqual(p.writes.pop(),[input]);}
    for(const [raw,expected] of [[16,16],[30,24.5],[9,11.2],[14.08,14.1],[NaN,21]]){const target={valueAsNumber:raw};num.onBlur({target});A.equal(target.value,expected);A.deepEqual(p.writes.pop(),expected===21?undefined:[+(expected*100/14).toFixed(8)]);}
    const high=mount(lang,{percent:175}),down=high.type().find(n=>n.props.type==='range');down.props.onChange({target:{value:'24.4'}});A.deepEqual(high.writes,[[174.28571429]]);
    A.equal(controls[2].slider['aria-valuetext'],lang==='tr'?'0,75em':'0.75em');controls[2].num.onBlur({target:{valueAsNumber:.831}});A.deepEqual(p.writes,[['paragraphEm',.85]]);
  });
  test(lang+': custom body and code editors, font hints and ligatures retain their distinct targets',()=>{
    const layout={bodyFont:'custom:Fixture Serif',codeFont:'custom:Missing Mono'};
    for(const key of ['bodyFont','codeFont']){
      const empty=mount(lang);empty.openCode();const blank=empty.type().find(n=>n.props.id==='rt-font-'+key);
      A.equal(blank.props.value,'');A.equal(blank.props.placeholder,lang==='tr'?'Seç veya yaz':'Select or type');
      const p=mount(lang,{fontEdit:key,layout});p.openCode();const tree=p.type(),field=tree.find(n=>n.props.id==='rt-font-'+key);
      A.equal(field.props.role,'combobox');const list=tree.find(n=>n.props.id===field.props['aria-controls']);A.equal(list.props.role,'listbox');
      A.equal(field.props.placeholder,blank.props.placeholder);
      const names=list.children.map(n=>n.children[0]);A.deepEqual(names,[lang==='tr'?'Varsayılan':'Default',...(key==='bodyFont'?['Arial','Georgia','Inter','System Serif','System Sans']:['Fira Code','JetBrains Mono','Menlo','Consolas','Monospace'])]);
      const status=tree.find(n=>n.props.id===key+'-none'||(field.props['aria-describedby']&&n.props.id===field.props['aria-describedby']));
      if(key==='bodyFont'){A.equal(field.props['aria-describedby'],undefined);A.equal(status,undefined,'an available font says nothing');}
      else A.deepEqual(status.children,[lang==='tr'?'Yazı tipi bulunamadı · yedek yazı tipi kullanılabilir':'Font not detected · fallback may be used']);
      field.props.onBlur({target:{value:'  Çağrı  Mono  '}});A.deepEqual(p.writes.pop(),[key,'custom:Çağrı Mono']);
      list.children[0].props.onClick();A.deepEqual(p.writes.pop(),[key,'keep']);
      tree.find(n=>n.props.role==='switch').props.onChange({target:{checked:false}});A.deepEqual(p.writes.pop(),['ligatures','off']);
    }
    const legacy=mount(lang,{fontEdit:'bodyFont',layout:{bodyFont:'custom:Arial'}});legacy.type().find(n=>n.props.id==='rt-font-bodyFont').props.onBlur({target:{value:'Arial'}});A.deepEqual(legacy.writes,[]);
  });
}

test('Original card follows Hermes mode and stays independent of the draft; missing host colors hide dots',()=>{
  const original=overrides=>nodes(mount('en',{current:false,selected:'Calm',...overrides}).themes().find(n=>n.props.className==='native-theme'));
  const dots=tree=>tree.filter(n=>n.type==='b').map(n=>n.props.style.background);
  const tree=original({tokensFor:mode=>mode==='dark'?{background:'#111112',foreground:'#EEEEEE',primary:'#6699FF'}:undefined});
  A.equal(tree.find(n=>n.props.className==='swatch').props.style.background,'#111112');
  A.deepEqual(dots(tree),['#EEEEEE','#6699FF','#EEEEEE']);
  A.deepEqual(dots(original({})),[]);
});
test('Card titles and selection marks stay readable on light, dark and mid-tone backgrounds',()=>{
  const contrast=vm.runInNewContext(prefix+'\ncontrast',{});
  for(const background of ['#FFFFFF','#000000','#777777','#888888']){
    const tiles=mount('en',{tokensFor:()=>({background}),appearance:{theme:{colors:{primary:background}}}}).themes();
    const cards=tiles.filter(n=>n.props.className==='swatch');
    for(const {props:{style}} of cards)A.ok(contrast(style.color,style.background)>=4.5,style.background);
    A.ok(contrast(cards[0].props.style['--rt-card-mark'],background)>=3);
  }
});
