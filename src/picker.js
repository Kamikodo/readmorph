// Hue survives black, white and grays, where the color alone no longer carries it.
function toHsv(color,keepHue=0){
 const rgb=rgbChannels(color).map(b=>b/255),[r,g,b]=rgb,max=Math.max(...rgb),delta=max-Math.min(...rgb);
 const h=delta?((max===r?(g-b)/delta:max===g?2+(b-r)/delta:4+(r-g)/delta)*60+360)%360:keepHue;
 return {h,s:max?delta/max:0,v:max};
}
function fromHsv({h,s,v}){
 const channel=n=>{const k=(n+h/60)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');};
 return ('#'+[5,3,1].map(channel).join('')).toUpperCase();
}

// Parse at the input boundary. Elsewhere a color is always RGB bytes plus an optional non-FF alpha byte.
function colorText(raw,short=false){
 const text=String(raw??'').trim();if(text.length>96)return null;
 let digits=text.replace(/^#/,'');
 if(short&&/^[\da-f]{3,4}$/i.test(digits))digits=[...digits].map(x=>x+x).join('');
 if(/^(?:[\da-f]{6}|[\da-f]{8})$/i.test(digits))return rgbaHex(digits.match(/../g).map(x=>parseInt(x,16)));
 const m=/^(rgb|hsl)(a?)\(([^()]*)\)$/i.exec(text);if(!m)return null;
 const body=m[3].trim(),comma=body.includes(','),parts=comma?body.split(/\s*,\s*/):body.split(/\s*\/\s*/);
 const channels=comma?parts.slice(0,3):parts[0].split(/\s+/),alpha=comma?parts[3]:parts[1];
 if(channels.length!==3||parts.length>(comma?4:2)||(m[2]&&alpha===undefined))return null;
 const number=(s,unit='')=>{if(unit&&!s.endsWith(unit))return NaN;const n=unit?s.slice(0,-unit.length):s;return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(n)?Number(n):NaN;};
 const percent=s=>number(s,'%')/100,unit=n=>n>=0&&n<=1;
 const a=alpha===undefined?1:alpha.endsWith('%')?percent(alpha):number(alpha);if(!unit(a))return null;
 let rgb;
 if(m[1].toLowerCase()==='rgb'){
   const fractions=channels.map(s=>s.endsWith('%')?percent(s):number(s)/255);if(!fractions.every(unit))return null;
   rgb=fractions.map(n=>Math.round(255*n));
 }else{
   const [h,s,l]=[number(channels[0].replace(/deg$/i,'')),...channels.slice(1).map(percent)];
   if(!Number.isFinite(h)||!unit(s)||!unit(l))return null;
   const v=l+s*Math.min(l,1-l);rgb=rgbChannels(fromHsv({h:(h%360+360)%360,s:v?2*(1-l/v):0,v}));
 }
 return rgbaHex([...rgb,Math.round(a*255)]);
}
// The input and the Save action use the same verdict; closing the editor discards only unfinished input.
function pickerDraftProblem(key,raw,opacity){
  if(!key)return '';
  if(opacity!==null&&!validOpacity(opacity))return 'Enter 0–100%.';
  if(raw===null)return '';
  const value=colorText(raw,true);
  return roleHex(key,value)?'':value?'This role requires an opaque color.':'Enter a valid color.';
}
function formatColor(c,format){
 if(format==='HEX')return c.toUpperCase();
 const rgb=rgbChannels(c),a=alphaByte(c),fmt=n=>Number(n.toFixed(4));
 const name=format.toLowerCase()+(a===255?'':'a');let fields=rgb;
 if(format==='HSL'){
   const {h,s,v}=toHsv(c),l=v*(1-s/2),d=Math.min(l,1-l);
   fields=[fmt(h),fmt((d?(v-l)/d:0)*100)+'%',fmt(l*100)+'%'];
 }
 return name+'('+[...fields,...(a===255?[]:[fmt(a/255)])].join(', ')+')';
}

