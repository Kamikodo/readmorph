// Public namespace only; no deep imports. Some older desktops ship only part of the UI kit.
const sdkKit=()=>typeof sdk==='undefined'?{}:sdk;
// The hint moves to the SDK tooltip; without one it stays the browser's title.
const tipProps=tip=>tip&&!sdkKit().Tip?{title:tip}:{};
// rt-tip: Tip passes className to its TooltipContent (SDK prop). The bubble portals out of the panel, so host-panel.css styles it by this plugin-owned class.
const withTip=(tip,el,key)=>tip&&sdkKit().Tip?h(sdkKit().Tip,{key,label:tip,className:'rt-tip'},el):el;
function sdkButton({label,children,tip,variant='ghost',size='sm',key,...props}){
  const kit=sdkKit(),text=tip&&uiText(tip);
  return withTip(text,h(kit.Button||'button',{type:'button',key,...props,...tipProps(text),...(kit.Button?{variant,size}:{})},children??uiText(label)),key);
}
function nativeSwitch(h,{label,checked,onChange,disabled,busy,describedBy}){
  const kit=typeof sdk==='undefined'?{}:sdk;
  const props={'aria-label':uiText(label),'aria-describedby':describedBy,'aria-busy':busy||undefined,checked,disabled:disabled||busy};
  return kit.Switch?h(kit.Switch,{...props,onCheckedChange:onChange}):h('input',{...props,type:'checkbox',role:'switch','aria-checked':checked,onChange:e=>onChange(e.target.checked)});
}
function nativeControls({h,range,setting,seg,group}){
  const kit=typeof sdk==='undefined'?{}:sdk;
  return {
    range:({label,value,min,max,step,unit,onChange,disabled})=>range(label,value,min,max,step,unit,onChange,disabled),
    switch:props=>setting(props.label,nativeSwitch(h,props),props.hint,props.describedBy),
    // reset: an icon-only reset whose label becomes its name and tooltip.
    button:({label,onClick,disabled,pressed,className,variant,reset})=>sdkButton({label,key:label,className,disabled,onClick,'aria-pressed':pressed,variant:pressed?'secondary':variant,
      ...(reset?{size:'icon-xs','aria-label':uiText(label),tip:label,children:icon(16,...lucideRotateCCW)}:{})}),
    group:({id,label,children,open=false,reset})=>group({id,label,reset},open,...(Array.isArray(children)?children:[children])),
    // disabledReason: id of the note that says why the choice is locked.
    segment:({label,value,options,onChange,disabledReason,sizing})=>kit.SegmentedControl?h('div',{role:'group','aria-label':uiText(label),'aria-describedby':disabledReason||undefined},h(kit.SegmentedControl,{className:'rt-sdk-segment',sizing,disabled:!!disabledReason,value:String(value),options:options.map(o=>({id:String(o.value),label:uiText(o.label)})),onChange:id=>onChange(options.find(o=>String(o.value)===id).value)})):seg(label,value,options.map(o=>[o.value,o.label,,o.description]),onChange,disabledReason),
    select:({label,value,options,onChange,disabled,placeholder})=>{
      const choose=id=>{const option=options.find(o=>String(o.value)===id);if(option)onChange(option.value);};
      const plain=h('select',{'aria-label':uiText(label),value,disabled,onChange:e=>choose(e.target.value)},[...(placeholder?[{value:'',label:placeholder}]:[]),...options].map(o=>h('option',{key:o.value,value:o.value},uiText(o.label))));
      const complete=['Select','SelectValue','SelectItem','SelectContent','SelectTrigger'].every(k=>kit[k]);
      return setting(label,complete&&options.every(o=>String(o.value)!=='')?h(NativeSelect,{kit,label,value,options,choose,disabled,plain,placeholder}):plain);
    },
    color:props=>h(NativeColor,{key:props.label,...props,kit})
  };
}
function NativeSelect({kit,label,value,options,choose,disabled,plain,placeholder}){
  const [node,ref]=useState(null);
  // SDK portals know SDK dialogs, not the browser's top layer. Never portal out of a native dialog.
  return h('span',{ref},node&&!node.closest('dialog')?h(kit.Select,{value:String(value),disabled,onValueChange:choose},
    h(kit.SelectTrigger,{'aria-label':uiText(label)},h(kit.SelectValue,{placeholder:placeholder&&uiText(placeholder)})),h(kit.SelectContent,{className:'rt-select-layer'},options.map(o=>h(kit.SelectItem,{key:o.value,value:String(o.value)},uiText(o.label))))):plain);
}
function colorWithAlpha(color,alpha){return rgbaHex([...rgbChannels(color),alpha]);}
// Both color editors: Hermes ghost icon button, field and format list; plain elements on desktops without them.
function colorButton(props,...kids){const kit=typeof sdk==='undefined'?{}:sdk;return h(kit.Button||'button',{type:'button',...props,...(kit.Button?{size:'icon-xs',variant:'ghost'}:{})},...kids);}
function colorField(props){const kit=typeof sdk==='undefined'?{}:sdk;return h(kit.Input||'input',kit.Input?{size:'xs',...props}:props);}
// SDK portals know SDK dialogs, not the browser's top layer: inside a native dialog keep the plain list.
function colorFormatList(value,choose,disabled,portal=true){
  const kit=typeof sdk==='undefined'?{}:sdk,label=uiText('Color format'),formats=['HEX','RGB','HSL'];
  return portal&&['Select','SelectValue','SelectItem','SelectContent','SelectTrigger'].every(k=>kit[k])?h(kit.Select,{value,disabled,onValueChange:choose},
    h(kit.SelectTrigger,{size:'xs','aria-label':label},h(kit.SelectValue)),h(kit.SelectContent,{className:'rt-select-layer'},formats.map(f=>h(kit.SelectItem,{key:f,value:f},f)))):
    h('select',{'aria-label':label,value,disabled,onChange:e=>choose(e.target.value)},formats.map(f=>h('option',{key:f,value:f},f)));
}
// Same HSV pointer capture, two-axis keyboard editing and achromatic hue memory for both editors.
function colorPlane(color,hsv,pick){
  const clamp=n=>Math.max(0,Math.min(1,n));
  const pointer=e=>{const r=e.currentTarget.getBoundingClientRect();pick({h:hsv.h,s:clamp((e.clientX-r.left)/r.width),v:1-clamp((e.clientY-r.top)/r.height)});};
  const key=e=>{const step=e.shiftKey?.05:.01,d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,step],ArrowDown:[0,-step]}[e.key];if(!d)return;e.preventDefault();pick({h:hsv.h,s:clamp(hsv.s+d[0]),v:clamp(hsv.v+d[1])});};
  const sat=Math.round(hsv.s*100),brightness=Math.round(hsv.v*100);
  return h('div',{className:'spectrum',tabIndex:0,role:'slider','aria-label':uiText('Saturation and brightness'),'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':sat,'aria-valuetext':uiText('{0}% saturation, {1}% brightness',sat,brightness),'aria-description':uiText('Left and right adjust saturation; up and down adjust brightness. Alternatively enter a HEX color.'),style:{background:`linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${hsv.h} 100% 50%))`},onKeyDown:key,onPointerDown:e=>{if(e.button!==0)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);pointer(e);},onPointerMove:e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))pointer(e);}},h('span',{className:'point',style:{left:hsv.s*100+'%',top:(1-hsv.v)*100+'%',background:color}}));
}
// --hue fills the handle with the chosen hue (CO-08).
function colorHue(hsv,pick){return h('div',{className:'hue rt-hue-strip',style:{'--hue':`hsl(${Math.round(hsv.h)%360} 100% 50%)`}},h('input',{type:'range','aria-label':uiText('Hue'),min:0,max:359,value:Math.round(hsv.h)%360,onChange:e=>pick({...hsv,h:+e.target.value})}));}
function colorDrop(alpha,update,say,disabled){
  const available=typeof globalThis.EyeDropper==='function';
  // iconButton's box and look; the tooltip says when this desktop has no EyeDropper.
  return sdkButton({className:'rt-icon-button',size:'icon-xs','aria-label':uiText('Eyedropper'),tip:available?'Eyedropper':'Eyedropper unavailable',disabled:disabled||!available,onClick:async e=>{const trigger=e.currentTarget;try{const {sRGBHex}=await new EyeDropper().open();if(trigger.isConnected&&hex(sRGBHex))update(colorWithAlpha(sRGBHex,alpha));}catch(error){if(error?.name!=='AbortError')say('Eyedropper unavailable');}},children:icon('pipette',{size:16})});
}
function NativeColor({label,value,onChange,disabled,kit}){
  const [node,ref]=useState(null),[open,setOpen]=useState(false);
  const popup=kit.Popover&&kit.PopoverContent&&kit.PopoverTrigger&&node&&!node.closest('dialog');
  const trigger=h('button',{type:'button',className:'rt-color-trigger','aria-label':uiText(label),disabled,'aria-expanded':!disabled&&open,...(!popup?{onClick:()=>setOpen(!open)}:{})},h('i',{className:'rt-checker','aria-hidden':true,style:{'--overlay':value}}),value);
  const editor=open&&!disabled&&h(NativeColorFields,{value,onChange,portal:!node?.closest('dialog')});
  // An open format list closes itself first and marks the key handled.
  const inlineEscape=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.stopPropagation();setOpen(false);node.querySelector('button').focus();}};
  return h('div',{className:'rt-color-row',ref},h('span',{},uiText(label)),
    popup?h(kit.Popover,{open:!!editor,modal:false,onOpenChange:setOpen},h(kit.PopoverTrigger,{asChild:true},trigger),
      editor&&h(kit.PopoverContent,{className:'rt-color-layer','aria-label':uiText(label)},editor)):trigger,
    !popup&&editor&&h('div',{className:'rt-color-layer',role:'region','aria-label':uiText(label),onKeyDown:inlineEscape},editor));
}
function NativeColorFields({value,onChange,portal}){
  const [format,setFormat]=useState('HEX'),[text,setText]=useState(null),[last,setLast]=useState(null),[notice,say]=useState('');
  const hsv=last?.color===value?last:toHsv(value,last?.h),alpha=alphaByte(value);
  const update=v=>{setText(null);say('');if(v.toUpperCase()!==value.toUpperCase())onChange(v);};
  const pick=next=>{const color=colorWithAlpha(fromHsv(next),alpha);setLast({...next,color});update(color);};
  // Geometry colors are opaque; opacity already has a separate setting. An RGBA input retains its alpha.
  const parsed=colorText(text,true),invalid=text!==null&&(!parsed||(value.length!==9&&!hex(parsed)));
  const commit=()=>{if(text!==null&&!invalid)update(parsed);};
  return h('div',{className:'rt-color-fields'},colorPlane(value,hsv,pick),colorHue(hsv,pick),h('div',{className:'hexrow'},
    colorFormatList(format,f=>{setFormat(f);setText(null);},false,portal),
    h('span',{className:'rt-code'},colorField({'aria-label':uiText(format+' color'),value:text??formatColor(value,format),spellCheck:false,maxLength:96,'aria-invalid':invalid,onChange:e=>setText(e.target.value),onBlur:commit,onKeyDown:e=>{if(e.key==='Enter')commit();}}),colorDrop(alpha,update,say))),
    (invalid||notice)&&h('p',{role:'alert'},uiText(invalid?'Enter a valid color.':notice)));
}
