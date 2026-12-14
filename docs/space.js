// Kepler Planet Explorer — space map. Three levels: Milky Way -> Kepler field -> one star system.
// The Galaxy is an illustrative particle model; Kepler stars sit at their measured direction and
// DR25 estimated distance (see geo.js). Unit: light-year in the Galaxy scene, arbitrary in a system.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { worldPosition, SUN, LY_PER_PC, FIELD, jd, AU_PER_LY } from "./geo.js";
import { pointMaterial, pointCloud, mulberry32, setPointScale, glowTexture, CAND_SCALE } from "./points.js";
import { createSolar } from "./solar.js";
import { createCharts } from "./charts.js";

const $ = id => document.getElementById(id);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STATUS = { C: ["Confirmed", "#d9d2ff"], K: ["Candidate", "#c084fc"], F: ["False positive", "#5a5379"] };
const RAMP = CAND_SCALE.map(([t, c]) => [t, new THREE.Color(c)]);
const candColor = p => {
  for (let i = 1; i < RAMP.length; i++) if (p <= RAMP[i][0]) {
    const [t0, c0] = RAMP[i - 1], [t1, c1] = RAMP[i];
    return c0.clone().lerp(c1, (p - t0) / (t1 - t0));
  }
  return RAMP[RAMP.length - 1][1].clone();
};
const pct = p => Math.round(p * 100) + "%";
const fmtLy = v => (v >= 1000 ? Math.round(v / 10) * 10 : Math.round(v)).toLocaleString("en");
const V = (a) => new THREE.Vector3(...a);

// ---------- renderer, camera, controls ----------
const canvas = $("stage");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  $("loadMsg").innerHTML = 'This map needs WebGL, which your browser could not start. Try another browser, or turn on hardware acceleration.';
  throw new Error("WebGL unavailable");
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x030014, 1);
const camera = new THREE.PerspectiveCamera(50, 1, 1, 1e6);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.zoomSpeed = 1.2;

const galaxyScene = new THREE.Scene();
const systemScene = new THREE.Scene();
let scene = galaxyScene;
// ---------- the Milky Way (illustrative model) ----------
function makeGalaxy(n) {
  const rand = mulberry32(7), gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  const warm = new THREE.Color("#ffd9b0"), arm = new THREE.Color("#d9d2ff"), dust = new THREE.Color("#7c5cff"), hii = new THREE.Color("#ff8fd8");
  const k = 1 / Math.tan(12.5 * Math.PI / 180);           // pitch angle of the log spirals
  const phase = 4.632;                                       // puts the Sun midway between two major arms
  const bar = 27 * Math.PI / 180;                            // bar tilt to the Sun–centre line
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const u = rand();
    let x, y, z, s = 140, a = 0.5;
    if (u < 0.14) {                                          // bulge
      x = gauss() * 3200; y = gauss() * 1300; z = gauss() * 3200; c.copy(warm); a = 0.55;
    } else if (u < 0.26) {                                   // bar, ~32,000 ly long
      const t = gauss() * 7000, w = gauss() * 1600;
      x = t * Math.cos(bar) - w * Math.sin(bar); z = t * Math.sin(bar) + w * Math.cos(bar); y = gauss() * 500;
      c.copy(warm).lerp(arm, 0.25);
    } else if (u < 0.8) {                                    // four trailing arms (+ the local Orion spur)
      const spur = rand() < 0.06;
      // redraw instead of clamping: a clamped radius fixes the arm angle too, piling points into a radial streak
      let r = spur ? 23500 + rand() * 7000 : Infinity;
      while (r > 52000) r = 3800 + -Math.log(rand() + 1e-9) * 12000;
      const theta = spur ? Math.PI + (r - 26700) / 26700 * 0.9 - 0.06 : phase + Math.floor(rand() * 4) * Math.PI / 2 - k * Math.log(r / 4000);
      const off = gauss() * (500 + 0.05 * r);
      x = (r + off) * Math.cos(theta); z = (r + off) * Math.sin(theta); y = gauss() * 230;
      const h = rand();
      c.copy(arm).lerp(dust, Math.min(1, Math.abs(off) / 2500) * 0.8);
      if (h < 0.035) { c.copy(hii); s = 220; a = 0.8; }
      a *= 0.9;
    } else {                                                 // diffuse thin disk
      const r = -Math.log(rand() + 1e-9) * 11000, th = rand() * 2 * Math.PI;
      x = r * Math.cos(th); z = r * Math.sin(th); y = gauss() * 400; c.copy(arm).lerp(dust, 0.5); a = 0.3;
    }
    pos.set([x, y, z], i * 3); col.set([c.r, c.g, c.b], i * 3); size[i] = s * (0.6 + rand() * 0.8); alpha[i] = a;
  }
  return pointCloud(pos, col, size, alpha, pointMaterial(true, 1.0, 5, 7000));
}
galaxyScene.add(makeGalaxy(110000));

