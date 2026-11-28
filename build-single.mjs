// Butun loyihani BITTA HTML faylga yig'adi: kod + Three.js + uslub + rasmlar. Hech narsa yuklab olinmaydi.
// Ishga tushirish:  node build-single.mjs      Natija: qadimiy-obidalar.html
//
// Usul: har bir JS modul data-URL ga aylantiriladi va <script type="importmap"> orqali bir-biriga ulanadi
// (modullardagi './x.js' import yo'llari importmap kalitlariga almashtiriladi). Rasmlar ham data-URL.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'qadimiy-obidalar.html');
const b64 = (buf) => Buffer.from(buf).toString('base64');
const posix = (p) => p.split(path.sep).join('/');

// 1) barcha JS modullar
const jsFiles = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) { if (name !== 'photos') walk(p); }
    else if (name.endsWith('.js')) jsFiles.push(p);
  }
})(PUB);

const keyOf = (abs) => 'obida/' + posix(path.relative(PUB, abs));

// nisbiy import yo'llarini importmap kalitlariga almashtiradi
function rewrite(src, file) {
  return src.replace(/\b(from|import)(\s*)(['"])(\.{1,2}\/[^'"]+)\3/g, (m, kw, sp, q, spec) => {
    const target = path.resolve(path.dirname(file), spec);
    if (!fs.existsSync(target)) throw new Error(`${posix(path.relative(ROOT, file))}: import topilmadi: ${spec}`);
    return `${kw}${sp}${q}${keyOf(target)}${q}`;
  });
}

const imports = {};
for (const f of jsFiles) {
  const code = rewrite(fs.readFileSync(f, 'utf8'), f);
  imports[keyOf(f)] = 'data:text/javascript;base64,' + b64(code);
}
// 'three' va 'three/addons/...' bare nomlari (asl index.html dagi importmap bilan bir xil)
imports['three'] = imports['obida/vendor/three.module.js'];
imports['three/addons/controls/OrbitControls.js'] = imports['obida/vendor/addons/controls/OrbitControls.js'];

// 2) rasmlar -> data-URL
const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };
const assets = {};
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (mime[path.extname(name).toLowerCase()]) {
      assets[posix(path.relative(PUB, p))] = `data:${mime[path.extname(name).toLowerCase()]};base64,${b64(fs.readFileSync(p))}`;
    }
  }
})(path.join(PUB, 'photos'));

// 3) HTML yig'ish
let html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(PUB, 'style.css'), 'utf8');
for (const [re, what] of [
  [/<script type="importmap">[\s\S]*?<\/script>/, 'importmap'],
  [/<link rel="stylesheet" href="style.css">/, 'style.css havolasi'],
  [/<script type="module" src="main.js"><\/script>/, 'main.js skripti'],
]) if (!re.test(html)) throw new Error(`index.html da topilmadi: ${what}`);

html = html
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, () => `<script type="importmap">\n${JSON.stringify({ imports })}\n</script>`)
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`)
  .replace(
    '<script type="module" src="main.js"></script>',
    () => `<script>window.__ASSETS=${JSON.stringify(assets)};</script>\n<script type="module">import 'obida/main.js';</script>`,
  );

fs.writeFileSync(OUT, html);
console.log(`Tayyor: ${OUT}`);
console.log(`Hajmi: ${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB (JS modullar: ${jsFiles.length}, rasmlar: ${Object.keys(assets).length})`);
