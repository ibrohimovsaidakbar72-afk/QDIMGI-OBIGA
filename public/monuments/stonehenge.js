// Stounxenj (Angliya). Masshtab: 1 birlik = 1 metr
import * as THREE from 'three';
import { mat, box, mesh, disc, rng, photoMat, finish } from './util.js';
import { track, fire, birds } from './fx.js';

// notekis shakldagi tosh: asosi y=0 da, balandligi h
function stone(w, h, d, seed, m) {
  const geo = new THREE.BoxGeometry(w, h, d, 3, 4, 3);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // bir xil koordinatali nuqtalar bir xil siljiydi (yoriq paydo bo'lmaydi)
    const n = (s) => {
      const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * s) * 43758.5453;
      return v - Math.floor(v) - 0.5;
    };
    const k = Math.min(w, d) * 0.12;
    p.setXYZ(i, x + n(1) * k, y + n(2) * k * 0.6, z + n(3) * k);
  }
  geo.translate(0, h / 2, 0);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, m);
}

export default {
  id: 'stonehenge',
  name: 'Stounxenj',
  place: 'Buyuk Britaniya · Uiltshir',
  era: '≈ m.a. 3000–2000 yillar',
  text:
    'Stounxenj — neolit va bronza davriga oid tosh doira. Ulkan sarsen toshlar ustiga ko‘ndalang toshlar (nadverchniklar) qo‘yilgan. ' +
    'Uning yoz quyosh turish kuni chiqayotgan quyosh bilan hamohangligi sababli, ehtimol, bu yerda astronomik va diniy marosimlar o‘tkazilgan.',
  facts: [
    ['Tashqi doira', '≈ 30 m diametrli'],
    ['Sarsen toshlar', '≈ 4 m baland, ≈ 25 t'],
    ['Trilitlar', '≈ 7 m gacha'],
    ['Ko‘k toshlar', 'Uelsdan (≈ 240 km)'],
    ['UNESCO', '1986-yildan'],
  ],
  camera: { pos: [34, 17, 36], target: [0, 3, 0] },
  // kuzatuvchi rejimi: tosh doira ichida yurish, gulxan atrofida aylanish
  walk: {
    scale: 1,
    spawn: [0, 0, 30],
    yaw: 0,
    tip: 'Tosh doira ichiga kiring: trilitlar orasidan o‘ting, gulxan atrofida aylaning.',
  },
  shadow: 60,
  maxDistance: 220,
  build() {
    const g = new THREE.Group();
    // tosh va o't fototeksturalari (Poly Haven, CC0)
    const sarsen = photoMat('dry_ground_01', { repeat: [1.5, 1.5], flat: true, color: 0xffffff, sat: 0.25, bright: 1.5 });
    const blue = photoMat('dry_ground_01', { repeat: [1, 1], flat: true, color: 0xd8e4f0, sat: 0.3, bright: 1.25 });

    const grass = disc(700, 0xffffff, -0.05);
    grass.material = photoMat('grass_ground', { repeat: [260, 260], color: 0xe4ecc0, highPass: true, antiTile: true });
    g.add(grass);
    // tashqi tuproq o'ra
    const bank = new THREE.Mesh(new THREE.TorusGeometry(52, 1.8, 8, 80), mat(0x7a6a4c));
    bank.rotation.x = Math.PI / 2;
    bank.scale.z = 0.35;
    bank.position.y = 0;
    g.add(bank);

    const rot = (t) => -(t + Math.PI / 2);   // tosh kengligi urinma bo'ylab yo'nalsin
    const open = 0.7;                        // ochiq tomon (shimoli-sharq)

    // tashqi doira: 30 ta tik tosh + ustida nadverchnik
    const R = 15, N = 30, H = 4.1;
    const missing = new Set([4, 5, 13, 21, 22, 23]);          // vaqt o'tishi bilan yo'qolgan
    const noLintel = new Set([3, 12, 20, 24, 25, 26, 27]);
    for (let i = 0; i < N; i++) {
      const t = (i * Math.PI * 2) / N;
      if (!missing.has(i)) {
        const s = stone(2.1, H, 1.1, i + 1, sarsen);
        s.position.set(R * Math.cos(t), -0.4, R * Math.sin(t));
        s.rotation.y = rot(t);
        g.add(s);
      }
      const j = (i + 1) % N;
      if (!missing.has(i) && !missing.has(j) && !noLintel.has(i)) {
        const tm = t + Math.PI / N;
        const lintel = box(3.35, 0.8, 1.15, sarsen, R * Math.cos(tm), H - 0.4 + 0.4, R * Math.sin(tm));
        lintel.rotation.y = rot(tm);
        g.add(lintel);
      }
    }
    // yiqilgan toshlar
    const fall = stone(2.1, H, 1.1, 77, sarsen);
    fall.rotation.z = Math.PI / 2;
    fall.position.set(R * Math.cos(0.8) * 1.3, 0.6, R * Math.sin(0.8) * 1.3 + 4);
    fall.rotation.y = 0.5;
    g.add(fall);

    // ichki taqa: 5 ta trilit
    const heights = [6.0, 6.7, 7.3, 6.7, 6.0];
    heights.forEach((h, k) => {
      const t = open + Math.PI + (k - 2) * 0.7;
      const r = 8.5;
      const cx = r * Math.cos(t), cz = r * Math.sin(t);
      const ang = rot(t);
      const ux = Math.cos(ang), uz = -Math.sin(ang);       // lateral yo'nalish
      for (const s of [-1, 1]) {
        const st = stone(1.7, h, 1.2, 40 + k * 2 + s, sarsen);
        st.position.set(cx + ux * s * 1.35, -0.5, cz + uz * s * 1.35);
        st.rotation.y = ang;
        g.add(st);
      }
      if (k !== 4 || true) {
        const l = box(4.7, 0.85, 1.2, sarsen, cx, h - 0.5 + 0.42, cz);
        l.rotation.y = ang;
        g.add(l);
      }
    });

    // ko'k toshlar (kichik): tashqi doira ichida va taqa ichida
    const r = rng(5);
    for (let i = 0; i < 19; i++) {
      const t = (i * Math.PI * 2) / 19 + 0.1;
      const s = stone(0.85, 1.7 + r() * 0.5, 0.55, 100 + i, blue);
      s.position.set(11.6 * Math.cos(t), -0.2, 11.6 * Math.sin(t));
      s.rotation.y = rot(t);
      g.add(s);
    }
    for (let i = 0; i < 9; i++) {
      const t = open + Math.PI + (i - 4) * 0.5;
      const s = stone(0.8, 1.9 + r() * 0.4, 0.55, 200 + i, blue);
      s.position.set(5.2 * Math.cos(t), -0.2, 5.2 * Math.sin(t));
      s.rotation.y = rot(t);
      g.add(s);
    }

    // qurbonlik toshi (yotgan plita) va Heel tosh
    const altar = stone(1.3, 0.6, 4.8, 300, mat(0x7a8a78, { flatShading: true, roughness: 1 }));
    altar.position.set(-3, 0, 1);
    altar.rotation.y = open;
    g.add(altar);
    const heel = stone(2.2, 4.9, 1.6, 301, sarsen);
    heel.position.set(38 * Math.cos(open), -0.5, 38 * Math.sin(open));
    heel.rotation.set(0.05, open + 0.4, 0.08);
    g.add(heel);

    finish(g);

    // markazdagi gulxan (uchqunlar bilan) va qarg'alar
    const pit = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pit.add(mesh(new THREE.DodecahedronGeometry(0.32, 0), mat(0x55524c, { flatShading: true }), Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9));
    }
    const bonfire = fire(2.4, { seed: 5, intensity: 220, distance: 70, sparks: true });
    pit.add(bonfire);
    pit.position.set(2.6, 0, -1.2);
    g.add(pit);
    (g.userData.tickers ||= []).push(bonfire.userData.tick);
    track(g, birds(6, { cx: 0, cz: 0, radius: 40, height: 22, speed: 0.3, scale: 1.2, seed: 21 }));
    return g;
  },
};