// faint background stars around everything
function skyShell(n, radius, seed) {
  const rand = mulberry32(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(0.85), size = new Float32Array(n), alpha = new Float32Array(n);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  for (let i = 0; i < n; i++) {
    // normalised Gaussian vector: uniform on the sphere without the pole streaks a (u, θ) draw left here
    const g = [gauss(), gauss(), gauss()], len = Math.hypot(...g) || 1;
    pos.set(g.map(c => c / len * radius), i * 3);
    size[i] = radius * 0.0025 * (0.5 + rand()); alpha[i] = 0.15 + rand() * 0.35;
  }
  return pointCloud(pos, col, size, alpha, pointMaterial(true, 1.0));
}
galaxyScene.add(skyShell(3000, 400000, 3));

// the Sun and the Kepler field's line of sight
const sunPos = V(SUN);
const fieldDir = V(worldPosition(FIELD.ra, FIELD.dec, 1)).sub(sunPos).normalize();
{
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SUN), 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array([1, 0.93, 0.8]), 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array([90]), 1));
  g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array([1]), 1));
  galaxyScene.add(new THREE.Points(g, pointMaterial(true, 4)));
  const L = 16000, cone = new THREE.ConeGeometry(Math.tan(7 * Math.PI / 180) * L, L, 64, 1, true);
  cone.translate(0, -L / 2, 0);                              // apex at the Sun, opening along -y
  const mesh = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), fieldDir);
  mesh.position.copy(sunPos);
  galaxyScene.add(mesh);
}

// ---------- Kepler stars ----------
let D, stars = [], starByKepid = new Map(), keplerPoints, totalStars = 0;
const show = { C: true, K: true, F: true };
let pMin = 0;

function buildStars() {
  const byKepid = new Map();
  D.kepid.forEach((id, i) => { if (!byKepid.has(id)) byKepid.set(id, []); byKepid.get(id).push(i); });
  for (const [kepid, rows] of byKepid) {
    const r0 = rows[0], ly = D.dist_pc[r0] != null ? D.dist_pc[r0] * LY_PER_PC : null;
    const star = { kepid, rows, ly, pos: ly != null ? V(worldPosition(D.ra[r0], D.dec[r0], ly)) : null };
    starByKepid.set(kepid, star);
    if (star.pos) stars.push(star);
  }
  totalStars = byKepid.size;
  const n = stars.length, pos = new Float32Array(n * 3);
  stars.forEach((s, i) => pos.set(s.pos.toArray(), i * 3));
  keplerPoints = pointCloud(pos, new Float32Array(n * 3), new Float32Array(n).fill(20), new Float32Array(n), pointMaterial(false, 1.6, 14));
  keplerPoints.renderOrder = 2;
  galaxyScene.add(keplerPoints);
  restyleStars();
}

// colour each star by its "best" visible object: confirmed > candidate (highest p) > false positive
function bestVisible(star) {
  let best = null;
  for (const i of star.rows) {
    const d = D.koi_disposition[i], p = D.p_confirmed_like[i] ?? 0;
    if (!show[d] || (d === "K" && p < pMin)) continue;
    const rank = d === "C" ? 3 : d === "K" ? 1 + p : 0;
    if (!best || rank > best.rank) best = { d, p, rank };
  }
  return best;
}
function restyleStars() {
  const col = keplerPoints.geometry.getAttribute("aColor"), al = keplerPoints.geometry.getAttribute("aAlpha");
  let visible = 0;
  stars.forEach((s, i) => {
    const b = bestVisible(s);
    s.visible = !!b;
    if (!b) { al.setX(i, 0); return; }
    visible++;
    const c = b.d === "K" ? candColor(b.p) : new THREE.Color(STATUS[b.d][1]);
    col.setXYZ(i, c.r, c.g, c.b);
    al.setX(i, b.d === "F" ? 0.55 : b.d === "K" ? 0.6 + 0.4 * b.p : 0.95);
  });
  col.needsUpdate = al.needsUpdate = true;
  return visible;
}

// ---------- one star system ----------
let system = null;
function starTint(t) {
  if (!t) return "#fff4e8";
  if (t < 3700) return "#ffb27a"; if (t < 5200) return "#ffd6a0"; if (t < 6000) return "#fff1dc";
  if (t < 7500) return "#f6f3ff"; return "#d4dcff";
}
const GLOW = glowTexture();
systemScene.add(skyShell(1500, 900, 11));
systemScene.add(new THREE.AmbientLight(0x6b5bb0, 0.35));

