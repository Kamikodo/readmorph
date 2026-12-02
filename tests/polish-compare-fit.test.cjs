'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'), path=require('node:path');
const {host,launch,expect}=require('./polish-visual-host.cjs');

function tableState(table){
  return {rows:Array.from(table.rows,row=>Array.from(row.cells,cell=>cell.innerText.trim())),
    width:table.offsetWidth,available:table.parentElement.clientWidth,minWidth:getComputedStyle(table).minWidth};
}

test('Compare fits the complete sample in Saved and Draft without changing the main preview',async()=>{
  const bundle=execFileSync(process.execPath,['scripts/build.mjs','--print-js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  const open=host(bundle),browser=await launch();
  try{for(const scheme of ['light','dark']){
    const {p,close}=await open(browser,{scheme});
    try{
      const button=name=>p.getByRole('button',{name,exact:true});
      await button('Beacon').click();await button(scheme==='dark'?'Dark':'Light').click();
      const main=p.locator('#rt-preview > .rt-chat table'),before=await main.evaluate(tableState);
      assert.deepEqual(before.rows.map(row=>row.length),[4,4,4]);
      assert.deepEqual(before.rows.map(row=>row[3]),['What you keep','Shape of the answer','Main steps']);
      await button('Compare').click();const dialog=p.getByRole('dialog');
      await expect(dialog.getByRole('combobox')).toHaveValue('sample');
      const tables=dialog.locator('.rt-compare-paper table');await expect(tables).toHaveCount(2);
      for(const table of await tables.all()){
        await expect(table).toBeVisible();const state=await table.evaluate(tableState);
        assert.deepEqual(state.rows,before.rows);assert.ok(state.available>0 && state.width<=state.available,`${scheme}: table ${state.width}px, card space ${state.available}px`);
      }
      assert.deepEqual(await main.evaluate(tableState),before);
      console.log(`${scheme}: Saved + Draft fit; last column: ${before.rows.map(row=>row[3]).join(' | ')}; main preview unchanged`);
    }finally{await close()}
  }}finally{await browser.close()}
});
