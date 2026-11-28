import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MONUMENTS } from './monuments/index.js';
import { Walker } from './walk.js';
import { CONTACT } from './config.js';
import { asset } from './assets.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#scene');

function showError(msg) {
  const e = $('#error');
  e.innerHTML = `<div><h2>Xatolik</h2><p>${msg}</p></div>`;
  e.classList.remove('hidden');
  $('#loader').classList.add('done');
}
addEventListener('error', (ev) => showError(ev.message || 'Noma’lum xatolik'));
addEventListener('unhandledrejection', (ev) => showError(String(ev.reason?.message || ev.reason)));

// ---------- renderer, sahna, kamera ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  showError('Brauzeringiz WebGL’ni qo‘llab-quvvatlamaydi yoki u o‘chirilgan.');
  throw new Error('WebGL yo‘q');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.minDistance = 8;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- osmon (gradient), quyosh/oy, yulduzlar, bulutlar ----------
const DAY = {
  top: new THREE.Color(0x3d7fd0), bottom: new THREE.Color(0xbfdcf0),
  sun: new THREE.Color(0xfff0d2), sunI: 2.6,
  hSky: new THREE.Color(0xbfd9ff), hGround: new THREE.Color(0x8a7a5a), hI: 0.9,
  disc: new THREE.Color(0xfff3c4), cloud: new THREE.Color(0xffffff), exposure: 1.0,
  dir: new THREE.Vector3(0.55, 0.75, 0.45).normalize(),
};
const NIGHT = {
  top: new THREE.Color(0x03060f), bottom: new THREE.Color(0x141c35),
  sun: new THREE.Color(0x8fa6e8), sunI: 0.6,
  hSky: new THREE.Color(0x20304f), hGround: new THREE.Color(0x10131c), hI: 0.35,
  disc: new THREE.Color(0xdfe6ff), cloud: new THREE.Color(0x1b2238), exposure: 0.95,
  dir: new THREE.Vector3(-0.5, 0.6, -0.55).normalize(),
};