function buildSystem(star) {
  if (system) { systemScene.remove(system.group); system.group.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
  const group = new THREE.Group(), r0 = star.rows[0], tint = new THREE.Color(starTint(D.koi_steff[r0]));
  group.add(new THREE.Mesh(new THREE.SphereGeometry(1.4, 48, 32), new THREE.MeshBasicMaterial({ color: tint })));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: tint, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(13);
  group.add(glow);
  const light = new THREE.PointLight(tint, 3, 0, 0);
  group.add(light);
  const planets = star.rows.map(i => ({
    i, P: D.koi_period[i], R: D.koi_prad[i], d: D.koi_disposition[i], p: D.p_confirmed_like[i],
    a: D.koi_sma[i] ?? Math.cbrt((D.koi_period[i] / 365.25) ** 2),
  })).sort((x, y) => x.P - y.P);
  const aMax = Math.max(...planets.map(q => q.a)), pIn = planets[0].P;
  planets.forEach((q, n) => {
    q.r = 3.2 + 20 * Math.sqrt(q.a / aMax);                  // compressed so close-in orbits stay visible
    q.phase = n * 2.1;
    q.omega = 2 * Math.PI / 6 * (pIn / q.P);                 // innermost orbit: one lap in 6 s, the rest at real ratios
    const ring = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, k) => new THREE.Vector3(Math.cos(k / 64 * Math.PI) * q.r, 0, Math.sin(k / 64 * Math.PI) * q.r))),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 }));
    group.add(ring);
    const color = q.d === "K" ? candColor(q.p ?? 0) : new THREE.Color(STATUS[q.d][1]);
    q.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16 + 0.11 * Math.sqrt(Math.min(q.R, 20)), 32, 16),
      new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: q.d === "F" ? 0.05 : 0.18 }));
    q.mesh.userData.q = q;
    group.add(q.mesh);
  });
  systemScene.add(group);
  system = { star, group, planets, rOut: planets[planets.length - 1].r };
  placePlanets(0);
}
function placePlanets(t) {
  for (const q of system.planets) {
    const ang = (reduceMotion ? 0 : t / 1000 * q.omega) + q.phase;
    q.mesh.position.set(Math.cos(ang) * q.r, 0, Math.sin(ang) * q.r);
  }
}

