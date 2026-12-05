'use strict';
// register decodes the embedded Fira Code with Uint8Array.fromBase64 and falls back to the per-character copy on engines without it.
// Both paths must hand FontFace the exact bytes of src/fonts/FiraCode-Regular.woff2.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');

test('embedded font decodes to the woff2 file on both paths', () => {
  const js=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:root,encoding:'utf8',maxBuffer:4e6});
  const file=JSON.parse(js.match(/const codeFontFiles = \{"Fira Code":("[^"]+")\}/)[1]);
  const line=js.split('\n').find(l=>l.includes('new FontFace(family,'));
  const expr=line.match(/new FontFace\(family,(.+?)\);document\.fonts\.add/)[1];
  const woff2=fs.readFileSync(path.join(root,'src/fonts/FiraCode-Regular.woff2'));
  const decode=U8=>Function('Uint8Array','atob','file','return '+expr)(U8,atob,file);
  class Old extends Uint8Array {} Object.defineProperty(Old,'fromBase64',{value:undefined});
  A.equal(typeof Uint8Array.fromBase64,'function','this Node should have the native path');
  for(const U8 of [Uint8Array,Old])A.ok(Buffer.from(decode(U8)).equals(woff2));
});
