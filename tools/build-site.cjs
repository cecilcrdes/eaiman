// Monta a pasta _site/ só com o que o jogo usa, para publicar no GitHub Pages.
// Fica de fora: PSDs, PDFs, folhas de referência não usadas, tmp/, output/, docs/ etc.
//
// Uso: node tools/build-site.cjs [pasta-de-saída]   (padrão: _site)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || '_site');
const files = new Set(['index.html', 'styles.css']);
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const add = rel => {
  const clean = path.posix.normalize(decodeURI(rel).replace(/^\.\//, ''));
  if (clean.startsWith('..')) throw new Error('Caminho fora do projeto: ' + rel);
  files.add(clean);
};

// 1) Código do jogo.
for (const name of fs.readdirSync(path.join(ROOT, 'src'))) if (name.endsWith('.js')) add('src/' + name);

// 2) Tudo que index.html e styles.css carregam (src/href e url(...)).
const html = read('index.html');
for (const [, ref] of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) if (!/^https?:|^data:/.test(ref)) add(ref);
for (const [, ref] of read('styles.css').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) if (!/^https?:|^data:/.test(ref)) add(ref);

// 3) Imagens e músicas listadas em assets/jogo/config.js (caminhos relativos a assets/jogo/).
const sandbox = { window: {} };
vm.runInNewContext(read('assets/jogo/config.js'), sandbox);
(function walk(value) {
  if (typeof value === 'string') { if (/\.(png|jpe?g|webp|gif|svg|mp3|ogg)$/i.test(value)) add(path.posix.join('assets/jogo', value)); }
  else if (value && typeof value === 'object') Object.values(value).forEach(walk);
})(sandbox.window.EaiAssetConfig);

// 4) Caminhos escritos direto no código: literais e modelos com ${...} (viram curinga).
for (const name of fs.readdirSync(path.join(ROOT, 'src'))) {
  if (!name.endsWith('.js')) continue;
  for (const [, ref] of read('src/' + name).matchAll(/['"`](assets\/[^'"`]+?\.(?:png|jpe?g|webp|gif|svg|js))['"`]/g)) {
    if (!ref.includes('${')) { add(ref); continue; }
    if (/^assets\/jogo\/\$\{/.test(ref)) continue; // já coberto pelo config.js
    const dir = path.posix.dirname(ref);
    const pattern = new RegExp('^' + path.posix.basename(ref).split(/\$\{[^}]*\}/).map(s => s.replace(/[.*+?^()|[\]\\]/g, '\\$&')).join('.*') + '$');
    for (const f of fs.readdirSync(path.join(ROOT, dir))) if (pattern.test(f)) add(dir + '/' + f);
  }
}

// Copia e confere que nada está faltando.
fs.rmSync(OUT, { recursive: true, force: true });
let bytes = 0;
const missing = [];
for (const rel of [...files].sort()) {
  const from = path.join(ROOT, rel);
  if (!fs.existsSync(from)) { missing.push(rel); continue; }
  const to = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  bytes += fs.statSync(from).size;
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`_site: ${files.size - missing.length} arquivos, ${(bytes / 1048576).toFixed(1)} MB`);
if (missing.length) { console.error('Arquivos referenciados que não existem:\n  ' + missing.join('\n  ')); process.exit(1); }