// ---------- the Solar System ----------
const solar = createSolar();
const RATES = [[0, "Pause"], [1, "Day/s"], [7, "Week/s"], [30, "Month/s"], [365, "Year/s"]];
// the Solar System spans 1 AU to 100,000 AU: jump between scales instead of scrolling through five decades
const SCALES = [["Inner planets", 4], ["Giants", 48], ["Kuiper belt", 170], ["Heliopause", 520], ["Oort cloud", 270000]];
const SCALE_DIR = new THREE.Vector3(0.18, 0.55, 0.82).normalize();
const JD_MIN = jd(new Date("1800-01-01")), JD_MAX = jd(new Date("2050-12-31"));
let simJD = jd(new Date()), rate = reduceMotion ? 0 : 7, focusBody = null, lastFocusPos = new THREE.Vector3();
solar.setDate(simJD);
const SOLAR_HOME = { pos: new THREE.Vector3(3, 10, 16), target: new THREE.Vector3(0, 0, 0) };
function setRate(r) {
  rate = r;
  for (const o of document.querySelectorAll("[data-rate]")) o.setAttribute("aria-pressed", +o.dataset.rate === r);
}
const fmtDate = d => new Date((d - 2440587.5) * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const lightTime = au => { const s = au * 499.005; return s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`; };

// ---------- levels and camera flights ----------
let level = "galaxy", tween = null;
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function flyTo(pos, target, ms, done) {
  if (reduceMotion || !ms) { camera.position.copy(pos); controls.target.copy(target); controls.update(); done?.(); return; }
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, start: performance.now(), ms, done };
  controls.enabled = false;
}
const PRESET = {
  galaxy: () => ({ pos: V([-62000, 52000, 46000]), target: V([-4000, 0, 0]), min: 3000, max: 260000 }),
  field: () => {
    const side = new THREE.Vector3().crossVectors(fieldDir, new THREE.Vector3(0, 1, 0)).normalize();
    const target = sunPos.clone().addScaledVector(fieldDir, 2400);   // where most Kepler stars are
    return { pos: sunPos.clone().addScaledVector(fieldDir, -300).addScaledVector(side, 2700).add(new THREE.Vector3(0, 900, 0)), target, min: 150, max: 90000 };
  },
};
function setLimits(min, max) { controls.minDistance = min; controls.maxDistance = max; }
function setScene(s) {
  if (scene === s) return;
  controls.zoomSpeed = 1.2;
  scene = s; focusBody = null;
  if (!reduceMotion) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
  if (s !== systemScene && location.hash.startsWith("#kic=")) history.replaceState(null, "", location.pathname + location.search);
}
function placeField() {  // jump straight into the Kepler field view
  setScene(galaxyScene); level = "field";
  const p = PRESET.field(); setLimits(p.min, p.max); flyTo(p.pos, p.target, 0);
}

function goGalaxy(ms = 1800) {
  if (scene !== galaxyScene) {  // leaving the Sun behind: start near it, then pull back
    setScene(galaxyScene);
    flyTo(sunPos.clone().add(new THREE.Vector3(-400, 300, 400)), sunPos.clone(), 0);
  }
  level = "galaxy"; const p = PRESET.galaxy(); setLimits(p.min, p.max); flyTo(p.pos, p.target, ms); renderPanel();
}
function goSolar(ms = 1800) {
  const arrive = () => {
    setScene(solar.scene); level = "solar"; setLimits(0.3, 400000); controls.zoomSpeed = 2.4;
    flyTo(new THREE.Vector3(0, 120000, 260000), new THREE.Vector3(), 0);    // arrive from beyond the Oort cloud
    flyTo(SOLAR_HOME.pos.clone(), SOLAR_HOME.target.clone(), ms ? 2600 : 0);
    renderPanel();
  };
  if (ms && scene === galaxyScene) {
    const from = camera.position.clone().sub(sunPos).normalize();
    flyTo(sunPos.clone().addScaledVector(from, 60), sunPos.clone(), 1400, arrive);
  } else arrive();
}
function goField(ms = 1800) {
  if (scene === solar.scene && ms) {
    // head out along Kepler's line of sight, past the Oort cloud, then cross into the Galaxy scene
    focusBody = null;
    flyTo(solar.keplerDir.clone().multiplyScalar(240000), solar.keplerDir.clone().multiplyScalar(600000), 1600, () => {
      setScene(galaxyScene);
      flyTo(sunPos.clone().addScaledVector(fieldDir, -40).add(new THREE.Vector3(0, 15, 0)), sunPos.clone().addScaledVector(fieldDir, 400), 0);
      level = "field"; const p = PRESET.field(); setLimits(p.min, p.max); flyTo(p.pos, p.target, 1800); renderPanel();
    });
    return;
  }
  if (scene !== galaxyScene) { placeField(); renderPanel(); return; }
  level = "field"; const p = PRESET.field(); setLimits(p.min, p.max); flyTo(p.pos, p.target, ms); renderPanel();
}
function openSystem(kepid, { fly = true } = {}) {
  const star = starByKepid.get(kepid);
  if (!star) return;
  if (scene !== galaxyScene) { placeField(); fly = fly && !!star.pos; }
  const enter = () => {
    buildSystem(star);
    setScene(systemScene); level = "system";
    setLimits(4, 160);
    const d = Math.max(16, system.rOut * 1.9);
    flyTo(new THREE.Vector3(0, d * 0.45, d), new THREE.Vector3(0, 0, 0), 0);
    renderPanel(); charts.redraw();
    history.replaceState(null, "", "#kic=" + kepid);
  };
  if (fly && star.pos) {
    const from = camera.position.clone().sub(star.pos).normalize();
    flyTo(star.pos.clone().addScaledVector(from, 40), star.pos.clone(), 1500, enter);
  } else enter();
}

// ---------- panel ----------
const counts = { C: 0, K: 0, F: 0 };
const filters = { show, get pMin() { return pMin; } };
function renderPanel() {
  for (const b of document.querySelectorAll(".crumbs button")) b.removeAttribute("aria-current");
  document.querySelector(`.crumbs button[data-level="${level}"]`).setAttribute("aria-current", "step");
  $("crumbSystem").disabled = level !== "system";
  $("crumbSystem").textContent = level === "system" ? `KIC ${system.star.kepid}` : "Star system";
  const body = $("pBody");
  if (level === "galaxy") {
    const ds = stars.map(s => s.ly).sort((a, b) => a - b);
    $("pTitle").textContent = "The Milky Way";
    $("pSub").textContent = "Seen from outside · an illustrative model";
    body.innerHTML = `
      <p>For four years NASA's Kepler telescope stared at one patch of sky between the constellations Cygnus and Lyra. The <strong>violet cone</strong> leaving the Sun is the slice of our Galaxy it watched.</p>
      <dl class="facts">
        <dt>Objects Kepler flagged</dt><dd>${D.kepid.length.toLocaleString("en")} around ${totalStars.toLocaleString("en")} stars</dd>
        <dt>Placed by distance</dt><dd>${stars.length.toLocaleString("en")} stars</dd>
        <dt>Median distance</dt><dd>${fmtLy(ds[ds.length >> 1])} light-years</dd>
        <dt>Field centre</dt><dd>Galactic l 76.3°, b +13.5°</dd>
        <dt>Sun to Galactic Centre</dt><dd>26,700 light-years</dd>
      </dl>
      <div class="actions"><button class="primary" type="button" id="goSolar">Enter the Solar System →</button><button class="ghost" type="button" id="skipField">Skip to the Kepler field</button></div>
      <p class="note" style="margin-top:16px">The Galaxy's arms and bar are a model drawn from published shapes. The Kepler stars are real: each sits at its measured direction and estimated distance (NASA DR25, median error about ±22%).</p>`;
    $("goSolar").onclick = () => goSolar();
    $("skipField").onclick = () => goField();
  } else if (level === "solar") {
    $("pTitle").textContent = "The Solar System";
    $("pSub").textContent = fmtDate(simJD);
    body.innerHTML = `
      <div class="views rates" role="group" aria-label="Time speed">
        ${RATES.map(([r, name]) => `<button type="button" data-rate="${r}" aria-pressed="${r === rate}">${name}</button>`).join("")}
      </div>
      <button class="ghost now" type="button" id="now">Back to today</button>
      <p class="group-label">Jump to a scale</p>
      <div class="views scales" role="group" aria-label="Zoom to">
        ${SCALES.map(([name, d]) => `<button type="button" data-d="${d}" aria-pressed="false">${name}</button>`).join("")}
      </div>
      <dl class="facts">
        <dt>Earth to Sun</dt><dd>1 AU · light takes 8 min 19 s</dd>
        <dt>Neptune</dt><dd>30 AU · 4.2 light-hours</dd>
        <dt>Heliopause</dt><dd>~120 AU · Voyager 1 crossed in 2012</dd>
        <dt>Oort cloud</dt><dd>~2,000–100,000 AU · up to 1.6 ly</dd>
        <dt>Typical Kepler star</dt><dd>${fmtLy(2770)} ly ≈ ${Math.round(2770 * AU_PER_LY / 1e6)} million AU</dd>
      </dl>
      <p>The violet line points at the Kepler field. Even the outer Oort cloud is less than a thousandth of the way to a typical Kepler star.</p>
      <div class="actions"><button class="primary" type="button" id="goField">Continue to the Kepler field →</button></div>
      <p class="note" style="margin-top:16px">Orbits and positions are real (NASA JPL approximate elements, good for 1800–2050); planet dots are enlarged so they can be seen. The Oort cloud has never been observed directly: its size is inferred from long-period comets, so it is drawn as a model. Click a planet to follow it.</p>`;
    for (const b of body.querySelectorAll("[data-rate]")) b.onclick = () => setRate(+b.dataset.rate);
    for (const b of body.querySelectorAll("[data-d]")) b.onclick = () => {
      focusBody = null;
      flyTo(SCALE_DIR.clone().multiplyScalar(+b.dataset.d), new THREE.Vector3(), 1600);
    };
    $("now").onclick = () => { simJD = jd(new Date()); solar.setDate(simJD); $("pSub").textContent = fmtDate(simJD); };
    $("goField").onclick = () => goField();
  } else if (level === "field") {
    $("pTitle").textContent = "The Kepler field";
    updateFieldSub();
    body.innerHTML = `
      <p>Each dot is a star where Kepler saw something dim regularly, as if a planet passed in front of it. <strong>Click a star</strong> to visit its planets, or open <strong>Charts</strong> to see them as plots.</p>
      ${[["C", "Confirmed planets", "background:var(--confirmed)", ""], ["K", "Candidates", "", "diamond"], ["F", "False positives", "background:var(--false-pos)", ""]].map(([k, name, st, cls]) =>
        `<button class="layer" type="button" data-k="${k}" aria-pressed="${show[k]}"><span class="swatch ${cls}" style="${st}"></span><span class="name">${name}</span><span class="count">${counts[k].toLocaleString("en")}</span><span class="switch"></span></button>`).join("")}
      <div class="threshold">
        <label for="pMin"><span>Hide candidates below</span><output id="pOut">${pct(pMin)}</output></label>
        <input type="range" id="pMin" min="0" max="1" step="0.05" value="${pMin}">
        <div class="scale"><span>Unlike known planets</span><span>Like known planets</span></div>
      </div>
      <p class="note">Candidate colour is this project's model estimate of how closely each one resembles confirmed planets. It is a guess, not a discovery. A star takes the colour of its most planet-like object.</p>
      ${preview ? previewCard(preview.star) : ""}`;
    if (preview) {
      $("visit3d").onclick = () => { const id = preview.star.kepid; closeCharts(); openSystem(id); };
      const card = $("previewCard"); body.scrollTop = card.offsetTop - 12;
    }
    for (const b of body.querySelectorAll(".layer")) b.onclick = () => { show[b.dataset.k] = !show[b.dataset.k]; b.setAttribute("aria-pressed", show[b.dataset.k]); filtersChanged(); };
    $("pMin").oninput = e => { pMin = +e.target.value; $("pOut").value = pct(pMin); filtersChanged(); };
  } else {
    const s = system.star, r0 = s.rows[0], teff = D.koi_steff[r0], ps = system.planets;
    $("pTitle").textContent = `Star KIC ${s.kepid}`;
    $("pSub").textContent = `${ps.length} object${ps.length > 1 ? "s" : ""} · ${teff ? teff.toLocaleString("en") + " K surface" : "temperature unknown"}`;
    body.innerHTML = `
      <p>${whereLine(s)}</p>
      ${planetTable(ps)}
      <p class="note">Orbits are circles at their real period ratios; the innermost takes 6 seconds. Distances from the star and sizes are compressed to fit, not to scale.</p>
      <button class="ghost" type="button" id="backField">← Back to the Kepler field</button>`;
    $("backField").onclick = () => goField(0);
  }
}
// shared by the 3D system panel and the charts selection card
function whereLine(s) {
  const r0 = s.rows[0];
  return `<strong>${s.ly != null ? `About ${fmtLy(s.ly)} light-years from Earth` : "Distance unknown"}</strong>${s.ly != null ? ` (± ${fmtLy(D.dist_err_pc[r0] * LY_PER_PC)})` : ""} · RA ${D.ra[r0].toFixed(2)}°, Dec +${D.dec[r0].toFixed(2)}°, in the Cygnus–Lyra field.`;
}
function planetTable(ps) {
  const hasGuess = ps.some(q => q.p != null);
  return `<div class="rows"><table>
    <tr><th>Object</th><th>Orbit (d)</th><th>Radius</th>${hasGuess ? "<th>Model guess</th>" : ""}</tr>
    ${ps.map(q => `<tr><td class="status" style="--c:${STATUS[q.d][1]}" title="${STATUS[q.d][0]}">${D.kepoi_name[q.i]}<span class="sr">, ${STATUS[q.d][0]}</span></td><td>${q.P.toFixed(2)}</td><td title="${q.R.toFixed(2)} times Earth's radius">${q.R.toFixed(2)} R⊕</td>${hasGuess ? `<td>${q.p != null ? pct(q.p) : "–"}</td>` : ""}</tr>`).join("")}
  </table></div>`;
}
const planetsOf = star => star.rows.map(i => ({
  i, P: D.koi_period[i], R: D.koi_prad[i], d: D.koi_disposition[i], p: D.p_confirmed_like[i],
  a: D.koi_sma[i] ?? Math.cbrt((D.koi_period[i] / 365.25) ** 2),
})).sort((x, y) => x.P - y.P);
function previewCard(star) {
  const teff = D.koi_steff[star.rows[0]];
  return `<section class="card" id="previewCard" aria-label="Selected star">
    <h3>Star KIC ${star.kepid}</h3>
    <p class="sub">${star.rows.length} object${star.rows.length > 1 ? "s" : ""} · ${teff ? teff.toLocaleString("en") + " K surface" : "temperature unknown"}</p>
    <canvas id="orbitPreview" aria-label="Animated orbits of the selected star system"></canvas>
    <p>${whereLine(star)}</p>
    ${planetTable(preview.planets)}
    <button class="primary" type="button" id="visit3d">Visit in 3D →</button>
  </section>`;
}

