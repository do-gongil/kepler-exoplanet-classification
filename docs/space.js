// Kepler Planet Explorer — space map. Three levels: Milky Way -> Kepler field -> one star system.
// The Galaxy is an illustrative particle model; Kepler stars sit at their measured direction and
// DR25 estimated distance (see geo.js). Unit: light-year in the Galaxy scene, arbitrary in a system.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { worldPosition, SUN, LY_PER_PC, FIELD } from "./geo.js";

const $ = id => document.getElementById(id);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STATUS = { C: ["Confirmed", "#d9d2ff"], K: ["Candidate", "#c084fc"], F: ["False positive", "#5a5379"] };
const RAMP = [[0, "#5641c4"], [0.55, "#8b5cf6"], [0.8, "#d65fd0"], [1, "#ff8fd8"]].map(([t, c]) => [t, new THREE.Color(c)]);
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
  $("loadMsg").innerHTML = 'This map needs WebGL, which your browser could not start. The <a href="explorer.html">charts view</a> shows the same data.';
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
const pointMaterials = [];

// Soft round points sized in world units; sub-pixel points fade instead of popping.
// fadeNear (world units): points closer than this to the camera fade out, so the model Galaxy never smothers the view
function pointMaterial(additive, minPx = 1.2, maxPx = 48, fadeNear = 0) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 1 }, uMin: { value: minPx }, uMax: { value: maxPx }, uFadeNear: { value: fadeNear } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
      uniform float uScale, uMin, uMax, uFadeNear;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float px = aSize * uScale / -mv.z;
        vAlpha = aAlpha * clamp(px / uMin, 0.15, 1.0);
        if (uFadeNear > 0.0) vAlpha *= smoothstep(uFadeNear * 0.35, uFadeNear, -mv.z);
        gl_PointSize = clamp(px, uMin, uMax);
        vColor = aColor;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5 || vAlpha <= 0.0) discard;
        gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.05, d));
      }`,
    transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  pointMaterials.push(m);
  return m;
}
function pointCloud(pos, col, size, alpha, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
  return new THREE.Points(g, material);
}

// ---------- the Milky Way (illustrative model) ----------
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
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
  resize();  // the new material needs the pixel scale too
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
function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,0.55)");
  r.addColorStop(0.45, "rgba(164,143,255,0.22)"); r.addColorStop(1, "rgba(124,92,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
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

function goGalaxy(ms = 1800) {
  leaveSystem();
  level = "galaxy"; const p = PRESET.galaxy(); setLimits(p.min, p.max); flyTo(p.pos, p.target, ms); renderPanel();
}
function goField(ms = 1800) {
  leaveSystem();
  level = "field"; const p = PRESET.field(); setLimits(p.min, p.max); flyTo(p.pos, p.target, ms); renderPanel();
}
function leaveSystem() {
  if (scene === systemScene) { scene = galaxyScene; fadeIn(); history.replaceState(null, "", location.pathname + location.search); }
}
function fadeIn() {
  if (reduceMotion) return;
  canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
}
function openSystem(kepid, { fly = true } = {}) {
  const star = starByKepid.get(kepid);
  if (!star) return;
  const enter = () => {
    buildSystem(star);
    scene = systemScene; level = "system";
    setLimits(4, 160);
    const d = Math.max(16, system.rOut * 1.9);
    flyTo(new THREE.Vector3(0, d * 0.45, d), new THREE.Vector3(0, 0, 0), 0);
    fadeIn(); renderPanel();
    history.replaceState(null, "", "#kic=" + kepid);
  };
  if (fly && star.pos && scene === galaxyScene) {
    // dive: swing in close to the star, then cross into its system
    const from = camera.position.clone().sub(star.pos).normalize();
    flyTo(star.pos.clone().addScaledVector(from, 40), star.pos.clone(), 1500, enter);
  } else enter();
}

// ---------- panel ----------
const counts = { C: 0, K: 0, F: 0 };
function renderPanel() {
  for (const b of document.querySelectorAll(".crumbs button")) b.toggleAttribute("aria-current", false);
  const cur = document.querySelector(`.crumbs button[data-level="${level}"]`);
  cur.setAttribute("aria-current", "step");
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
      <button class="primary" type="button" id="goField">Fly to the Kepler field →</button>
      <p class="note" style="margin-top:16px">The Galaxy's arms and bar are a model drawn from published shapes. The Kepler stars are real: each sits at its measured direction and estimated distance (NASA DR25, median error about ±22%).</p>`;
    $("goField").onclick = () => goField();
  } else if (level === "field") {
    $("pTitle").textContent = "The Kepler field";
    $("pSub").textContent = `${stars.filter(s => s.visible).length.toLocaleString("en")} of ${stars.length.toLocaleString("en")} stars shown`;
    body.innerHTML = `
      <p>Each dot is a star where Kepler saw something dim regularly, as if a planet passed in front of it. <strong>Click a star</strong> to visit its planets.</p>
      ${[["C", "Confirmed planets", "background:var(--confirmed)", ""], ["K", "Candidates", "", "diamond"], ["F", "False positives", "background:var(--false-pos)", ""]].map(([k, name, st, cls]) =>
        `<button class="layer" type="button" data-k="${k}" aria-pressed="${show[k]}"><span class="swatch ${cls}" style="${st}"></span><span class="name">${name}</span><span class="count">${counts[k].toLocaleString("en")}</span><span class="switch"></span></button>`).join("")}
      <div class="threshold">
        <label for="pMin"><span>Hide candidates below</span><output id="pOut">${pct(pMin)}</output></label>
        <input type="range" id="pMin" min="0" max="1" step="0.05" value="${pMin}">
        <div class="scale"><span>Unlike known planets</span><span>Like known planets</span></div>
      </div>
      <p class="note">Candidate colour is this project's model estimate of how closely each one resembles confirmed planets. It is a guess, not a discovery. A star takes the colour of its most planet-like object.</p>`;
    for (const b of body.querySelectorAll(".layer")) b.onclick = () => { show[b.dataset.k] = !show[b.dataset.k]; b.setAttribute("aria-pressed", show[b.dataset.k]); restyleStars(); updateFieldSub(); };
    $("pMin").oninput = e => { pMin = +e.target.value; $("pOut").value = pct(pMin); restyleStars(); updateFieldSub(); };
  } else {
    const s = system.star, r0 = s.rows[0], teff = D.koi_steff[r0], ps = system.planets, hasGuess = ps.some(q => q.p != null);
    $("pTitle").textContent = `Star KIC ${s.kepid}`;
    $("pSub").textContent = `${ps.length} object${ps.length > 1 ? "s" : ""} · ${teff ? teff.toLocaleString("en") + " K surface" : "temperature unknown"}`;
    body.innerHTML = `
      <p><strong>${s.ly != null ? `About ${fmtLy(s.ly)} light-years from Earth` : "Distance unknown"}</strong>${s.ly != null ? ` (± ${fmtLy(D.dist_err_pc[r0] * LY_PER_PC)})` : ""} · RA ${D.ra[r0].toFixed(2)}°, Dec +${D.dec[r0].toFixed(2)}°, in the Cygnus–Lyra field.</p>
      <div class="rows"><table>
        <tr><th>Object</th><th>Orbit (days)</th><th>Radius</th>${hasGuess ? "<th>Model guess</th>" : ""}</tr>
        ${ps.map(q => `<tr><td class="status" style="--c:${STATUS[q.d][1]}" title="${STATUS[q.d][0]}">${D.kepoi_name[q.i]}<span class="sr">, ${STATUS[q.d][0]}</span></td><td>${q.P.toFixed(2)}</td><td>${q.R.toFixed(2)}× Earth</td>${hasGuess ? `<td>${q.p != null ? pct(q.p) : "–"}</td>` : ""}</tr>`).join("")}
      </table></div>
      <p class="note">Orbits are circles at their real period ratios; the innermost takes 6 seconds. Distances from the star and sizes are compressed to fit, not to scale.</p>
      <button class="ghost" type="button" id="backField">← Back to the Kepler field</button>`;
    $("backField").onclick = () => goField(0);
  }
}
const updateFieldSub = () => { $("pSub").textContent = `${stars.filter(s => s.visible).length.toLocaleString("en")} of ${stars.length.toLocaleString("en")} stars shown`; };
for (const b of document.querySelectorAll(".crumbs button")) b.onclick = () => {
  if (b.dataset.level === "galaxy") goGalaxy(); else if (b.dataset.level === "field") goField(level === "system" ? 0 : 1800);
};
addEventListener("keydown", e => {
  if (e.key !== "Escape" || e.target.matches("input")) return;
  if (level === "system") goField(0); else if (level === "field") goGalaxy();
});

