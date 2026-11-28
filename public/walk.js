// Birinchi shaxs (kuzatuvchi) rejimi: WASD + sichqoncha, sakrash, to'qnashuv va zinapoyadan chiqish.
// Hudud (area): { scale (metr/birlik), colliders: Mesh[], spawn: [x,y,z], yaw, snap }
import * as THREE from 'three';

const DOWN = new THREE.Vector3(0, -1, 0);
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'];

export class Walker {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.active = false;
    this.area = null;
    this.keys = new Set();
    this.ray = new THREE.Raycaster();
    this.pos = new THREE.Vector3();   // oyoq ostidagi nuqta
    this.yaw = 0;
    this.pitch = 0;
    this.vy = 0;
    this.onGround = false;
    this.camFeet = 0;
    this.dragging = false;
    this._o = new THREE.Vector3();
    this._d = new THREE.Vector3();

    addEventListener('keydown', (e) => {
      if (!this.active || !KEYS.includes(e.code)) return;
      this.keys.add(e.code);
      e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    dom.addEventListener('mousedown', () => { if (this.active) this.dragging = true; });
    addEventListener('mouseup', () => { this.dragging = false; });
    addEventListener('mousemove', (e) => {
      if (!this.active) return;
      if (document.pointerLockElement === this.dom || this.dragging) {
        this.yaw -= e.movementX * 0.0022;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - e.movementY * 0.0022));
      }
    });
  }

  get s() { return this.area.scale; }
  get stepMax() { return 0.7 / this.s; }
  get eye() { return 1.65 / this.s; }
  get radius() { return 0.35 / this.s; }

  enter(area) {
    this.area = area;
    this.active = true;
    this.keys.clear();
    const [x, y, z] = area.spawn;
    this.pos.set(x, y, z);
    if (area.snap) {
      const g = this.groundAt(x, z, 2000);
      if (g !== null) this.pos.y = g;
    }
    this.yaw = area.yaw || 0;
    this.pitch = 0;
    this.vy = 0;
    this.onGround = true;
    this.camFeet = this.pos.y;
    this.apply();
  }

  exit() {
    this.active = false;
    this.keys.clear();
    this.dragging = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }

  groundAt(x, z, fromY) {
    this._o.set(x, fromY, z);
    this.ray.set(this._o, DOWN);
    this.ray.near = 0;
    this.ray.far = 1e5;
    const hit = this.ray.intersectObjects(this.area.colliders, false);
    return hit.length ? hit[0].point.y : null;
  }

  // harakat yo'nalishida devor bormi?
  blocked(x, z, dx, dz) {
    const len = Math.hypot(dx, dz);
    if (!len) return false;
    this._d.set(dx / len, 0, dz / len);
    const s = this.s;
    for (const h of [this.stepMax + 0.15 / s, 1.0 / s, 1.6 / s]) {
      this._o.set(x, this.pos.y + h, z);
      this.ray.set(this._o, this._d);
      this.ray.near = 0;
      this.ray.far = this.radius + len;
      if (this.ray.intersectObjects(this.area.colliders, false).length) return true;
    }
    return false;
  }

  // (dx, dz) ga siljish mumkinmi? Mumkin bo'lsa yangi tayanch balandligini qaytaradi
  tryMove(dx, dz) {
    if (!dx && !dz) return false;
    const nx = this.pos.x + dx, nz = this.pos.z + dz;
    if (this.blocked(this.pos.x, this.pos.z, dx, dz)) return false;
    const gy = this.groundAt(nx, nz, this.pos.y + this.stepMax + 0.3 / this.s);
    if (gy === null || gy - this.pos.y > this.stepMax) return false;
    this.pos.x = nx;
    this.pos.z = nz;
    return true;
  }

  update(dt) {
    if (!this.active) return;
    const k = this.keys, s = this.s;
    const run = k.has('ShiftLeft') || k.has('ShiftRight');
    const speed = (run ? 8.5 : 4.2) / s;

    // aylanish (strelkalar) — sichqonchasiz ham qarash mumkin
    if (k.has('ArrowLeft')) this.yaw += 1.9 * dt;
    if (k.has('ArrowRight')) this.yaw -= 1.9 * dt;

    const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const r = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    if (f || r) {
      const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      let mx = -sin * f + cos * r, mz = -cos * f - sin * r;
      const l = Math.hypot(mx, mz);
      mx = (mx / l) * speed * dt;
      mz = (mz / l) * speed * dt;
      if (!this.tryMove(mx, mz) && !this.tryMove(mx, 0)) this.tryMove(0, mz);   // devor bo'ylab sirpanish
    }

    // vertikal: yerga yopishish, zinapoya, tushish, sakrash
    const gy = this.groundAt(this.pos.x, this.pos.z, this.pos.y + this.stepMax + 0.3 / s);
    if (k.has('Space') && this.onGround) { this.vy = 4.2 / s; this.onGround = false; }
    if (gy !== null) {
      if (this.onGround) {
        if (gy >= this.pos.y - this.stepMax) this.pos.y = gy; else this.onGround = false;
      }
      if (!this.onGround) {
        this.vy -= (9.8 / s) * dt;
        this.pos.y += this.vy * dt;
        if (this.pos.y <= gy) { this.pos.y = gy; this.vy = 0; this.onGround = true; }
      }
    }

    // zinapoyada kamera silliq ko'tarilsin
    const diff = this.pos.y - this.camFeet;
    this.camFeet = Math.abs(diff) > 3 / s ? this.pos.y : this.camFeet + diff * Math.min(1, dt * 14);
    this.apply();
  }

  apply() {
    const c = this.camera;
    c.position.set(this.pos.x, this.camFeet + this.eye, this.pos.z);
    c.rotation.order = 'YXZ';
    c.rotation.set(this.pitch, this.yaw, 0);
  }
}