// ---------- charts selection: a 2D orbit preview drawn in the panel ----------
let preview = null;
function selectFromChart(kepid) {
  const star = starByKepid.get(kepid);
  if (!star) return;
  if (level !== "field") placeField();
  preview = { star, planets: planetsOf(star), t0: performance.now() };
  $("charts").classList.add("has-sel");
  renderPanel(); charts.redraw();
}
function drawPreview(t) {
  const cv = preview && document.getElementById("orbitPreview");
  if (!cv || !cv.clientWidth) return;
  const W = Math.round(cv.clientWidth * devicePixelRatio), H = Math.round(W * 10 / 16);
  if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext("2d"), c = W / 2, cy = H / 2, u = H / 250, ps = preview.planets;
  g.clearRect(0, 0, W, H);
  const halo = g.createRadialGradient(c, cy, 0, c, cy, 130 * u);
  halo.addColorStop(0, "rgba(164,143,255,0.42)"); halo.addColorStop(0.35, "rgba(124,92,255,0.16)"); halo.addColorStop(1, "rgba(124,92,255,0)");
  g.fillStyle = halo; g.fillRect(0, 0, W, H);
  const core = g.createRadialGradient(c, cy, 0, c, cy, 20 * u);
  core.addColorStop(0, "#ffffff"); core.addColorStop(0.45, starTint(D.koi_steff[preview.star.rows[0]])); core.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = core; g.beginPath(); g.arc(c, cy, 20 * u, 0, 7); g.fill();
  const open = reduceMotion ? 1 : 1 - Math.pow(2, -10 * Math.min(1, Math.max(0, t - preview.t0) / 1100));
  const aMax = Math.max(...ps.map(q => q.a)), pIn = ps[0].P;
  ps.forEach((q, n) => {
    const r = (30 + 76 * Math.sqrt(q.a / aMax)) * u * open;   // compressed so close-in orbits stay visible
    g.strokeStyle = "rgba(255,255,255,0.09)"; g.lineWidth = u; g.beginPath(); g.arc(c, cy, r, 0, 7); g.stroke();
    const ang = (reduceMotion ? 0 : (t / 4000) * 2 * Math.PI * (pIn / q.P)) - Math.PI / 2 + n * 2.1;
    const col = q.d === "K" ? "#" + candColor(q.p ?? 0).getHexString() : STATUS[q.d][1];
    g.shadowColor = col; g.shadowBlur = q.d === "F" ? 0 : 10 * u;
    g.fillStyle = col; g.beginPath(); g.arc(c + r * Math.cos(ang), cy + r * Math.sin(ang), (2.5 + 1.8 * Math.sqrt(Math.min(q.R, 20))) * u, 0, 7); g.fill();
    g.shadowBlur = 0;
  });
}

