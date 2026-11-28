// Jonli effektlar: olov, uchqun, qushlar, tuya karvoni, bayroq.
// Har bir effekt `userData.tick(t, night)` funksiyasiga ega; `track()` uni guruhga ro'yxatdan o'tkazadi.
import * as THREE from 'three';
import { mat, box, mesh, rng } from './util.js';

export function track(group, obj) {
  group.add(obj);
  (group.userData.tickers ||= []).push(obj.userData.tick);
  return obj;
}

// ---------- olov ----------
export function fire(size = 1, { light = true, seed = 0, intensity = 80, distance = 50, sparks = false } = {}) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.ConeGeometry(0.28 * size, 0.95 * size, 8),
    new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 }),
  );
  const inner = new THREE.Mesh(
    new THREE.ConeGeometry(0.16 * size, 0.62 * size, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.95 }),
  );
  outer.position.y = 0.47 * size;
  inner.position.y = 0.32 * size;
  g.add(outer, inner);

  let pl = null;
  if (light) {
    pl = new THREE.PointLight(0xff8a2f, intensity, distance, 2);
    pl.position.y = 0.9 * size;
    g.add(pl);
  }

  let sp = null, spPos = null, spOff = null;
  if (sparks) {
    const N = 36, r = rng(seed + 7);
    spPos = new Float32Array(N * 3);
    spOff = Array.from({ length: N }, () => [r(), r() * 6.28, 0.2 + r() * 0.5]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    sp = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xffb347, size: 0.14 * size, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    sp.frustumCulled = false;
    g.add(sp);
  }

  g.userData.tick = (t, night = 0) => {
    const f = 1 + 0.16 * Math.sin(t * 13 + seed) + 0.1 * Math.sin(t * 23 + seed * 2);
    outer.scale.set(1 / Math.sqrt(f), f, 1 / Math.sqrt(f));
    outer.rotation.y = t * 2 + seed;
    inner.scale.y = 1 + 0.25 * Math.sin(t * 17 + seed * 3);
    if (pl) pl.intensity = intensity * (0.3 + 0.7 * night) * (0.85 + 0.15 * f);
    if (sp) {
      for (let i = 0; i < spOff.length; i++) {
        const life = (t * 0.45 + spOff[i][0]) % 1;
        spPos[i * 3] = Math.sin(t * 1.5 + spOff[i][1]) * spOff[i][2] * life * size;
        spPos[i * 3 + 1] = (0.6 + life * 3.2) * size;
        spPos[i * 3 + 2] = Math.cos(t * 1.3 + spOff[i][1]) * spOff[i][2] * life * size;
      }
      sp.geometry.attributes.position.needsUpdate = true;
    }
  };
  return g;
}

// ---------- qushlar ----------
const wingR = new THREE.PlaneGeometry(1.1, 0.45).rotateX(-Math.PI / 2).translate(0.55, 0, 0);
const wingL = new THREE.PlaneGeometry(1.1, 0.45).rotateX(-Math.PI / 2).translate(-0.55, 0, 0);
const bodyG = new THREE.ConeGeometry(0.16, 0.9, 6).rotateX(Math.PI / 2);

export function birds(count, { cx = 0, cz = 0, radius = 60, height = 40, speed = 0.3, scale = 1, color = 0x1d1d22, seed = 1 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const list = [];
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group();
    b.rotation.order = 'YXZ';
    const wl = new THREE.Mesh(wingL, m), wr = new THREE.Mesh(wingR, m);
    b.add(new THREE.Mesh(bodyG, m), wl, wr);
    b.scale.setScalar(scale);
    g.add(b);
    list.push({
      b, wl, wr, ph: r() * 6.28, rad: radius * (0.75 + r() * 0.5),
      h: height + (r() - 0.5) * height * 0.35, off: (i * 6.28) / count + r() * 0.4, sp: speed * (0.85 + r() * 0.3),
    });
  }
  g.userData.tick = (t) => {
    for (const o of list) {
      const a = t * o.sp + o.off;
      o.b.position.set(cx + Math.cos(a) * o.rad, o.h + Math.sin(t * 0.7 + o.ph) * scale * 1.5, cz + Math.sin(a) * o.rad);
      o.b.rotation.y = -a;
      o.b.rotation.z = -0.25;
      const flap = Math.sin(t * 9 + o.ph) * 0.7;
      o.wl.rotation.z = -flap;
      o.wr.rotation.z = flap;
    }
  };
  return g;
}

// ---------- tuya karvoni ----------
function camel(m) {
  const g = new THREE.Group();
  g.add(box(0.9, 1.0, 2.3, m, 0, 1.55, 0));
  g.add(mesh(new THREE.SphereGeometry(0.42, 10, 8), m, 0, 2.2, -0.2));
  const neck = box(0.35, 1.3, 0.4, m, 0, 2.3, 1.25);
  neck.rotation.x = 0.5;
  g.add(neck);
  g.add(box(0.4, 0.4, 0.8, m, 0, 2.95, 1.7));
  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.32, 1.1, sz * 0.85);
    leg.add(box(0.2, 1.1, 0.2, m, 0, -0.55, 0));
    g.add(leg);
    legs.push({ leg, ph: sx * sz > 0 ? 0 : Math.PI });
  }
  g.userData.legs = legs;
  return g;
}

export function caravan(count, { cx = 0, cz = 0, radius = 100, speed = 0.035, scale = 1 } = {}) {
  const g = new THREE.Group();
  const m = mat(0x8a6a43);
  const list = [];
  for (let i = 0; i < count; i++) {
    const c = camel(m);
    c.scale.setScalar(scale);
    c.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.add(c);
    list.push({ c, off: -i * 0.07 });
  }
  g.userData.tick = (t) => {
    for (const o of list) {
      const a = t * speed + o.off;
      o.c.position.set(cx + Math.cos(a) * radius, 0, cz + Math.sin(a) * radius);
      o.c.rotation.y = -a + Math.PI;                 // aylana bo'ylab (soat mili yo'nalishiga teskari) yuradi
      for (const l of o.c.userData.legs) l.leg.rotation.x = Math.sin(t * 4 + l.ph + o.off * 40) * 0.5;
      o.c.position.y = Math.abs(Math.sin(t * 4 + o.off * 40)) * 0.06 * scale;
    }
  };
  return g;
}

// ---------- bayroq ----------
export function flag(w = 2.2, h = 1.2, color = 0x1fa3b5, seed = 0) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, h * 2.4, 8), mat(0xd4a72c, { metalness: 0.4 }), 0, h * 1.2, 0));
  const geo = new THREE.PlaneGeometry(w, h, 16, 4).translate(w / 2, 0, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.7 }));
  cloth.position.set(0.05, h * 1.85, 0);
  g.add(cloth);
  const base = geo.attributes.position.array.slice();
  g.userData.tick = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      p.setZ(i, Math.sin(x * 3.2 - t * 6 + seed) * 0.22 * (x / w));
      p.setY(i, base[i * 3 + 1] + Math.sin(x * 2 - t * 5 + seed) * 0.05 * (x / w));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return g;
}
