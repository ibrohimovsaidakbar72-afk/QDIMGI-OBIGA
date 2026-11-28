// Parfenon (Afina, Akropol). Masshtab: 1 birlik ≈ 2 metr
import * as THREE from 'three';
import { mat, box, cyl, mesh, disc, extrudeMesh, photoMat, finish } from './util.js';
import { track, birds, fire } from './fx.js';

const W = 15.5;    // kengligi (stilobat)
const L = 35;      // uzunligi
const COL_H = 5.2; // ustun balandligi
const BASE_Y = 0.9;

function column(m, capM) {
  const g = new THREE.Group();
  const shaft = mesh(new THREE.CylinderGeometry(0.4, 0.52, COL_H, 20), m, 0, COL_H / 2, 0);
  shaft.geometry.computeVertexNormals();
  g.add(shaft);
  g.add(cyl(0.62, 0.4, 0.3, capM, 0, COL_H + 0.15, 0, 20));   // exin (kapitel yostig'i)
  g.add(box(1.3, 0.25, 1.3, capM, 0, COL_H + 0.425, 0));      // abak
  return g;
}

export default {
  id: 'parthenon',
  name: 'Parfenon',
  place: 'Gretsiya · Afina Akropoli',
  era: 'm.a. 447–432 yillar',
  text:
    'Parfenon — Afina ma’budasi Afinaga bag‘ishlangan doriy ordeni ibodatxonasi. Uni Perikl davrida me’morlar Iktin va Kallikrat qurgan, haykaltaroshlik ishlariga Fidiy rahbarlik qilgan. ' +
    'Model ibodatxonaning asl ko‘rinishini, tom va frontonlari bilan, aks ettiradi.',
  facts: [
    ['O‘lchami', '≈ 69,5 × 30,9 m'],
    ['Tashqi ustunlar', '46 ta (8 × 17)'],
    ['Ustun balandligi', '≈ 10,4 m'],
    ['Material', 'Pentelikon marmari'],
    ['Buzilishi', '1687-yil, porox ombori portlashi'],
  ],
  camera: { pos: [48, 22, 46], target: [0, 4, 0] },
  // kuzatuvchi rejimi: zinapoyadan ko'tarilib, ustunlar orasidan sellaga kirish mumkin
  walk: {
    scale: 2,
    spawn: [0, 0, 32],
    yaw: 0,
    tip: 'Zinapoyadan ko‘tariling, ustunlar orasidan o‘tib, eshikdan sellaga kiring — ichkarida Afina haykali turibdi.',
  },
  shadow: 70,
  maxDistance: 300,
  build() {
    const g = new THREE.Group();
    // haqiqiy marmar fototeksturasi (Poly Haven, CC0)
    const marble = photoMat('marble_01', { repeat: [3, 3], color: 0xffffff, sat: 0.3, bright: 1.65 });
    const marbleD = photoMat('marble_01', { repeat: [3, 3], color: 0xffffff, sat: 0.4, bright: 1.45 });
    const blue = mat(0x35508f);
    const dark = mat(0x3a3128);

    // Akropol tepaligi
    const hill = new THREE.CylinderGeometry(58, 74, 14, 30, 4);
    const pos = hill.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k = y > 6.9 ? 0.5 : 1;
      const n = Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.19 - x * 0.11);
      pos.setXYZ(i, x + n * 5 * k, y > 6.9 ? y : y + n * 1.4, z + Math.cos(x * 0.17) * 4 * k);
    }
    hill.computeVertexNormals();
    g.add(mesh(hill, photoMat('dry_ground_01', { repeat: [10, 3], flat: true, color: 0xffffff, sat: 0.6, bright: 1.7 }), 0, -7, 0));
    const plain = disc(900, 0xffffff, -7.05);
    plain.material = photoMat('dry_ground_01', { repeat: [230, 230], color: 0xffffff, sat: 0.55, bright: 1.9, antiTile: true });
    g.add(plain);

    // zinapoyalar
    g.add(box(W + 2.4, 0.3, L + 2.4, marbleD, 0, 0.15, 0));
    g.add(box(W + 1.6, 0.3, L + 1.6, marbleD, 0, 0.45, 0));
    g.add(box(W + 0.8, 0.3, L + 0.8, marble, 0, 0.75, 0));

    // tashqi ustunlar (peristil): old/orqa 8 tadan, yon tomonlarda 15 tadan (burchaklarsiz)
    const cx = W / 2 - 0.6, cz = L / 2 - 0.6;
    const proto = column(marble, marble);
    const put = (x, z) => {
      const c = proto.clone();
      c.position.set(x, BASE_Y, z);
      g.add(c);
    };
    for (let i = 0; i < 8; i++) {
      const x = -cx + (2 * cx * i) / 7;
      put(x, cz); put(x, -cz);
    }
    for (let i = 1; i < 16; i++) {
      const z = -cz + (2 * cz * i) / 16;
      put(cx, z); put(-cx, z);
    }

    // arxitrav va friz
    const archY = BASE_Y + COL_H + 0.55 + 0.4;
    g.add(box(W, 0.8, 1.2, marble, 0, archY, cz));
    g.add(box(W, 0.8, 1.2, marble, 0, archY, -cz));
    g.add(box(1.2, 0.8, L, marble, cx, archY, 0));
    g.add(box(1.2, 0.8, L, marble, -cx, archY, 0));
    const frizeY = archY + 0.85;
    g.add(box(W, 0.9, 1.2, marbleD, 0, frizeY, cz));
    g.add(box(W, 0.9, 1.2, marbleD, 0, frizeY, -cz));
    g.add(box(1.2, 0.9, L, marbleD, cx, frizeY, 0));
    g.add(box(1.2, 0.9, L, marbleD, -cx, frizeY, 0));
    // triglif (friz bezaklari)
    const tri = new THREE.BoxGeometry(0.35, 0.8, 0.12);
    for (let x = -cx + 0.5; x < cx; x += 1.02) {
      g.add(mesh(tri, blue, x, frizeY, cz + 0.62));
      g.add(mesh(tri, blue, x, frizeY, -cz - 0.62));
    }
    for (let z = -cz + 0.5; z < cz; z += 1.02) {
      const a = mesh(tri, blue, cx + 0.62, frizeY, z); a.rotation.y = Math.PI / 2; g.add(a);
      const b = mesh(tri, blue, -cx - 0.62, frizeY, z); b.rotation.y = Math.PI / 2; g.add(b);
    }

    // tom asosi, ikki yonbag'irli tom va frontonlar
    const slabY = frizeY + 0.45 + 0.17;
    g.add(box(W + 0.8, 0.35, L + 0.8, marble, 0, slabY, 0));
    const rise = 1.9, half = (W + 0.8) / 2;
    const slope = Math.atan2(rise, half);
    const slabLen = Math.hypot(half, rise);
    const roofY = slabY + 0.17 + rise / 2;
    for (const s of [-1, 1]) {
      const roof = box(slabLen, 0.25, L + 1.2, marbleD, s * half / 2, roofY, 0);
      roof.rotation.z = -s * slope;
      g.add(roof);
    }
    const ped = new THREE.Shape();
    ped.moveTo(-half, 0); ped.lineTo(half, 0); ped.lineTo(0, rise); ped.closePath();
    const pedTop = slabY + 0.17;
    const front = extrudeMesh(ped, 0.6, marbleD);
    front.position.set(0, pedTop, L / 2 - 0.5);
    g.add(front);
    const back = extrudeMesh(ped, 0.6, marbleD);
    back.position.set(0, pedTop, -L / 2 - 0.1);
    g.add(back);

    // sella (ichki xona) devorlari
    const CW = 9, CL = 24, CH = COL_H + 0.7;
    g.add(box(0.6, CH, CL, marble, CW / 2, BASE_Y + CH / 2, 0));
    g.add(box(0.6, CH, CL, marble, -CW / 2, BASE_Y + CH / 2, 0));
    g.add(box(CW + 0.6, CH, 0.6, marble, 0, BASE_Y + CH / 2, -CL / 2));
    // old devor: eshik teshigi bilan (kirish mumkin)
    const dw = 3.2, dh = 4.4, fw = (CW + 0.6 - dw) / 2;
    g.add(box(fw, CH, 0.6, marble, -(dw / 2 + fw / 2), BASE_Y + CH / 2, CL / 2));
    g.add(box(fw, CH, 0.6, marble, dw / 2 + fw / 2, BASE_Y + CH / 2, CL / 2));
    g.add(box(dw, CH - dh, 0.6, marble, 0, BASE_Y + dh + (CH - dh) / 2, CL / 2));
    g.add(box(CW + 0.7, 0.5, CL + 0.1, marbleD, 0, BASE_Y + CH + 0.1, 0));

    // ichki ustunlar (taqa shaklida) va ularning ustidagi to'sinlar
    const inner = column(marble, marble);
    const putInner = (x, z) => {
      const c = inner.clone();
      c.scale.setScalar(0.8);
      c.position.set(x, BASE_Y, z);
      g.add(c);
    };
    for (const x of [-3.0, 3.0]) for (let z = -7.6; z <= 6.4; z += 2.8) putInner(x, z);
    for (const x of [-3.0, -1.0, 1.0, 3.0]) putInner(x, -10.4);
    const beamY = BASE_Y + COL_H * 0.8 + 0.55 + 0.3;
    for (const x of [-3.0, 3.0]) g.add(box(0.7, 0.6, 14.2, marbleD, x, beamY, -0.6));
    g.add(box(6.7, 0.6, 0.7, marbleD, 0, beamY, -10.4));

    // Afina Parfenos haykali (oltin va fil suyagi), poydevor ustida
    const gold = mat(0xe3b94a, { metalness: 0.15, roughness: 0.4, emissive: 0x4a3508 });
    const ivory = mat(0xf2ead8, { roughness: 0.5 });
    const statue = new THREE.Group();
    statue.add(box(3.4, 1.1, 3.4, marbleD, 0, 0.55, 0));
    statue.add(cyl(0.75, 1.3, 2.8, gold, 0, 1.1 + 1.4, 0, 20));              // libos
    statue.add(cyl(0.62, 0.72, 1.1, gold, 0, 1.1 + 2.8 + 0.55, 0, 16));      // ko'krak
    statue.add(mesh(new THREE.SphereGeometry(0.38, 16, 12), ivory, 0, 1.1 + 4.2, 0.05));   // bosh
    statue.add(cyl(0.34, 0.4, 0.45, gold, 0, 1.1 + 4.55, 0, 16));            // dubulg'a
    const shield = cyl(1.15, 1.15, 0.16, gold, 1.5, 1.1 + 1.6, 0.7, 28);
    shield.rotation.x = Math.PI / 2;
    statue.add(shield);
    statue.add(cyl(0.05, 0.05, 4.6, gold, -1.35, 1.1 + 2.4, 0.4, 8));        // nayza
    statue.scale.setScalar(0.85);
    statue.position.set(0, BASE_Y, -6.4);
    g.add(statue);

    finish(g);

    // sella ichidagi mash'allar
    for (const sx of [-1, 1]) {
      const f = fire(1.2, { light: true, intensity: 24, distance: 16, seed: sx + 3 });
      f.position.set(sx * 2.0, BASE_Y + 0.9, -1.6);
      track(g, f);
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.9, 10), mat(0x3a3128), sx * 2.0, BASE_Y + 0.45, -1.6));
    }

    // ibodatxona atrofida uchib yurgan qaldirg'ochlar
    track(g, birds(9, { cx: 0, cz: 0, radius: 30, height: 15, speed: 0.4, scale: 0.9, seed: 4 }));
    track(g, birds(4, { cx: 6, cz: -4, radius: 55, height: 30, speed: 0.2, scale: 1.4, seed: 12 }));
    return g;
  },
};