function filtersChanged() { restyleStars(); updateFieldSub(); charts.redraw(); }
function updateFieldSub() { if (level === "field") $("pSub").textContent = `${stars.filter(s => s.visible).length.toLocaleString("en")} of ${stars.length.toLocaleString("en")} stars shown`; }
for (const b of document.querySelectorAll(".crumbs button")) b.onclick = () => {
  const l = b.dataset.level;
  if (l === "galaxy") goGalaxy(); else if (l === "solar") goSolar(scene === galaxyScene ? 1800 : 0); else if (l === "field") goField(level === "solar" ? 1800 : level === "system" ? 0 : 1800);
};
addEventListener("keydown", e => {
  if (e.key !== "Escape" || e.target.matches("input")) return;
  if (charts.open) { closeCharts(); return; }
  if (level === "system") goField(0); else if (level === "field") goSolar(0); else if (level === "solar") goGalaxy();
});

// ---------- charts (shared filters; picking a dot shows that star in the panel) ----------
let charts = { open: false, redraw() {}, show() {}, hide() {} };
const chartsBtn = $("chartsBtn");
function openCharts() {
  if (level === "galaxy" || level === "solar") { placeField(); renderPanel(); }
  charts.show(); chartsBtn.setAttribute("aria-pressed", "true"); tip.hidden = true;
}
function closeCharts() {
  charts.hide(); chartsBtn.setAttribute("aria-pressed", "false");
  $("charts").classList.remove("has-sel");
  if (preview) { preview = null; if (level === "field") renderPanel(); }
}
chartsBtn.onclick = () => charts.open ? closeCharts() : openCharts();
$("chartsClose").onclick = closeCharts;

