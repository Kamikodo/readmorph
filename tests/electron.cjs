'use strict';
// Real Desktop chat and settings. Only the model endpoint is a loopback fixture.
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), A=require('node:assert/strict');
const {fixture,listen,dir}=require('./electron-host.cjs');
process.umask(0o077);
const question='Readmorph QA note?', first='Synthetic reading sample.', model='qa-local-chat';
const turns=[], rule=fs.readFileSync(path.join(__dirname,'../sabit-kural.txt'),'utf8');
const server=http.createServer(async(req,res)=>{
  try {
    if(req.socket.remoteAddress!=='127.0.0.1')return res.writeHead(403).end();
    const json=data=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
    if(req.url==='/v1/models')return json({object:'list',data:[{id:model,object:'model',owned_by:'qa',context_length:256000}]});
    if(req.url!=='/v1/chat/completions'||req.method!=='POST')return res.writeHead(404).end();
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const body=JSON.parse(Buffer.concat(chunks)), text=m=>typeof m.content==='string'?m.content:m.content.map(x=>x.text).join('');
    A.equal(body.model,model);
    const title=text(body.messages[0]).includes('You name chat sessions');
    if(!title){A(text(body.messages.at(-1)).includes(question));turns.push(body.messages.some(m=>['system','developer'].includes(m.role)&&text(m).includes(rule.trim())));}
    const content=title?'{"title":"QA"}':first+' '+('Reading width sample. '.repeat(24))+'\n\nSecond paragraph.\n\n| Label | Value |\n| --- | --- |\n| First | One |\n| Second | Two |\n\n```js\nconst example = '+JSON.stringify('long code '.repeat(24))+';\n```';
    const base={id:'qa-note',model,created:Math.floor(Date.now()/1000)};
    if(!body.stream)return json({...base,object:'chat.completion',choices:[{index:0,message:{role:'assistant',content},finish_reason:'stop'}]});
    res.writeHead(200,{'Content-Type':'text/event-stream'});
    for(const [delta,finish_reason] of [[{role:'assistant',content},null],[{},'stop']])res.write('data: '+JSON.stringify({...base,object:'chat.completion.chunk',choices:[{index:0,delta,finish_reason}]})+'\n\n');
    res.end('data: [DONE]\n\n');
  } catch {res.writeHead(422).end();}
});
server.on('connect',(_,socket)=>socket.destroy());
const metrics=e=>{const s=getComputedStyle(e),px=parseFloat(s.fontSize),em=v=>+((parseFloat(v)||0)/px).toFixed(3);
  return {color:s.color,fill:s.webkitTextFillColor,font:s.fontFamily,px,letter:em(s.letterSpacing),word:em(s.wordSpacing),gap:em(s.marginBlockEnd)};};
