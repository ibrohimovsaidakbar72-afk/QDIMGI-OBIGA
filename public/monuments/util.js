// Umumiy yordamchi funksiyalar: material, geometriya, teksturalar
import * as THREE from 'three';
import { asset } from '../assets.js';

export const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...opts });

// Haqiqiy fototekstura (Poly Haven, CC0): rang + normal + g'adir-budurlik xaritalari
const texLoader = new THREE.TextureLoader();
export function photoMat(dir, { repeat = [1, 1], color = 0xffffff, normalScale = 1, flat = false, roughness = 1, antiTile = false, highPass = false, sat = 1, bright = 1 } = {}) {
  const load = (name, srgb) => {
    const t = texLoader.load(asset(`photos/tex/${dir}/${name}.jpg`));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const m = new THREE.MeshStandardMaterial({
    color,
    map: load('diff', true),
    normalMap: load('nor', false),
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: load('rough', false),
    roughness,
    metalness: 0,
    flatShading: flat,
  });
  if (antiTile || highPass || sat !== 1 || bright !== 1) {
    m.onBeforeCompile = (sh) => {
      // eslatma: bu yerda #include lar hali ochilmagan, shuning uchun butun map_fragment bo'lagi almashtiriladi
      // antiTile: katta yuzalarda takrorlanish bilinmasin — ikkinchi, kattaroq masshtabdagi nusxa bilan aralashtiriladi
      // highPass: faqat mayda donalar qoladi (plitka chegaralaridagi yorqinlik farqi yo'qoladi) — qum/o't uchun
      const base = highPass
        ? 'vec4( textureLod( map, vec2( 0.5 ), 11.0 ).rgb + ( texture2D( map, vMapUv ).rgb - textureLod( map, vMapUv, 5.0 ).rgb ) * 1.4, 1.0 )'
        : 'texture2D( map, vMapUv )';
      const sample = antiTile
        ? `${base} * ( 0.75 + 0.5 * texture2D( map, vMapUv * 0.0713 + vec2( 0.37, 0.61 ) ) )`
        : base;
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = ${sample};
          float lum = dot( sampledDiffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
          sampledDiffuseColor.rgb = mix( vec3( lum ), sampledDiffuseColor.rgb, ${sat.toFixed(3)} ) * ${bright.toFixed(3)};
          diffuseColor *= sampledDiffuseColor;
        #endif`,
      );
    };
    m.customProgramCacheKey = () => `pm-${antiTile}-${highPass}-${sat}-${bright}`;
  }
  return m;
}

export function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
}
export const box = (w, h, d, m, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);

// qayta-qayta bir xil natija beradigan tasodifiy son generatori
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// tekis yer (disk)
export function disc(radius, color, y = 0, opts = {}) {
  const g = new THREE.CircleGeometry(radius, 64);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat(color, opts));
  m.position.y = y;
  return m;
}

// arka shakli (pastki qismi to'g'ri, tepasi yarim doira); y0 dan boshlanadi
export function archPath(w, h, y0 = 0, path = new THREE.Shape()) {
  const r = w / 2;
  path.moveTo(-r, y0);
  path.lineTo(r, y0);
  path.lineTo(r, y0 + h - r);
  path.absarc(0, y0 + h - r, r, 0, Math.PI, false);
  path.lineTo(-r, y0);
  return path;
}
export const archShape = (w, h) => archPath(w, h, 0, new THREE.Shape());

export function extrudeMesh(shape, depth, m, opts = {}) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16, ...opts });
  return new THREE.Mesh(g, m);
}

// guruhdagi barcha mesh'larga soya tushirish/qabul qilishni yoqadi
export function finish(group) {
  group.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  return group;
}

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

function toTexture(canvas, rep) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// g'isht / tosh teksturasi
export function stoneTexture({ base = '#c8b48a', vary = 18, rows = 8, cols = 6, rep = [1, 1], mortar = 'rgba(0,0,0,.22)', seed = 1 } = {}) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(seed);
  const n = parseInt(base.slice(1), 16);
  const [R, G, B] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const rh = S / rows, cw = S / cols;
  for (let j = 0; j < rows; j++) {
    const off = (j % 2) * (cw / 2);
    for (let i = -1; i <= cols; i++) {
      const k = (r() - 0.5) * vary * 2;
      g.fillStyle = `rgb(${clamp(R + k)},${clamp(G + k)},${clamp(B + k)})`;
      g.fillRect(i * cw + off, j * rh, cw, rh);
    }
  }
  g.strokeStyle = mortar;
  g.lineWidth = 2;
  for (let j = 0; j <= rows; j++) {
    g.beginPath(); g.moveTo(0, j * rh); g.lineTo(S, j * rh); g.stroke();
  }
  for (let j = 0; j < rows; j++) {
    const off = (j % 2) * (cw / 2);
    for (let i = -1; i <= cols; i++) {
      g.beginPath(); g.moveTo(i * cw + off, j * rh); g.lineTo(i * cw + off, (j + 1) * rh); g.stroke();
    }
  }
  return toTexture(c, rep);
}

// Sharq koshinlari (Registon uchun): 8 qirrali yulduz va oltin chiziqlar
export function tileTexture(rep = [1, 1]) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#17358a';
  g.fillRect(0, 0, S, S);
  const sq = (cx, cy, r, rot, col) => {
    g.save(); g.translate(cx, cy); g.rotate(rot); g.fillStyle = col; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  };
  const star = (r, col) => { sq(128, 128, r, 0, col); sq(128, 128, r, Math.PI / 4, col); };
  star(84, '#1fa3b5');
  star(58, '#f4efe0');
  star(36, '#17358a');
  g.fillStyle = '#d4a72c';
  g.beginPath(); g.arc(128, 128, 15, 0, Math.PI * 2); g.fill();
  for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) {
    for (const [r, col] of [[48, '#1fa3b5'], [30, '#f4efe0'], [14, '#d4a72c']]) {
      g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }
  g.strokeStyle = '#d4a72c';
  g.lineWidth = 3;
  g.strokeRect(3, 3, S - 6, S - 6);
  return toTexture(c, rep);
}
