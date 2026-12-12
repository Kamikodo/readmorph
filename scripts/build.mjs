import {lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve, sep} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
function read(base, name) {
  const path = join(base, name);
  if (!path.startsWith(base + sep) || realpathSync(path) !== path || !lstatSync(path).isFile()) {
    throw Error('Normal dosya bekleniyor: ' + name);
  }
  return readFileSync(path);
}
const source = name => read(join(root, 'src'), name);
const bundled = source('entry.mjs').toString().replace(/^\/\/ @part ([\w./-]+)\n|\/\* @(base64|json-css|template-css) ([\w./-]+) \*\/ null/gm,
  (_, part, format, asset) => {
    if (part) return source(part).toString();
    if (format === 'base64') return JSON.stringify(source(asset).toString('base64'));
    const css = source(asset).toString().replaceAll('}\n  ', '}');
    return format === 'json-css' ? JSON.stringify(css) : '`' + css.replace(/[\\`]|\$\{/g, s => '\\' + s) + '`';
  });
// Build id, to tell two builds of one version apart: the first 12 hex digits of the SHA-256 of everything below the header.
const version = /^\/\/ Version: .+\n/m.exec(bundled);
if (!version) throw Error('Başlıkta Version satırı yok');
const cut = version.index + version[0].length, body = bundled.slice(cut);
const entry = bundled.slice(0, cut) + '// Build: ' + createHash('sha256').update(body).digest('hex').slice(0, 12) + '\n' + body;

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--print-js') {
  process.stdout.write(entry);
  process.exitCode = 0;
} else {
  const check = args[0] === '--check';
  if (check) args.shift();
  if (args.length > 1 || (!args.length && !check) || args[0]?.startsWith('-')) {
    throw Error('Kullanım: node scripts/build.mjs --print-js | --check [geçici-paket-kökü] | yeni-paket-kökü');
  }
  const js = 'desktop/plugin.js';
  if (!read(root, js).equals(Buffer.from(entry))) throw Error('Sapma: ' + js);
  if (!args.length) {
    console.log('Güncel: ' + js);
  } else {
    const requested = resolve(args[0]);
    const out = join(realpathSync(dirname(requested)), basename(requested));
    if (out === root || out.startsWith(root + sep)) throw Error('Paket kökü kaynak dışında olmalı.');
    const paths = ['plugin.yaml','VERSION','__init__.py','sabit-kural.txt','dashboard/api.py',
      'dashboard/manifest.json',js,'README.md','CHANGELOG.md','CONTRIBUTING.md','SECURITY.md','LICENSE','LICENSE-Reading-Theme-MIT','THIRD_PARTY_NOTICES'];
    for (const name of ['Catppuccin-MIT','Dracula-MIT','Everforest-MIT','Fira-Code-OFL-1.1',
      'Gruvbox-license-excerpt','Gruvbox-MIT','Hermes-MIT','Lucide-ISC-Feather-MIT','One-Dark-MIT','Primer-MIT',
      'Tabler-Icons-MIT','Tokyo-Night-MIT','TokyoNight-nvim-Apache-2.0']) paths.push('licenses/' + name + '.txt');
    paths.push('assets/open-morph.png');
    for (const name of ['before','after','themes','typography','colors','layout','sidebar'])
      paths.push(`assets/screenshots/1.4-${name}.png`);
    // Only named public guides may join the runtime, never a whole documentation tree.
    for (const name of ['docs/INSTALL.md','docs/README.md','docs/SECURITY.md','docs/LICENSE','docs/THIRD_PARTY_NOTICES']) {
      if (lstatSync(join(root, name), {throwIfNoEntry:false})) paths.push(name);
    }
    const files = new Map(paths.sort().map(name => [name, read(root, name)]));
    if (check) {
      function visit(dir) {
        if (!lstatSync(join(out, dir)).isDirectory()) throw Error('Dizin bekleniyor: ' + dir);
        for (const name of readdirSync(join(out, dir))) {
          const rel = dir ? dir + '/' + name : name;
          if (lstatSync(join(out, rel)).isDirectory()) visit(rel);
          else if (!files.has(rel) || !read(out, rel).equals(files.get(rel))) throw Error('Sapma: ' + rel);
          else files.delete(rel);
        }
      }
      visit('');
      if (files.size) throw Error('Eksik: ' + [...files.keys()].join(', '));
      console.log('Güncel: ' + paths.length + ' dosya');
    } else {
      mkdirSync(out); // Önceden var olan kuruluma, dizine veya bağa yazma.
      for (const [name, data] of files) {
        mkdirSync(dirname(join(out, name)), {recursive:true});
        writeFileSync(join(out, name), data, {flag:'wx'});
      }
      console.log('Üretildi: ' + files.size + ' dosya');
    }
  }
}
