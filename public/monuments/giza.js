// Giza ehromlari (Misr). Masshtab: 1 birlik ≈ 5 metr
import * as THREE from 'three';
import { mat, box, mesh, disc, photoMat, finish } from './util.js';
import { track, caravan, birds, fire } from './fx.js';

// kvadrat asosli ehrom (yon tomonlari o'qlarga mos)
function pyramid(side, h, m) {
  const g = new THREE.ConeGeometry(side / Math.SQRT2, h, 4, 1, false);
  g.rotateY(Math.PI / 4);
  return mesh(g, m, 0, h / 2, 0);
}

function sphinx(m, light) {
  const g = new THREE.Group();
  g.add(box(3.6, 2.6, 9, m, 0, 1.3, -3));              // tana
  g.add(box(3.2, 3.4, 2.2, m, 0, 1.7, 1.9));            // ko'krak
  g.add(box(1.0, 0.9, 5.8, m, -1.3, 0.45, 4.4));        // old panjalar
  g.add(box(1.0, 0.9, 5.8, m, 1.3, 0.45, 4.4));
  g.add(box(1.7, 1.9, 1.7, light, 0, 4.7, 2.2));        // bosh
  g.add(box(0.55, 2.4, 1.9, m, -1.15, 4.4, 2.0));       // nemes (bosh kiyimi)
  g.add(box(0.55, 2.4, 1.9, m, 1.15, 4.4, 2.0));
  g.add(box(2.4, 0.5, 2.1, m, 0, 5.85, 2.1));
  g.add(box(0.35, 0.5, 0.5, light, 0, 4.4, 3.2));       // burun
  return g;
}

// Xeops ehromi ichi (1 birlik = 1 metr): kirish yo'lagi, Katta galereya va Shoh xonasi
function khufuInterior() {
  const g = new THREE.Group();
  // har bir devor o'lchamiga mos takrorlanadigan fototekstura (cho'zilib ketmasligi uchun)
  const wm = (u, v) => photoMat('large_sandstone_blocks_01', { repeat: [u, v], color: 0xffffff, sat: 0.65, bright: 1.25 });
  const granite = mat(0x7a5a52, { roughness: 0.75 });
  const dark = mat(0x2b2118);
  const H = 2.4;

  g.add(box(8, 0.5, 76, wm(5, 50), 0, -0.25, 37.5));                    // butun uzunlik bo'ylab pol

  // 1) kirish yo'lagi: z 0..16
  for (const sx of [-1, 1]) g.add(box(0.8, H, 16, wm(11, 1.6), sx * 1.4, H / 2, 8));
  g.add(box(3.6, 0.6, 16, wm(2.5, 11), 0, H + 0.3, 8));
  g.add(mesh(new THREE.BoxGeometry(2.0, H, 0.1), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), 0, H / 2, -0.15));   // kun nuri

  // 2) Katta galereya: z 16..60, devorlari yuqoriga torayib boradi (7 qatlam)
  for (let k = 0; k < 7; k++) {
    const ih = 1.05 - 0.08 * k;
    for (const sx of [-1, 1]) g.add(box(0.8, 1.24, 44, wm(30, 0.9), sx * (ih + 0.4), 1.23 * k + 0.62, 38));
  }
  g.add(box(2.8, 0.6, 44, wm(2, 30), 0, 1.23 * 7 + 0.3, 38));

  // galereyaning oxiri: past o'tish joyi (kengligi 1,5 m)
  const gap = 1.5;
  for (const sx of [-1, 1]) g.add(box(2.5, 9.5, 1, wm(1.7, 6), sx * (gap / 2 + 1.25), 4.75, 60.5));
  g.add(box(gap, 9.5 - H, 1, wm(1, 5), 0, H + (9.5 - H) / 2, 60.5));

  // 3) kirish xonasi: z 61..64
  for (const sx of [-1, 1]) g.add(box(0.6, H, 3, granite, sx * (gap / 2 + 0.3), H / 2, 62.5));
  g.add(box(gap + 1.2, 0.6, 3, granite, 0, H + 0.3, 62.5));

  // 4) Shoh xonasi: z 65..74.5, kengligi 5,2 m, balandligi 5,8 m (qizil granit)
  for (const sx of [-1, 1]) {
    g.add(box(1, 5.8, 10.5, granite, sx * 3.1, 2.9, 69.75));
    g.add(box(2.85, 5.8, 1, granite, sx * (gap / 2 + 1.425), 2.9, 64.5));
  }
  g.add(box(gap, 5.8 - H, 1, granite, 0, H + (5.8 - H) / 2, 64.5));
  g.add(box(7.2, 5.8, 1, granite, 0, 2.9, 75));
  g.add(box(7.2, 0.8, 11.5, granite, 0, 6.2, 69.75));
  g.add(box(1.0, 1.0, 2.3, mat(0x4a3430, { roughness: 0.55 }), 0, 0.5, 70.5));       // sarkofag
  g.add(box(1.12, 0.25, 2.45, mat(0x3b2925, { roughness: 0.5 }), 0, 1.12, 70.5));    // qopqog'i

  finish(g);

  // mash'allar: 4 tasi yorug'lik beradi
  const torches = [[0.85, 1.5, 6, true], [-0.8, 1.2, 24, false], [0.8, 1.2, 28, true], [-0.8, 1.2, 46, true], [0.8, 1.2, 54, false], [-2.2, 1.4, 71, true], [2.2, 1.4, 71, false]];
  torches.forEach(([x, y, z, light], i) => {
    const f = fire(0.9, { light, seed: i, intensity: 11, distance: 13 });
    f.position.set(x, y, z);
    track(g, f);
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.5, 8), dark, x, y - 0.25, z));
  });
  return g;
}