// ---------- hover and click ----------
const tip = $("tip"), v = new THREE.Vector3();
let downAt = null;
function screenOf(p) { v.copy(p).project(camera); return v.z < 1 ? [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] : null; }
function nearest(items, posOf, x, y, max = 14) {
  let best = null, bestD = max;
  for (const it of items) {
    const sp = screenOf(posOf(it)); if (!sp) continue;
    const d = Math.hypot(sp[0] - x, sp[1] - y);
    if (d < bestD) { bestD = d; best = it; }
  }
  return best;
}
const pickStar = (x, y) => nearest(stars.filter(s => s.visible), s => s.pos, x, y);
const pickBody = (x, y) => nearest(solar.bodies, b => b.sprite.position, x, y);
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickPlanet(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(system.planets.map(q => q.mesh))[0]?.object.userData.q ?? null;
}
const earthPos = () => solar.bodies[2].sprite.position;
canvas.addEventListener("pointermove", e => {
  if (tween || e.buttons) { tip.hidden = true; return; }
  let html = null;
  if (level === "system") {
    const q = pickPlanet(e.clientX, e.clientY);
    if (q) html = `<b>${D.kepoi_name[q.i]}</b> <span>${STATUS[q.d][0]}${q.p != null ? ` · resembles known planets: ${pct(q.p)}` : ""}</span><br><span>Orbit ${q.P.toFixed(2)} days · ${q.R.toFixed(2)}× Earth</span>`;
  } else if (level === "solar") {
    const b = pickBody(e.clientX, e.clientY);
    if (b) {
      const r = b.sprite.position.length(), fromEarth = b.sprite.position.distanceTo(earthPos());
      html = `<b>${b.name}</b> <span>· ${r.toFixed(2)} AU from the Sun</span><br><span>Sunlight takes ${lightTime(r)}${b.name === "Earth" ? "" : ` · ${fromEarth.toFixed(2)} AU from Earth`} · click to follow</span>`;
    }
  } else {
    const s = pickStar(e.clientX, e.clientY);
    if (s) {
      const b = bestVisible(s);
      html = `<b>KIC ${s.kepid}</b> <span>· ${s.rows.length} object${s.rows.length > 1 ? "s" : ""} · ${STATUS[b.d][0].toLowerCase()}${b.d === "K" ? ` ${pct(b.p)}` : ""}</span><br><span>≈ ${fmtLy(s.ly)} light-years from Earth · click to visit</span>`;
    }
  }
  canvas.classList.toggle("pointing", !!html);
  tip.hidden = !html;
  if (html) { tip.innerHTML = html; tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px"; }
});
canvas.addEventListener("pointerleave", () => { tip.hidden = true; });
canvas.addEventListener("pointerdown", e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener("click", e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5 || tween) return;
  tip.hidden = true;
  if (level === "solar") {
    const b = pickBody(e.clientX, e.clientY);
    if (!b) return;
    const p = b.sprite.position, d = Math.max(0.6, p.length() * 0.18);
    focusBody = null;
    flyTo(p.clone().add(new THREE.Vector3(0, d * 0.5, d)), p.clone(), 1400, () => { focusBody = b; lastFocusPos.copy(b.sprite.position); });
    return;
  }
  const s = level !== "system" && pickStar(e.clientX, e.clientY);
  if (!s) return;
  if (level === "galaxy") goField(); else openSystem(s.kepid);
});

// ---------- search ----------
const findEl = $("find"), findMsg = $("findMsg");
findEl.onsubmit = e => {
  e.preventDefault();
  const q = $("q").value.trim();
  if (!q || !D) return;
  const id = findStar(q, D);
  findEl.toggleAttribute("data-error", !id);
  findMsg.textContent = id ? "" : `Nothing matches “${q}”. Try a KOI number like K00351 or a star number like 11442793.`;
  if (!id) return;
  if (charts.open) closeCharts();
  if (level === "galaxy" || level === "solar") placeField();
  openSystem(id);
};

