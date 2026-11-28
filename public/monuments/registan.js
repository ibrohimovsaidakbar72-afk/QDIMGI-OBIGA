// Registon maydoni (Samarqand). Masshtab: 1 birlik ≈ 1,5 metr
// Har bir madrasa ichi bo'sh: peshtoqdan kirib, hovli va hujralar jabhasini ko'rish mumkin.
import * as THREE from 'three';
import { mat, box, cyl, mesh, disc, archPath, archShape, extrudeMesh, stoneTexture, tileTexture, photoMat, finish } from './util.js';
import { track, flag, birds } from './fx.js';

const TURQ = 0x1fa3b5;
const GOLD = 0xd4a72c;

function dome(r, ribbed, m) {
  const g = new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, 1.25, 1);
  if (ribbed) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const k = 1 + 0.05 * Math.cos(Math.atan2(z, x) * 16);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    g.computeVertexNormals();
  }
  return new THREE.Mesh(g, m);
}

function tree(M, x, z) {
  const t = new THREE.Group();
  t.add(cyl(0.25, 0.32, 2.6, M.brown, 0, 1.5, 0, 8));
  const crown = mesh(new THREE.SphereGeometry(1.7, 14, 10), M.green, 0, 4.0, 0);
  crown.scale.set(1, 1.25, 1);
  t.add(crown);
  t.position.set(x, 0, z);
  return t;
}

