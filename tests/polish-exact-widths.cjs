'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { launch, host, sha } = require('./polish-visual-host.cjs');
const { matrix, names } = require('./polish-visual-cases.cjs');
const finalDir = process.env.READMORPH_FINAL_DIR;
const out = finalDir ? path.resolve(finalDir, 'ara-genislik') : path.resolve(__dirname, '../../Final-Visual-EKT0vX/ara-genislik');
const bundle = fs.readFileSync(path.resolve(__dirname, '../desktop/plugin.js'), 'utf8');
const report = { bundleSHA256: sha(bundle), rows: [], extra: {}, findings: [], errors: [], screenshots: {} };
function inspect(key, phase, m) {
  const issues = { clip: m.clip, overlap: m.overlap, horizontal: m.horizontal, unnamedAX: m.ax.filter(x => !x[1].trim()) };
  if (!m.counts.active || !m.ax.length || !m.selected) issues.missing = ['active controls, AX roles or selected tab'];
  if (Object.values(issues).some(list => list.length)) report.findings.push({key, phase, issues});
}
async function main() {
  fs.mkdirSync(out, {recursive:!finalDir});
  const open = host(bundle), browser = await launch(); report.chrome = browser.version();
  try {
    for (const width of [1024, 768]) for (const lang of ['en','tr']) for (const scheme of ['light','dark']) {
      const key = `${width}-${lang}-${scheme}`; let session;
      try {
        session = await open(browser, {width, lang, scheme});
        const rows = [], extra = {};
        try { await matrix({p:session.p, width, lang, scheme, rows, extra}); }
        finally {
          report.rows.push(...rows); Object.assign(report.extra, extra);
          for (const r of rows) for (const phase of ['initial','active','expanded']) if (r[phase]) inspect(r.key, phase, r[phase]);
          for (const [id,m] of Object.entries(extra)) inspect(key+'-Colors', id, m);
          const file = key+'-last-state.png';
          report.screenshots[file] = sha(await session.p.screenshot({path:path.join(out,file),animations:'disabled'}));
        }
        assert.deepEqual(rows.map(r=>r.category), names);
      } catch(e) { report.errors.push({key,error:e.message}); }
      finally { if(session) try { await session.close(); } catch(e) { report.errors.push({key,error:e.message}); } }
    }
  } finally { await browser.close(); }
  const json = JSON.stringify(report, null, 2)+'\n'; fs.writeFileSync(path.join(out,'matrix.json'),json);
  const flagged = new Set(report.findings.map(f=>f.key));
  console.log(`MATRIX ${report.rows.length}/48 cells; flagged=${flagged.size}; errors=${report.errors.length}; PNG=${Object.keys(report.screenshots).length}`);
  console.log('BUNDLE SHA256 '+report.bundleSHA256); console.log('JSON SHA256 '+sha(json));
  for (const e of report.errors) console.error(e.key, e.error);
  if (flagged.size || report.errors.length || new Set(report.rows.map(r=>r.key)).size!==48) process.exitCode=1;
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