// ---------- labels, resize, loop ----------
const galaxyLabels = [
  { el: $("lblSun"), pos: () => sunPos, when: () => level === "galaxy" || level === "field" },
  { el: $("lblGC"), pos: () => GC_LABEL, when: () => level === "galaxy" },
  { el: $("lblField"), pos: () => FIELD_LABEL, when: () => level === "galaxy" },
];
const GC_LABEL = V([0, 5200, 0]);  // above the bright core so it stays readable
const FIELD_LABEL = sunPos.clone().addScaledVector(fieldDir, 9000);
const kv = new THREE.Vector3();
function placeLabels() {
  for (const l of galaxyLabels) {
    const sp = l.when() && screenOf(l.pos());
    l.el.hidden = !sp;
    if (sp) { l.el.style.left = sp[0] + "px"; l.el.style.top = sp[1] + "px"; }
  }
  const inSolar = level === "solar" && !tween;
  const sunSp = inSolar && screenOf(new THREE.Vector3());
  const big = Math.min(innerWidth, innerHeight) * 0.6;
  for (const l of solar.labels) {
    let sp = null;
    if (inSolar && sunSp) {
      const p = l.kepler ? kv.copy(solar.keplerDir).multiplyScalar(camera.position.length() * 0.5) : l.pos();
      sp = screenOf(p);
      if (sp && !l.sun && !l.kepler) {
        const r = Math.hypot(sp[0] - sunSp[0], sp[1] - sunSp[1]);
        if (l.body ? r < 24 : r < (l.minPx ?? 0) || r > big * 2.2) sp = null;   // too crowded near the Sun, or far off
      }
      if (sp && (sp[0] < -50 || sp[0] > innerWidth + 50 || sp[1] < -20 || sp[1] > innerHeight + 20)) sp = null;
    }
    l.el.hidden = !sp;
    if (sp) { l.el.style.left = sp[0] + "px"; l.el.style.top = sp[1] + "px"; }
  }
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  // centre the scene in the space the panel leaves free: left of it on desktop, above it on phones
  if (innerWidth <= 860) camera.setViewOffset(innerWidth, innerHeight, 0, Math.round(innerHeight * 0.24), innerWidth, innerHeight);
  else camera.setViewOffset(innerWidth, innerHeight, 202, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
  setPointScale(innerHeight * renderer.getPixelRatio() / 2 / Math.tan(camera.fov * Math.PI / 360));
}
addEventListener("resize", resize);
resize();

let lastT = performance.now(), lastDateText = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
  if (tween) {
    const k = Math.min(1, Math.max(0, t - tween.start) / tween.ms), e = ease(k);
    camera.position.lerpVectors(tween.p0, tween.p1, e);
    controls.target.lerpVectors(tween.t0, tween.t1, e);
    if (k >= 1) { const done = tween.done; tween = null; controls.enabled = true; done?.(); }
  }
  if (scene === solar.scene) {
    simJD += rate * dt;
    if (simJD < JD_MIN || simJD > JD_MAX) { simJD = Math.min(JD_MAX, Math.max(JD_MIN, simJD)); setRate(0); }  // JPL elements hold for 1800–2050 only
    solar.setDate(simJD);
    if (focusBody && !tween) {  // follow the planet as it moves
      const p = focusBody.sprite.position;
      camera.position.add(kv.subVectors(p, lastFocusPos)); controls.target.copy(p); lastFocusPos.copy(p);
    }
    if (level === "solar" && t - lastDateText > 250) { $("pSub").textContent = fmtDate(simJD); lastDateText = t; }
  }
  controls.update();
  const dist = camera.position.distanceTo(controls.target);
  camera.near = Math.max(1e-4, dist / 2000); camera.far = Math.max(2000, dist * 40 + 500000); camera.updateProjectionMatrix();
  if (system && scene === systemScene) placePlanets(t);
  placeLabels();
  drawPreview(t);
  renderer.render(scene, camera);
}

// ---------- start ----------
fetch("data.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  D = d;
  for (const k of "CKF") counts[k] = D.koi_disposition.filter(x => x === k).length;
  buildStars();
  charts = createCharts({ D, STATUS, filters, onPick: selectFromChart, selectedRows: () => preview ? preview.star.rows : level === "system" ? system.star.rows : [] });
  const m = location.hash.match(/kic=(\d+)/);
  if (m && starByKepid.has(+m[1])) openSystem(+m[1], { fly: false });
  else if (location.hash === "#solar") goSolar(0);
  else if (location.hash === "#charts") { openCharts(); }
  else goGalaxy(0);
  $("loading").classList.add("done");
  requestAnimationFrame(frame);
}).catch(err => { console.error(err); $("loadMsg").textContent = "Could not load the map data. Reload the page to try again."; });