// madrasa: jabha tekisligi z=0 da, +z (maydon) tomonga qaragan; bino -z tomonga D chuqurlikda davom etadi
function madrasa(o, M, anims) {
  const { w = 30, D = 26, wingH = 8.5, pw = 9, pH = 15, minaretH = 17, domes = [] } = o;
  const T = 1.6, CELL = 4.5, cellH = wingH - 0.4;
  const aw = pw * 0.56, ah = pH * 0.7;
  const g = new THREE.Group();

  // --- tashqi devorlar (old devorda peshtoq o'tish joyi bor) ---
  const fw = w / 2 - aw / 2;
  g.add(box(fw, wingH, T, M.brick, -(aw / 2 + fw / 2), wingH / 2, -T / 2));
  g.add(box(fw, wingH, T, M.brick, aw / 2 + fw / 2, wingH / 2, -T / 2));
  g.add(box(w, wingH, T, M.brick, 0, wingH / 2, -D + T / 2));
  for (const sx of [-1, 1]) g.add(box(T, wingH, D, M.brick, sx * (w / 2 - T / 2), wingH / 2, -D / 2));
  // tepa bezak chizig'i
  g.add(box(fw + 0.3, 0.4, T + 0.4, M.stoneTrim, -(aw / 2 + fw / 2), wingH + 0.2, -T / 2));
  g.add(box(fw + 0.3, 0.4, T + 0.4, M.stoneTrim, aw / 2 + fw / 2, wingH + 0.2, -T / 2));
  g.add(box(w + 0.3, 0.4, T + 0.4, M.stoneTrim, 0, wingH + 0.2, -D + T / 2));
  for (const sx of [-1, 1]) g.add(box(T + 0.4, 0.4, D + 0.3, M.stoneTrim, sx * (w / 2 - T / 2), wingH + 0.2, -D / 2));

  // --- hovli: pol, atrofdagi hujralar (ikki qavatli jabha), ichki ayvon ---
  g.add(box(w - 2 * T, 0.2, D - 2 * T, M.paving, 0, 0.1, -D / 2));
  const cx = w / 2 - T - CELL / 2;
  for (const sx of [-1, 1]) g.add(box(CELL, cellH, D - 2 * T, M.brick, sx * cx, cellH / 2, -D / 2));
  const backZ = -D + T + CELL / 2;
  g.add(box(w - 2 * T - 2 * CELL, cellH, CELL, M.brick, 0, cellH / 2, backZ));

  // hujralar jabhasidagi arkalar (hovli tomonda)
  const archGeo = new THREE.ExtrudeGeometry(archShape(1.8, 3.1), { depth: 0.3, bevelEnabled: false });
  const faceX = w / 2 - T - CELL;
  const courtZ0 = -T - 1.6, courtZ1 = -D + T + CELL + 1.6;
  for (const f of [0, 1]) {
    const y = 0.45 + f * 3.5;
    for (let z = courtZ0; z >= courtZ1; z -= 2.9) {
      const l = mesh(archGeo, M.niche, -faceX, y, z); l.rotation.y = Math.PI / 2; g.add(l);
      const r = mesh(archGeo, M.niche, faceX, y, z); r.rotation.y = -Math.PI / 2; g.add(r);
    }
    for (let x = -faceX + 3.4; x <= faceX - 3.4; x += 2.9) {
      if (Math.abs(x) < 4.2) continue;
      g.add(mesh(archGeo, M.niche, x, y, -D + T + CELL));
    }
  }

  // --- tashqi jabha: ikki qavatli arkalar ---
  for (const f of [0, 1]) {
    for (let x = -w / 2 + 2.2; x <= w / 2 - 2.1; x += 2.7) {
      if (Math.abs(x) < pw / 2 + 1.2) continue;
      g.add(mesh(archGeo, M.niche, x, 0.9 + f * 3.6, 0));
    }
  }

  // --- peshtoq (kirish ravog'i): arkali teshik bo'ylab o'tish mumkin ---
  const frame = new THREE.Shape();
  frame.moveTo(-pw / 2, 0); frame.lineTo(pw / 2, 0); frame.lineTo(pw / 2, pH); frame.lineTo(-pw / 2, pH); frame.closePath();
  frame.holes.push(archPath(aw, ah, 0.3, new THREE.Path()));
  const pish = extrudeMesh(frame, 3, M.tile);
  pish.position.set(0, 0, -T);
  g.add(pish);
  g.add(box(pw + 0.5, 0.5, 3.3, M.gold, 0, pH + 0.25, -T + 1.5));   // oltin sharafa

  // --- ichki ayvon (orqa devor markazida) ---
  const iw = 7.4, ih = cellH - 0.2, iaw = 4.2, iah = ih * 0.72;
  const iframe = new THREE.Shape();
  iframe.moveTo(-iw / 2, 0); iframe.lineTo(iw / 2, 0); iframe.lineTo(iw / 2, ih); iframe.lineTo(-iw / 2, ih); iframe.closePath();
  iframe.holes.push(archPath(iaw, iah, 0.3, new THREE.Path()));
  const iwan = extrudeMesh(iframe, 1.1, M.tile);
  iwan.position.set(0, 0, -D + T + CELL);
  g.add(iwan);
  const nb = extrudeMesh(archShape(iaw, iah), 0.1, M.niche);
  nb.position.set(0, 0.3, -D + T + CELL + 0.02);
  g.add(nb);

  // --- hovli bezaklari: hovuz va daraxtlar ---
  const zc = -(T + (D - 2 * T - CELL) / 2);
  g.add(box(7.4, 0.5, 4.8, M.stoneTrim, 0, 0.35, zc));
  g.add(box(6.6, 0.1, 4.0, M.water, 0, 0.58, zc));
  const tx = Math.min(6.4, faceX - 2.4);
  for (const [x, z] of [[-tx, zc + 3.4], [tx, zc + 3.4], [-tx, zc - 3.4], [tx, zc - 3.4]]) g.add(tree(M, x, z));

  // --- burchak minoralari (bej g'isht, tepasi va asosi koshin kamar bilan) ---
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 + 0.2), z = 0.1;
    g.add(mesh(new THREE.CylinderGeometry(1.0, 1.15, minaretH, 28), M.minaret, x, minaretH / 2, z));
    g.add(cyl(1.12, 1.12, 2.2, M.tileV, x, minaretH - 1.4, z, 28));
    g.add(cyl(1.2, 1.2, 1.6, M.tileV, x, 1.2, z, 28));
    g.add(cyl(1.3, 1.1, 0.7, M.stoneTrim, x, minaretH + 0.35, z, 28));
    const cap = dome(1.2, false, M.turq);
    cap.position.set(x, minaretH + 0.7, z);
    g.add(cap);
    const fl = flag(1.8, 0.9, sx > 0 ? TURQ : 0xc0392b, anims.length * 1.7);
    fl.position.set(x, minaretH + 0.7 + 1.5, z);
    g.add(fl);
    anims.push(fl.userData.tick);
  }

  // --- gumbazlar: hujralar tomida ---
  for (const dm of domes) {
    const drumH = dm.drum ?? 3;
    g.add(cyl(dm.r * 0.92, dm.r * 0.98, drumH, M.tileV, dm.x, cellH + drumH / 2, dm.z, 36));
    const dd = dome(dm.r, dm.ribbed, M.turq);
    dd.position.set(dm.x, cellH + drumH, dm.z);
    g.add(dd);
    g.add(cyl(0.08, 0.14, 1.6, M.gold, dm.x, cellH + drumH + dm.r * 1.25 + 0.7, dm.z, 8));
  }
  return g;
}