// ---------- hover and click ----------
const tip = $("tip"), v = new THREE.Vector3();
let hovered = null, downAt = null;
function screenOf(p) { v.copy(p).project(camera); return v.z < 1 ? [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] : null; }
function pickStar(x, y) {
  let best = null, bestD = 14;
  for (const s of stars) {
    if (!s.visible) continue;
    const sp = screenOf(s.pos); if (!sp) continue;
    const d = Math.hypot(sp[0] - x, sp[1] - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickPlanet(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(system.planets.map(q => q.mesh))[0]?.object.userData.q ?? null;
}
canvas.addEventListener("pointermove", e => {
  if (tween || e.buttons) { tip.hidden = true; return; }
  let html = null;
  if (level === "system") {
    const q = pickPlanet(e.clientX, e.clientY);
    if (q) html = `<b>${D.kepoi_name[q.i]}</b> <span>${STATUS[q.d][0]}${q.p != null ? ` · resembles known planets: ${pct(q.p)}` : ""}</span><br><span>Orbit ${q.P.toFixed(2)} days · ${q.R.toFixed(2)}× Earth</span>`;
    hovered = null;
  } else {
    hovered = pickStar(e.clientX, e.clientY);
    if (hovered) {
      const b = bestVisible(hovered);
      html = `<b>KIC ${hovered.kepid}</b> <span>· ${hovered.rows.length} object${hovered.rows.length > 1 ? "s" : ""} · ${STATUS[b.d][0].toLowerCase()}${b.d === "K" ? ` ${pct(b.p)}` : ""}</span><br><span>≈ ${fmtLy(hovered.ly)} light-years from Earth · click to visit</span>`;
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
  const s = level !== "system" && pickStar(e.clientX, e.clientY);
  if (!s) return;
  tip.hidden = true;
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
  leaveSystem();
  if (level === "galaxy") { level = "field"; const p = PRESET.field(); setLimits(p.min, p.max); flyTo(p.pos, p.target, 0); }
  openSystem(id);
};

// ---------- labels, resize, loop ----------
const labels = [
  [$("lblSun"), sunPos, () => level !== "system"],
  [$("lblGC"), V([0, 5200, 0]), () => level === "galaxy"],  // above the bright core so it stays readable
  [$("lblField"), sunPos.clone().addScaledVector(fieldDir, 9000), () => level === "galaxy"],
];
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  // centre the scene in the space the panel leaves free: left of it on desktop, above it on phones
  if (innerWidth <= 860) camera.setViewOffset(innerWidth, innerHeight, 0, Math.round(innerHeight * 0.24), innerWidth, innerHeight);
  else camera.setViewOffset(innerWidth, innerHeight, 202, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
  const scale = innerHeight * renderer.getPixelRatio() / 2 / Math.tan(camera.fov * Math.PI / 360);
  for (const m of pointMaterials) m.uniforms.uScale.value = scale;
}
addEventListener("resize", resize);
resize();

function frame(t) {
  requestAnimationFrame(frame);
  if (tween) {
    const k = Math.min(1, (t - tween.start) / tween.ms), e = ease(Math.max(0, k));
    camera.position.lerpVectors(tween.p0, tween.p1, e);
    controls.target.lerpVectors(tween.t0, tween.t1, e);
    if (k >= 1) { const done = tween.done; tween = null; controls.enabled = true; done?.(); }
  }
  controls.update();
  const dist = camera.position.distanceTo(controls.target);
  camera.near = Math.max(0.05, dist / 2000); camera.far = Math.max(2000, dist * 40 + 500000); camera.updateProjectionMatrix();
  if (system && scene === systemScene) placePlanets(t);
  for (const [el, p, when] of labels) {
    const sp = when() && screenOf(p);
    el.hidden = !sp;
    if (sp) { el.style.left = sp[0] + "px"; el.style.top = sp[1] + "px"; }
  }
  renderer.render(scene, camera);
}

// ---------- start ----------
fetch("data.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  D = d;
  for (const k of "CKF") counts[k] = D.koi_disposition.filter(x => x === k).length;
  buildStars();
  const m = location.hash.match(/kic=(\d+)/);
  if (m && starByKepid.has(+m[1])) { level = "field"; const p = PRESET.field(); setLimits(p.min, p.max); flyTo(p.pos, p.target, 0); openSystem(+m[1], { fly: false }); }
  else goGalaxy(0);
  $("loading").classList.add("done");
  requestAnimationFrame(frame);
}).catch(() => { $("loadMsg").textContent = "Could not load data.json. Reload the page to try again."; });