const skyU = { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(900, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
      void main(){ float h = clamp(vP.y * 1.25 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.65)), 1.0);
      #include <colorspace_fragment>
      }`,
  }),
);
sky.renderOrder = -10;
sky.frustumCulled = false;
scene.add(sky);

const starsGeo = new THREE.BufferGeometry();
{
  const N = 1600, p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = Math.random(), v = Math.random() * 0.97 + 0.03;
    const a = u * Math.PI * 2, y = v, r = Math.sqrt(1 - y * y);
    p.set([Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850], i * 3);
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({
  color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false,
}));
stars.renderOrder = -9;
stars.frustumCulled = false;
scene.add(stars);

const disc = new THREE.Mesh(
  new THREE.SphereGeometry(1, 24, 12),
  new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false, depthTest: false, depthWrite: false }),
);
disc.renderOrder = -8;
disc.frustumCulled = false;
scene.add(disc);

// bulutlar
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false, depthWrite: false });
const clouds = new THREE.Group();
{
  const geo = new THREE.SphereGeometry(1, 14, 9);
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Group();
    const parts = 4 + Math.floor(Math.random() * 3);
    for (let j = 0; j < parts; j++) {
      const m = new THREE.Mesh(geo, cloudMat);
      m.scale.set(18 + Math.random() * 16, 7 + Math.random() * 5, 12 + Math.random() * 8);
      m.position.set((j - parts / 2) * 18 + Math.random() * 8, Math.random() * 5, (Math.random() - 0.5) * 14);
      c.add(m);
    }
    const a = Math.random() * Math.PI * 2, d = 150 + Math.random() * 600;
    c.position.set(Math.cos(a) * d, 130 + Math.random() * 90, Math.sin(a) * d);
    c.userData.speed = 2.5 + Math.random() * 3;
    clouds.add(c);
  }
}
scene.add(clouds);

// ---------- yorug'lik ----------
const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.06;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 900;
scene.add(sun, sun.target);

// ---------- kun / tun ----------
let nightTarget = 0, night = 0;
let inter = 0;   // 1 = ichki makon (ehrom ichi): quyosh yo'q, mash'allar yoritadi
const INTER_C = new THREE.Color(0x0a0705), INTER_H = new THREE.Color(0xc9a77a);
const tmpC = new THREE.Color(), tmpV = new THREE.Vector3();
const mixC = (out, a, b, k) => out.copy(a).lerp(b, k);

function applyTheme(t) {
  const k = night;
  mixC(skyU.top.value, DAY.top, NIGHT.top, k);
  mixC(skyU.bottom.value, DAY.bottom, NIGHT.bottom, k);
  if (scene.fog) scene.fog.color.copy(skyU.bottom.value);
  sun.color.copy(DAY.sun).lerp(NIGHT.sun, k);
  sun.intensity = DAY.sunI + (NIGHT.sunI - DAY.sunI) * k;
  hemi.color.copy(DAY.hSky).lerp(NIGHT.hSky, k);
  hemi.groundColor.copy(DAY.hGround).lerp(NIGHT.hGround, k);
  hemi.intensity = DAY.hI + (NIGHT.hI - DAY.hI) * k;
  renderer.toneMappingExposure = DAY.exposure + (NIGHT.exposure - DAY.exposure) * k;

  // quyosh/oy yo'nalishi sekin aylanadi — soyalar jonli harakatlanadi
  tmpV.copy(DAY.dir).lerp(NIGHT.dir, k).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), t * 0.02);
  sun.position.copy(tmpV).multiplyScalar(320);
  disc.position.copy(camera.position).addScaledVector(tmpV, 820);
  disc.scale.setScalar(30 - 10 * k);
  disc.material.color.copy(DAY.disc).lerp(NIGHT.disc, k);

  sky.position.copy(camera.position);
  stars.position.copy(camera.position);
  stars.material.opacity = k * k * (0.8 + 0.2 * Math.sin(t * 1.7));

  cloudMat.color.copy(DAY.cloud).lerp(NIGHT.cloud, k);
  cloudMat.opacity = 0.9 - 0.45 * k;

  // ichki makon: osmon va quyosh o'chadi, yorug'likni mash'allar beradi
  if (inter > 0.001) {
    skyU.top.value.lerp(INTER_C, inter);
    skyU.bottom.value.lerp(INTER_C, inter);
    if (scene.fog) scene.fog.color.copy(skyU.bottom.value);
    sun.intensity *= 1 - inter;
    hemi.intensity = hemi.intensity * (1 - inter) + 0.55 * inter;
    hemi.color.lerp(INTER_H, inter);
    hemi.groundColor.lerp(INTER_H, inter);
    stars.material.opacity *= 1 - inter;
    renderer.toneMappingExposure = renderer.toneMappingExposure * (1 - inter) + 1.35 * inter;
  }
  const sky3d = inter < 0.5;
  disc.visible = sky3d;
  clouds.visible = sky3d;
}

// ---------- obidalar ----------
const cache = new Map();
let current = null, currentIdx = -1;
let fly = null;

const nextFrame = () => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 120); });
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// fotosuratlar muallifligi (Wikimedia Commons) — photos/credits.json
let credits = null;
fetch(asset('photos/credits.json')).then((r) => r.json()).then((j) => { credits = j; if (currentIdx >= 0) renderPhoto(MONUMENTS[currentIdx]); }).catch(() => {});

function renderPhoto(m) {
  const fig = $('#i-photo'), c = credits?.photos?.[m.id];
  if (!c) { fig.classList.add('hidden'); return; }
  $('#i-img').src = asset(`photos/${m.id}.jpg`);
  $('#i-img').alt = `${m.name} — haqiqiy fotosurat`;
  const cap = $('#i-credit');
  cap.textContent = 'Haqiqiy foto: ';
  const a = document.createElement('a');
  a.href = c.source; a.target = '_blank'; a.rel = 'noopener';
  a.textContent = `${c.author.replace(/^User:/, '')}, ${c.license}`;
  cap.append(a, ' · Wikimedia Commons');
  fig.classList.remove('hidden');
}

function renderInfo(m) {
  renderPhoto(m);
  $('#i-era').textContent = m.era;
  $('#i-name').textContent = m.name;
  $('#i-place').textContent = m.place;
  $('#i-text').textContent = m.text;
  const dl = $('#i-facts');
  dl.innerHTML = '';
  for (const [k, v] of m.facts) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    dl.append(dt, dd);
  }
}

async function select(i, first = false) {
  if (walking) stopWalk();
  if (i === currentIdx && !first) { flyTo(MONUMENTS[i], false); return; }
  const m = MONUMENTS[i];
  document.querySelectorAll('.item').forEach((b, k) => b.classList.toggle('active', k === i));
  if (!first) { $('#loader').classList.remove('done'); }
  await nextFrame();

  if (!cache.has(m.id)) cache.set(m.id, m.build());
  if (current) current.visible = false;
  current = cache.get(m.id);
  current.visible = true;
  if (!current.parent) scene.add(current);
  currentIdx = i;

  const half = m.shadow;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
  sun.shadow.camera.updateProjectionMatrix();

  scene.fog = new THREE.Fog(skyU.bottom.value.clone(), m.maxDistance * 0.5, m.maxDistance * 1.6);
  controls.maxDistance = m.maxDistance;
  renderInfo(m);
  history.replaceState(null, '', '#' + m.id);

  flyTo(m, true);
  $('#loader').classList.add('done');
}

// kamerani obidaga uchirib keladi (reveal) yoki asl holatiga qaytaradi
function flyTo(m, reveal) {
  const target = new THREE.Vector3(...m.camera.target);
  const to = new THREE.Vector3(...m.camera.pos);
  const from = reveal ? target.clone().add(to.clone().sub(target).multiplyScalar(1.8)).add(new THREE.Vector3(0, 30, 0)) : camera.position.clone();
  const fromT = reveal ? target.clone() : controls.target.clone();
  fly = { from, to, fromT, toT: target, t: 0, dur: reveal ? 2.4 : 1.6 };
  camera.position.copy(from);
  controls.target.copy(fromT);
}
controls.addEventListener('start', () => { fly = null; });

// ---------- kuzatuvchi (birinchi shaxs) rejimi ----------
const walker = new Walker(camera, canvas);
let walking = false, inInterior = false, busy = false, saved = null, tipTimer = 0;
const fade = $('#fade');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// to'qnashuv uchun mesh'lar (qushlar, olov, bayroq kabi jonli effektlar hisobga olinmaydi)
function collect(root) {
  const out = [];
  (function rec(o) {
    if (o.userData && o.userData.tick) return;
    if (o.isMesh) out.push(o);
    for (const c of o.children) rec(c);
  })(root);
  return out;
}
function showTip(text) {
  const el = $('#walk-tip');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => el.classList.add('hidden'), 9000);
}
function setNear(scale) {
  camera.near = Math.max(0.03, 0.12 / scale);
  camera.updateProjectionMatrix();
}
const lockPointer = () => { try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* ruxsat berilmasa — sudrab qarash ishlaydi */ } };

function startWalk() {
  const m = MONUMENTS[currentIdx];
  if (!m?.walk || walking) return;
  saved = { pos: camera.position.clone(), target: controls.target.clone(), near: camera.near };
  fly = null;
  controls.enabled = false;
  controls.autoRotate = false;
  setOn($('#btn-rotate'), false);
  scene.updateMatrixWorld(true);
  walker.enter({ scale: m.walk.scale, colliders: collect(current), spawn: m.walk.spawn, yaw: m.walk.yaw, snap: true });
  setNear(m.walk.scale);
  walking = true;
  document.body.classList.add('walking');
  setOn($('#btn-walk'), true);
  lockPointer();
  showTip(m.walk.tip);
}

function leaveInterior(m) {
  const it = m.interior;
  if (it._group) it._group.visible = false;
  current.visible = true;
  inInterior = false;
  inter = 0;
  scene.fog = new THREE.Fog(skyU.bottom.value.clone(), m.maxDistance * 0.5, m.maxDistance * 1.6);
}

function stopWalk() {
  if (!walking) return;
  if (inInterior) leaveInterior(MONUMENTS[currentIdx]);
  walker.exit();
  walking = false;
  controls.enabled = true;
  camera.near = saved.near;
  camera.updateProjectionMatrix();
  camera.position.copy(saved.pos);
  controls.target.copy(saved.target);
  controls.update();
  document.body.classList.remove('walking');
  setOn($('#btn-walk'), false);
  $('#walk-tip').classList.add('hidden');
}

async function enterInterior() {
  const m = MONUMENTS[currentIdx], it = m.interior;
  if (!it || busy || inInterior) return;
  busy = true;
  fade.classList.add('on');
  await wait(380);
  if (!it._group) {
    it._group = it.build();
    it._group.position.set(...it.origin);
    scene.add(it._group);
  }
  it._group.visible = true;
  current.visible = false;
  inInterior = true;
  inter = 1;
  scene.fog = new THREE.Fog(INTER_C.clone(), 6, 90);
  scene.updateMatrixWorld(true);
  const o = it.origin;
  walker.enter({
    scale: it.scale, colliders: collect(it._group),
    spawn: [o[0] + it.spawn[0], o[1] + it.spawn[1], o[2] + it.spawn[2]], yaw: it.yaw, snap: false,
  });
  setNear(it.scale);
  showTip(it.tip);
  fade.classList.remove('on');
  busy = false;
}

async function exitInterior() {
  const m = MONUMENTS[currentIdx], it = m.interior;
  if (!it || busy || !inInterior) return;
  busy = true;
  fade.classList.add('on');
  await wait(380);
  leaveInterior(m);
  scene.updateMatrixWorld(true);
  walker.enter({ scale: m.walk.scale, colliders: collect(current), spawn: it.exitSpawn, yaw: it.exitYaw ?? 0, snap: true });
  setNear(m.walk.scale);
  fade.classList.remove('on');
  busy = false;
}

// eshik/chiqish zonasiga kirganda ichkariga o'tadi
function checkPortals() {
  if (busy) return;
  const m = MONUMENTS[currentIdx], it = m.interior;
  if (!it) return;
  const p = walker.pos;
  if (!inInterior) {
    const e = it.entrance;
    if (Math.hypot(p.x - e.pos[0], p.z - e.pos[2]) < e.r) enterInterior();
  } else {
    const x = it.exit, o = it.origin;
    if (Math.hypot(p.x - (o[0] + x.pos[0]), p.z - (o[2] + x.pos[2])) < x.r) exitInterior();
  }
}

canvas.addEventListener('click', () => { if (walking && document.pointerLockElement !== canvas) lockPointer(); });
document.addEventListener('pointerlockchange', () => {
  if (walking && document.pointerLockElement !== canvas) showTip('Sichqoncha ozod qilindi. Qarash uchun ekranni bosing yoki sudrang. Chiqish: V.');
});

// ---------- interfeys ----------
const list = $('#list');
MONUMENTS.forEach((m, i) => {
  const b = document.createElement('button');
  b.className = 'item';
  b.type = 'button';
  b.innerHTML = `<span class="n">${i + 1}</span><span><b></b><small></small></span>`;
  b.querySelector('b').textContent = m.name;
  b.querySelector('small').textContent = `${m.place.split('·').pop().trim()} · ${m.era}`;
  b.addEventListener('click', () => select(i));
  list.appendChild(b);
});

const setOn = (btn, on) => btn.classList.toggle('on', on);
function toggleRotate() { controls.autoRotate = !controls.autoRotate; setOn($('#btn-rotate'), controls.autoRotate); }
function toggleNight() {
  nightTarget = nightTarget ? 0 : 1;
  $('#btn-night').innerHTML = nightTarget ? '☀️ <span>Kun</span>' : '🌙 <span>Tun</span>';
  setOn($('#btn-night'), !!nightTarget);
}
function toggleInfo() { const off = $('#info').classList.toggle('off'); setOn($('#btn-info'), !off); }
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}
$('#btn-rotate').addEventListener('click', toggleRotate);
$('#btn-night').addEventListener('click', toggleNight);
$('#btn-info').addEventListener('click', toggleInfo);
$('#btn-full').addEventListener('click', toggleFull);
$('#info-close').addEventListener('click', toggleInfo);
$('#btn-walk').addEventListener('click', () => (walking ? stopWalk() : startWalk()));

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'v' || e.key === 'V') { walking ? stopWalk() : startWalk(); return; }
  if (walking) {   // yurish paytida faqat Kun/Tun va to'liq ekran
    if (e.key === 'n' || e.key === 'N') toggleNight();
    else if (e.key === 'f' || e.key === 'F') toggleFull();
    return;
  }
  const n = Number(e.key);
  if (n >= 1 && n <= MONUMENTS.length) select(n - 1);
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggleRotate(); }
  else if (e.key === 'n' || e.key === 'N') toggleNight();
  else if (e.key === 'i' || e.key === 'I') toggleInfo();
  else if (e.key === 'f' || e.key === 'F') toggleFull();
});

// ---------- asosiy sikl ----------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;

  night += (nightTarget - night) * Math.min(1, dt * 2.2);
  if (Math.abs(nightTarget - night) < 0.002) night = nightTarget;

  if (fly && !walking) {
    fly.t += dt / fly.dur;
    const k = ease(Math.min(1, fly.t));
    camera.position.lerpVectors(fly.from, fly.to, k);
    controls.target.lerpVectors(fly.fromT, fly.toT, k);
    if (fly.t >= 1) fly = null;
  }

  for (const c of clouds.children) {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 800) c.position.x = -800;
  }
  const glow = Math.max(night, inter);   // mash'allar kechasi va ichkarida to'liq yorqin
  const live = inInterior ? MONUMENTS[currentIdx].interior._group : current;
  if (live) for (const tick of live.userData.tickers || []) tick(t, glow);

  if (walking) { walker.update(dt); checkPortals(); }
  else controls.update();
  applyTheme(t);
  renderer.render(scene, camera);
}

// Muallif ismi va Telegram orqali «Menga yozing» tugmasi (config.js dan)
{
  if (CONTACT.name) {
    const el = $('#author');
    el.textContent = '';
    const b = document.createElement('b');
    b.textContent = CONTACT.name;
    el.append('Muallif: ', b);
    el.classList.remove('hidden');
  }
  const user = String(CONTACT.telegram || '').trim().replace(/^@/, '');
  if (/^[A-Za-z0-9_]{5,32}$/.test(user)) {
    const a = $('#contact');
    a.href = `https://t.me/${user}`;
    a.textContent = `✈️ ${CONTACT.label || 'Menga yozing'}`;
    a.classList.remove('hidden');
  }
}

// sinov va nosozliklarni tuzatish uchun
window.__obida = { walker, select, startWalk, stopWalk, get state() { return { walking, inInterior, idx: currentIdx }; } };

// ---------- boshlash ----------
if (innerWidth <= 860) toggleInfo();   // tor ekranda ma'lumot paneli sahnani to'smasin
const startId = location.hash.slice(1);
const startIdx = Math.max(0, MONUMENTS.findIndex((m) => m.id === startId));
select(startIdx, true).then(() => frame());