export default {
  id: 'registan',
  name: 'Registon maydoni',
  place: 'O‘zbekiston · Samarqand',
  era: 'XV–XVII asrlar',
  text:
    'Registon — Samarqandning markaziy maydoni va uchta madrasadan iborat me’moriy majmua: Ulug‘bek madrasasi (g‘arbda), Sherdor (sharqda) va Tillakori (shimolda). ' +
    'Ularning peshtoqlari moviy-feruza koshinlar, oltin naqshlar va baland minoralar bilan bezatilgan.',
  facts: [
    ['Ulug‘bek madrasasi', '1417–1420'],
    ['Sherdor madrasasi', '1619–1636'],
    ['Tillakori madrasasi', '1646–1660'],
    ['Peshtoq balandligi', '≈ 25–30 m'],
    ['UNESCO', '2001-yil («Samarqand — madaniyatlar chorrahasi»)'],
  ],
  camera: { pos: [0, 34, 86], target: [0, 8, -8] },
  // kuzatuvchi rejimi: maydondan yurib, peshtoq orqali madrasa hovliga kirish mumkin
  walk: {
    scale: 1.5,
    spawn: [0, 0, 30],
    yaw: 0,
    tip: 'Maydondan yurib, istalgan peshtoq (katta ravoq) orqali madrasa hovliga kiring.',
  },
  shadow: 100,
  maxDistance: 300,
  build() {
    const g = new THREE.Group();
    const M = {
      // haqiqiy bej suvoq/g'isht fototeksturasi (Poly Haven, CC0)
      brick: photoMat('beige_wall_001', { repeat: [3, 1.6], color: 0xffffff, sat: 0.85, bright: 1.6 }),
      minaret: photoMat('beige_wall_001', { repeat: [2, 5], color: 0xffffff, sat: 0.85, bright: 1.6 }),
      stoneTrim: mat(0xc19a5f),
      tile: mat(0xffffff, { map: tileTexture([0.17, 0.17]), roughness: 0.45 }),
      tileV: mat(0xffffff, { map: tileTexture([5, 4]), roughness: 0.45 }),
      turq: mat(TURQ, { roughness: 0.35, metalness: 0.1 }),
      niche: mat(0x1b2b5e, { roughness: 0.6 }),
      dark: mat(0x0d1330),
      gold: mat(GOLD, { roughness: 0.4, metalness: 0.15, emissive: 0x3a2b05 }),
      paving: mat(0xffffff, {
        map: stoneTexture({ base: '#d2c29b', vary: 10, rows: 12, cols: 8, rep: [6, 6], seed: 21, mortar: 'rgba(0,0,0,.14)' }),
      }),
      water: mat(0x3a8fb7, { roughness: 0.1, metalness: 0.3 }),
      brown: mat(0x5a4330),
      green: mat(0x3f6b34),
    };

    // maydon va atrof
    g.add(disc(900, 0xb9a77f, -0.03));
    const plaza = box(46, 0.25, 62, mat(0xffffff, {
      map: stoneTexture({ base: '#d9c9a3', vary: 10, rows: 20, cols: 12, rep: [6, 8], seed: 9, mortar: 'rgba(0,0,0,.14)' }),
    }), 0, 0.12, 8);
    g.add(plaza);

    // Ulug'bek (g'arb) va Sherdor (sharq) — bir-biriga qarama-qarshi; jabha tekisligi x=±22 da
    const anims = [];
    const ulug = madrasa({ w: 30, D: 26, pw: 9, pH: 15, minaretH: 17, wingH: 8.5, domes: [] }, M, anims);
    ulug.position.set(-22, 0, 0);
    ulug.rotation.y = Math.PI / 2;
    g.add(ulug);

    const sher = madrasa({
      w: 30, D: 26, pw: 9, pH: 15.5, minaretH: 17, wingH: 8.5,
      domes: [{ x: -11.1, z: -6, r: 3.4, ribbed: true }, { x: 11.1, z: -6, r: 3.4, ribbed: true }],
    }, M, anims);
    sher.position.set(22, 0, 0);
    sher.rotation.y = -Math.PI / 2;
    g.add(sher);

    // Tillakori (shimol) — orqa tomonda ulkan gumbaz bilan
    const till = madrasa({
      w: 44, D: 26, pw: 11, pH: 16.5, minaretH: 17, wingH: 8.5,
      domes: [{ x: 0, z: -22.15, r: 5.4, ribbed: false, drum: 5.5 }],
    }, M, anims);
    till.position.set(0, 0, -24);
    g.add(till);

    finish(g);

    // bayroqlar va maydon ustida aylanayotgan kaptarlar
    g.userData.tickers = [...anims];
    track(g, birds(14, { cx: 0, cz: 8, radius: 24, height: 13, speed: 0.55, scale: 0.55, color: 0xe8e8ee, seed: 6 }));
    track(g, birds(5, { cx: 0, cz: 0, radius: 55, height: 34, speed: 0.25, scale: 1.1, seed: 16 }));
    return g;
  },
};
