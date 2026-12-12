'use strict';
// V6.27 adds one immutable shared block to each registered theme. Pin all
// declarations and host hooks before comparing the rest to earlier baselines.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../src/theme-css.js'),'utf8')
  .split('const portalDensityCSS = `')[1].split('`;')[0];
A.equal(require('node:crypto').createHash('sha256').update(css).digest('hex'),
  '98284da5a152c8af72e56eb4f9f4bd4f2924688d39ddd0ec42054b643a753673');
function withoutDensity(text,kind){
  const block=kind==='bundle'?css:'\n'+css;
  const parts=text.split(block);
  if(kind==='snapshot')A.ok(parts.length>=2,'expected a registered Portal theme');
  else A.equal(parts.length,2,'one shared density block per theme or bundle');
  return parts.join('');
}
module.exports={withoutDensity};

// V6.39 changes just the Portal message toolbar. Check both versions byte
// for byte before comparing the surrounding theme against the V6 baseline.
module.exports.withoutActions=(sheet,base=false)=>{
  const block=sheet.match(/\/\* Redesigned shell: message actions \*\/[\s\S]*?\/\* End of message actions \*\//g);
  A.equal(block?.length,1);
  A.equal(require('node:crypto').createHash('sha256').update(block[0]).digest('hex'),base
    ?'0ce661bda0d694710a5378309656a0ee997a90d2250a3707f10b61ccb116e10d'
    :'e4c197900b045a89562e9e4d51eb78c399f5c2886dc57fc6996deac9d40f7667');
  return sheet.replace(block[0],'');
};