// Chromium serializes equivalent colors in different color spaces. Compare actual RGBA bytes.
const rgba=c=>{const ctx=document.createElement('canvas').getContext('2d');ctx.fillStyle=c;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
async function run(){let c;try{
  c=fixture(await listen(server));
  fs.copyFileSync(path.join(__dirname,'../desktop/plugin.js'),dir(c.h+'/desktop-plugins/okuma-temasi')+'/plugin.js',fs.constants.COPYFILE_EXCL);
  A.deepEqual(fs.readdirSync(c.h+'/desktop-plugins'),['okuma-temasi']);
  const p=await c.open(), ex=c.pw.expect, win=await c.app.browserWindow(p);
  const width=async n=>{await win.evaluate((w,n)=>{w.setMinimumSize(1,1);w.setContentSize(n,1000)},n);await ex.poll(()=>p.evaluate(()=>innerWidth)).toBe(n);};
  await width(1400);
  const panel=p.locator('.rt-panel'),preview=panel.locator('.rt-chat p').first(),btn=name=>panel.getByRole('button',{name,exact:true}),host=name=>p.getByRole('button',{name,exact:true}).first(),tab=name=>panel.getByRole('tab',{name,exact:true}).click();
  const chat=p.locator('[data-slot="aui_assistant-message-content"] p').filter({hasText:first}),edit=p.locator('[data-slot="composer-rich-input"]:visible');
  await edit.fill(question);await edit.press('Enter');await chat.waitFor({timeout:30000});
  async function open(){await host('Open settings').click();const overlay=p.locator('[data-overlay-surface]').filter({has:host('Close settings')});await overlay.getByRole('button',{name:'Plugins',exact:true}).click();if(!await panel.isVisible())await overlay.getByRole('button',{name:/^Readmorph(?:$|\s)/}).first().click();await tab('Themes');}
  const close=()=>host('Close settings').click(),theme=()=>p.locator('html').getAttribute('data-hermes-theme');
  await open();await btn('Restore defaults').click();await ex.poll(theme).not.toMatch(/^okuma-temasi-/);const native=await theme();A(native);
  const mode=async side=>{await c.app.evaluate(({nativeTheme},s)=>nativeTheme.themeSource=s,side);await p.emulateMedia({colorScheme:side});await ex.poll(()=>p.locator('html').evaluate(e=>e.classList.contains('dark'))).toBe(side==='dark');};
  const expectedNative={};
  for(const side of ['light','dark']){await mode(side);await close();A.equal(await theme(),native);const m=await chat.evaluate(metrics);expectedNative[side]={seed:await p.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--theme-foreground').trim()),ink:await p.evaluate(rgba,m.fill)};await open();}
  A.notDeepEqual(expectedNative.light,expectedNative.dark);
  for(const n of [700,1400]){await width(n);await btn('Hermes original').click();for(const side of ['light','dark']){await mode(side);const {seed,ink}=expectedNative[side];await ex.poll(()=>preview.evaluate(e=>getComputedStyle(e.closest('#rt-preview')).getPropertyValue('--text').trim().toLowerCase())).toBe(seed.toLowerCase());await ex.poll(async()=>p.evaluate(rgba,(await preview.evaluate(metrics)).fill)).toEqual(ink);}console.log(`PASS ${n}px ${native} light/dark: ${expectedNative.light.seed} / ${expectedNative.dark.seed}, chat and preview RGBA`);}
  // Original is a draft: when Beacon is applied, its live foreground is NOT the native oracle.
  await btn('Beacon').click();await btn('Save').click();await ex.poll(theme).toMatch(/^okuma-temasi-/);await btn('Hermes original').click();
  for(const side of ['light','dark']){await mode(side);await ex.poll(async()=>p.evaluate(rgba,(await preview.evaluate(metrics)).fill)).toEqual(expectedNative[side].ink);}
  await btn('Restore defaults').click();await ex.poll(theme).toBe(native);
  await close();const before=await chat.evaluate(metrics);await open();await tab('Typography');const basePx=Number(await panel.getByRole('spinbutton',{name:'Text size value'}).inputValue());await tab('Themes');
  const color=async hex=>{await tab('Colors');await panel.locator('[data-role="text"]').click();const field=panel.locator('.hexrow input');await field.fill(hex);await field.press('Tab');await btn('Back to colors').click();};
  const number=async(name,value)=>{const f=panel.getByRole('spinbutton',{name:name+' value'});await f.fill(value);await f.press('Enter');};
  async function draft(){await btn('Beacon').click();await color('#E5C9AB');await tab('Typography');await panel.getByRole('combobox',{name:'Body font'}).click();await panel.getByRole('option',{name:'Arial',exact:true}).click();await number('Text size',String(+(basePx*1.2).toFixed(2)));await number('Paragraph gap','1.25');await tab('Layout');await btn('Wide').click();}
  await draft();const expected=await preview.evaluate(metrics);A.equal(expected.color,'rgb(229, 201, 171)');A.equal(expected.font,'Arial');A.equal(expected.px,+(before.px*1.2).toFixed(3));A.deepEqual([expected.letter,expected.word,expected.gap],[.12,.16,1.25]);
  await panel.locator('#compare').click();A.notDeepEqual(await preview.evaluate(metrics),expected);await panel.locator('#compare').click();A.deepEqual(await preview.evaluate(metrics),expected);
  await close();for(const n of [700,1400]){await width(n);A.deepEqual(await chat.evaluate(metrics),before);}console.log('PASS draft + compare: live chat unchanged before Save');
  await open();await draft();await color('#0D1117');await btn('Save').click();await ex(panel.locator('.rt-foot [aria-live]')).toContainText('Not applied');await close();A.deepEqual(await chat.evaluate(metrics),before);console.log('PASS contrast refusal: no applied change');
  await open();await draft();
  const records=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('hermes.plugin.okuma-temasi.')).map(k=>[k,localStorage.getItem(k)])));
  const prior=await records();await p.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='hermes.plugin.okuma-temasi.chat-scale'){Storage.prototype.setItem=set;return;}return set.call(this,k,v);};});
  await btn('Save').click();await ex(panel.locator('.rt-foot [aria-live]')).toHaveText('Not saved');A.deepEqual(await records(),prior);A.equal(await theme(),native);await ex(btn('Save')).toBeEnabled();console.log('PASS dropped scale write: Not saved, previous theme and records restored');
  await btn('Save').click();await ex(panel.locator('.rt-foot [aria-live]')).toHaveText('Saved');await ex(btn('Save')).toBeDisabled();await close();
  async function live(){const m=await chat.evaluate(metrics);A.match(m.font,/^Arial\b/);A.deepEqual({...m,font:'Arial'},expected);}
  for(const n of [700,1400]){await width(n);await live();}
  await p.reload();await chat.waitFor({timeout:30000});await live();console.log(`PASS Save + reload: ${expected.color}, Arial ${expected.px}px (120%), letter/word/gap ${expected.letter}/${expected.word}/${expected.gap}em`);
  await open();await btn('New theme').click();const name=panel.locator('.look-name input');await name.fill('QA Amber');await name.press('Enter');await btn('QA Amber').waitFor();await close();await p.reload();await open();await btn('Velvet').click();A.notEqual((await preview.evaluate(metrics)).color,expected.color);await btn('QA Amber').click();A.deepEqual(await preview.evaluate(metrics),expected);console.log('PASS named look after reload: exact edited draft');
}finally{try{if(c?.app)await c.close();}finally{server.closeAllConnections();server.close();}}}
module.exports={server,question,first,turns};
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1});
