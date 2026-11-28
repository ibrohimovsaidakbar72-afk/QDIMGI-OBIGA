// Kolizey (Rim). Masshtab: 1 birlik ≈ 1,2 metr
import * as THREE from 'three';
import { mat, box, mesh, disc, archShape, photoMat, finish } from './util.js';
import { track, fire, birds } from './fx.js';

const A = 38, B = 31;      // tashqi ellips yarim o'qlari
const WALL = 3.2;          // tashqi devor qalinligi
const TWO_PI = Math.PI * 2;
const GATES = [Math.PI / 2, 1.5 * Math.PI];   // ikki darvoza: shimol va janub
const GATE_HALF = 2.6;                         // darvozaning yarim kengligi (birlik)

// ellips halqasining bir bo'lagi (t0..t1 burchaklari oralig'ida)
function sector(a, b, thick, h, t0, t1, m, y0 = 0) {
  const n = Math.max(8, Math.ceil(((t1 - t0) / TWO_PI) * 120));
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    i ? s.lineTo(a * Math.cos(t), b * Math.sin(t)) : s.moveTo(a * Math.cos(t), b * Math.sin(t));
  }
  for (let i = n; i >= 0; i--) {
    const t = t0 + ((t1 - t0) * i) / n;
    s.lineTo((a - thick) * Math.cos(t), (b - thick) * Math.sin(t));
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);          // chuqurlik (z) -> balandlik (y)
  return mesh(g, m, 0, y0, 0);
}

// [from, to] oralig'idan darvozalar o'rnini (±hw burchak) kesib tashlaydi
function cut(from, to, hw) {
  let rs = [[from, to]];
  for (const g0 of GATES) {
    for (const g of [g0 - TWO_PI, g0, g0 + TWO_PI]) {
      const next = [];
      for (const [a, b] of rs) {
        if (g + hw <= a || g - hw >= b) next.push([a, b]);
        else {
          if (a < g - hw) next.push([a, g - hw]);
          if (g + hw < b) next.push([g + hw, b]);
        }
      }
      rs = next;
    }
  }
  return rs;
}

function ring(a, b, thick, h, m, y0 = 0, from = 0, to = TWO_PI) {
  const hw = GATE_HALF / (0.5 * (a + b));
  const g = new THREE.Group();
  for (const [t0, t1] of cut(from, to, hw)) g.add(sector(a, b, thick, h, t0, t1, m, y0));
  return g;
}

const inRange = (t, from, to) => {
  const x = ((t - from) % TWO_PI + TWO_PI) % TWO_PI;
  return x <= to - from;
};
const nearGate = (t, extra = 0.03) => {
  const hw = GATE_HALF / ((A + B) / 2) + extra;
  return GATES.some((g) => Math.abs(((t - g + Math.PI) % TWO_PI + TWO_PI) % TWO_PI - Math.PI) < hw);
};

