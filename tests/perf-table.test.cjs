const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../src/addons/table-code.js'), 'utf8');

function fixture(withObserver) {
  let report, area = 559, width = 280, pinned = true;
  const counts = { area: 0, queries: 0, offsets: 0 };
  const wrap = {
    isConnected: true, closest: () => true, style: { getPropertyValue: () => '' },
    get clientWidth() { counts.area++; return area; },
    querySelector(selector) {
      if (selector === ':scope > table') return null;
      assert.match(selector, /:first-child$/);
      counts.queries++;
      return { get offsetWidth() { counts.offsets++; return width; } };
    },
    toggleAttribute(name, force) { assert.equal(name, 'data-rt-pin'); pinned = force; },
  };
  const win = {
    MutationObserver: class { observe() {} },
    ResizeObserver: withObserver && class {
      constructor(cb) { report = () => cb([{ target: wrap }]); }
      observe(target) { assert.equal(target, wrap); }
    },
  };
  let sweep;
  const addon = vm.runInNewContext(source + '\ntabloKod', {
    rtSurface: '[data-chat-surface]', rtEachBlock: (_, __, visit) => visit(wrap),
    rtMeasureTurns: () => ({ measureNow: () => true }),
    rtSweeps: (_, __, run) => { sweep = run; return { all: run }; },
  });
  addon.attach({ body: {}, defaultView: win, addEventListener() {} }, () => ({ wideTables: true }));
  return { counts, report, sweep, pinned: () => pinned, size(a, w) { area = a; width = w; } };
}

test('narrow boxes clear pin without looking up the first cell', () => {
  const f = fixture(true);
  assert.equal(f.counts.area, 0);
  f.report();
  assert.equal(f.pinned(), false);
  for (let i = 0; i < 79; i++) f.sweep();
  assert.deepEqual(f.counts, { area: 80, queries: 0, offsets: 0 });
});

for (const observer of [true, false]) test(`pin boundaries and same-box column changes, observer=${observer}`, () => {
  const f = fixture(observer);
  if (observer) f.report();
  assert.equal(f.pinned(), false);
  f.size(560, 280);
  (f.report || f.sweep)();
  assert.equal(f.pinned(), true);
  f.size(560, 281);
  f.sweep();
  assert.equal(f.pinned(), false);
  assert.equal(f.counts.offsets, 2);
});