export default {
  id: 'giza',
  name: 'Giza ehromlari',
  place: 'Misr · Giza platosi',
  era: '≈ m.a. 2560 yil',
  text:
    'Xeops, Xafre va Menkaure ehromlari qadimgi Misr fir’avnlarining maqbaralari bo‘lib, Qadimgi dunyo yetti mo‘jizasidan hozirgacha saqlanib qolgan yagonasidir. ' +
    'Katta Sfenks sher tanasi va odam boshiga ega bo‘lgan bitta ulkan ohaktosh haykaldir.',
  facts: [
    ['Xeops ehromi', 'dastlab ≈ 147 m, hozir ≈ 139 m'],
    ['Asos tomoni', '≈ 230 m'],
    ['Qurilgan davri', 'Misr 4-sulolasi'],
    ['Sfenks', '≈ 73 m uzun, ≈ 20 m baland'],
    ['UNESCO', '1979-yildan'],
  ],
  camera: { pos: [120, 70, 160], target: [-25, 12, 25] },
  // kuzatuvchi rejimi: Xeops ehromining shimoliy eshigidan ichkariga kirish mumkin
  walk: {
    scale: 5,
    spawn: [0, 0, -34],
    yaw: Math.PI,
    tip: 'Ehromning shimoliy tomonidagi eshikka yaqinlashing — ichkarida Katta galereya va Shoh xonasi bor.',
  },
  interior: {
    scale: 1,
    origin: [0, -500, 0],
    spawn: [0, 0, 1.8],
    yaw: Math.PI,
    exit: { pos: [0, 0, 0.3], r: 0.9 },
    entrance: { pos: [0, 0, -22.8], r: 1.3 },
    exitSpawn: [0, 0, -27],
    tip: 'Mash’allar yoritgan yo‘ldan Katta galereya bo‘ylab Shoh xonasigacha yuring. Chiqish uchun orqaga qayting.',
    build: khufuInterior,
  },
  shadow: 230,
  maxDistance: 600,
  build() {
    const g = new THREE.Group();
    // haqiqiy tosh va qum fototeksturalari (Poly Haven, CC0)
    const stone = photoMat('large_sandstone_blocks_01', { repeat: [90, 30], flat: true, color: 0xffe9bd, sat: 0.8, bright: 1.75 });
    const cap = mat(0xeee6d0, { flatShading: true });
    const sandstone = photoMat('large_sandstone_blocks_01', { repeat: [3, 3], color: 0xf0d8a8 });

    const ground = disc(1700, 0xffffff);
    ground.material = photoMat('aerial_sand', { repeat: [700, 700], color: 0xffdf9c, sat: 0.85, bright: 1.9, normalScale: 0.5, highPass: true, antiTile: true });
    g.add(ground);

    // uchta asosiy ehrom: [tomon, balandlik, x, z, yer balandligi]
    const defs = [[46, 29.3, 0, 0, 0], [43, 28.7, -78, 74, 0.6], [21, 13, -138, 146, 0]];
    for (const [side, h, x, z, y] of defs) {
      const p = pyramid(side, h, stone);
      p.position.set(x, y + h / 2, z);
      g.add(p);
      const ch = h * 0.17;                       // tepadagi yorqin qoplama
      const top = pyramid(side * 0.17, ch, cap);
      top.scale.setScalar(1.015);
      top.position.set(x, y + h - ch / 2 + 0.02, z);
      g.add(top);
    }
    // Xafre ostidagi plato
    g.add(box(62, 1.2, 62, sandstone, -78, 0.3, 74));

    // Xeops yonidagi kichik «malika» ehromlari
    for (const dz of [-16, 0, 16]) {
      const p = pyramid(9, 6, stone);
      p.position.set(36, 3, dz);
      g.add(p);
    }

    // Sfenks Xafre ehromi oldida, sharqqa qaragan
    const s = sphinx(sandstone, photoMat('large_sandstone_blocks_01', { repeat: [1, 1], color: 0xffe9bd }));
    s.position.set(-30, 0, 100);
    s.rotation.y = Math.PI / 2;
    g.add(s);

    // vodiy ibodatxonasi poydevori
    g.add(box(10, 2.2, 14, sandstone, -16, 1.1, 100));

    // Xeops ehromining shimoliy eshigi (ichkariga kirish)
    const door = new THREE.Group();
    for (const sx of [-1, 1]) door.add(box(0.4, 2.0, 1.2, sandstone, sx * 0.8, 1.0, -22.2));
    door.add(box(2.0, 0.4, 1.2, sandstone, 0, 2.2, -22.2));
    door.add(box(1.2, 1.9, 0.3, mat(0x050403), 0, 0.95, -22.9));
    g.add(door);

    finish(g);

    // jonli effektlar: tuya karvoni va burgutlar
    track(g, caravan(6, { cx: -45, cz: 55, radius: 120, speed: 0.03, scale: 0.9 }));
    track(g, birds(5, { cx: -30, cz: 20, radius: 90, height: 55, speed: 0.22, scale: 2.2, seed: 3 }));
    return g;
  },
};