export default {
  id: 'colosseum',
  name: 'Kolizey',
  place: 'Italiya · Rim',
  era: 'milodiy 70–80 yillar',
  text:
    'Flaviylar amfiteatri — Rim imperiyasining eng katta amfiteatri. Unda gladiatorlar jangi va ommaviy tomoshalar o‘tkazilgan. ' +
    'Modelda tashqi devorning bir qismi buzilgan holda — haqiqiy Kolizey kabi — ichki o‘rindiqlar ko‘rinib turadi.',
  facts: [
    ['O‘lchami', '≈ 188 × 156 m'],
    ['Balandligi', '≈ 48 m'],
    ['Sig‘imi', '≈ 50 000 tomoshabin'],
    ['Ochilgan', 'milodiy 80-yil (imperator Tit)'],
    ['UNESCO', '1980-yildan (Rim tarixiy markazi)'],
  ],
  camera: { pos: [78, 52, 86], target: [0, 4, 0] },
  shadow: 75,
  maxDistance: 300,
  // kuzatuvchi rejimi: shimoliy darvozadan kirib, arenaga va o'rindiqlarga chiqish mumkin
  walk: {
    scale: 1.2,
    spawn: [0, 0, -50],
    yaw: Math.PI,
    tip: 'Shimoldagi darvozadan arenaga kiring, o‘rindiqlar zinapoyasiga chiqing.',
  },
  build() {
    const g = new THREE.Group();
    // travertin tosh fototeksturasi (Poly Haven, CC0); UV birlik o'lchamida takrorlanadi
    const travertine = photoMat('large_sandstone_blocks_01', { repeat: [0.4, 0.4], color: 0xffffff, sat: 0.8, bright: 1.45 });
    const travertineD = photoMat('large_sandstone_blocks_01', { repeat: [0.4, 0.4], color: 0xffffff, sat: 0.8, bright: 1.15 });
    const seats = photoMat('large_sandstone_blocks_01', { repeat: [0.4, 0.4], color: 0xffffff, sat: 0.8, bright: 1.3 });
    const dark = mat(0x2a2118);

    const outer = disc(800, 0xffffff, -0.02);
    outer.material = photoMat('dry_ground_01', { repeat: [220, 220], color: 0xffffff, sat: 0.6, bright: 1.8, antiTile: true });
    g.add(outer);
    g.add(disc(66, 0xb0a98c, 0));

    // qavatlar: [balandlik, boshlanish y]
    const tiers = [[3.4, 0], [3.4, 3.4], [3.4, 6.8], [2.7, 10.2]];
    const standing = [0.15 * Math.PI, 1.25 * Math.PI];   // yuqori qavatlar saqlanib qolgan burchak oralig'i

    tiers.forEach(([h, y0], k) => {
      const [from, to] = k < 2 ? [0, TWO_PI] : standing;
      g.add(ring(A, B, WALL, h, travertine, y0, from, to));
      g.add(ring(A + 0.35, B + 0.35, WALL + 0.35, 0.32, travertineD, y0 + h - 0.32, from, to));   // karniz
    });

    // arkalar (derazalar) — darvozalardan boshqa joylarda
    const archGeo = new THREE.ExtrudeGeometry(archShape(1.6, 2.5), { depth: 0.35, bevelEnabled: false });
    const N = 64;
    for (let k = 0; k < 3; k++) {
      const y0 = tiers[k][1];
      const range = k < 2 ? null : standing;
      for (let i = 0; i < N; i++) {
        const t = ((i + 0.5) / N) * TWO_PI;
        if ((range && !inRange(t, range[0], range[1])) || nearGate(t)) continue;
        const m = mesh(archGeo, dark, A * Math.cos(t), y0 + 0.5, -B * Math.sin(t));
        m.rotation.y = Math.atan2(Math.cos(t) / A, -Math.sin(t) / B);
        g.add(m);
      }
    }
    const win = new THREE.BoxGeometry(0.8, 1.0, 0.35);
    for (let i = 0; i < N; i += 2) {
      const t = ((i + 0.5) / N) * TWO_PI;
      if (!inRange(t, standing[0], standing[1]) || nearGate(t)) continue;
      const m = mesh(win, dark, A * Math.cos(t), tiers[3][1] + 0.9, -B * Math.sin(t));
      m.rotation.y = Math.atan2(Math.cos(t) / A, -Math.sin(t) / B);
      g.add(m);
    }

    // ichki o'rindiqlar: arenaga qarab pasayadigan 18 pog'ona (har biri ≈ 0,5 m — yurib chiqsa bo'ladi)
    const ROWS = 18, DR = 0.9;
    const startA = A - WALL + 0.2, startB = B - WALL + 0.2;
    for (let k = 0; k < ROWS; k++) {
      const h = 9.0 - k * 0.4;
      g.add(ring(startA - k * DR, startB - k * DR, DR + 0.06, h, k % 2 ? seats : travertineD, 0));
    }

    // arena
    const arenaA = startA - ROWS * DR, arenaB = startB - ROWS * DR;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mat(0xcdae70));
    floor.scale.set(arenaA, 1, arenaB);
    floor.position.y = 0.3;
    g.add(floor);

    // gipogey (arena ostidagi xonalar) devorlari — past, ustidan o'tib bo'ladi
    const wall = mat(0x9a8763);
    for (const z of [-4.5, 0, 4.5]) g.add(box(arenaA * 1.3, 0.4, 0.5, wall, 0, 0.5, z));
    for (let x = -12; x <= 12; x += 4) g.add(box(0.5, 0.4, arenaB * 1.1, wall, x, 0.5, 0));

    finish(g);

    // arena atrofidagi mash'allar (kechasi yorug'lik beradi) va qushlar
    const topY = 9.0 - (ROWS - 1) * 0.4;
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * TWO_PI;
      if (nearGate(t, 0.12)) continue;
      const px = (arenaA + DR * 0.5) * Math.cos(t), pz = -(arenaB + DR * 0.5) * Math.sin(t);
      const f = fire(1.6, { light: i % 3 === 0, seed: i, intensity: 140, distance: 60 });
      f.position.set(px, topY, pz);
      track(g, f);
      g.add(mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.6, 8), mat(0x3a2f26), px, topY + 0.3, pz));
    }
    track(g, birds(7, { cx: 0, cz: 0, radius: 52, height: 24, speed: 0.35, scale: 1.2, seed: 8 }));
    return g;
  },
};
