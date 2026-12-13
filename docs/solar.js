// The Solar System out to the Oort cloud. Unit: AU, ecliptic plane = scene xz-plane.
// Orbits and positions are real (JPL approximate elements, geo.js); planet dots are drawn at a
// fixed screen size because at true scale even Jupiter would be far below one pixel.
import * as THREE from "three";
import { PLANETS, planetEcliptic, orbitPath, eclToScene, eclipticUnit, FIELD } from "./geo.js";
import { pointMaterial, pointCloud, mulberry32, glowTexture, discTexture } from "./points.js";

export const BODY_COLOR = {
  Mercury: "#bdb3cc", Venus: "#f3dfb8", Earth: "#8fd3ff", Mars: "#ff9a76", Jupiter: "#e9cda4",
  Saturn: "#f1dfae", Uranus: "#a9e7e5", Neptune: "#8aa4ff", Pluto: "#d9c5b2",
};
const S = a => new THREE.Vector3(...eclToScene(a));

function label(text, sub) {
  const el = document.createElement("div");
  el.className = "label";
  el.textContent = text;
  if (sub) { const s = document.createElement("small"); s.textContent = sub; el.append(s); }
  el.hidden = true;
  document.body.append(el);
  return el;
}

// Belts and clouds as particle shells. r(rand) gives a radius in AU, flat is the vertical spread.
function belt(n, seed, r, flat, size, alpha, color) {
  const rand = mulberry32(seed), gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n);
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const rr = r(rand);
    if (flat == null) {  // isotropic shell
      const g = [gauss(), gauss(), gauss()], len = Math.hypot(...g) || 1;
      pos.set(g.map(v => v / len * rr), i * 3);
    } else {
      const th = rand() * 2 * Math.PI;
      pos.set([rr * Math.cos(th), gauss() * rr * flat, rr * Math.sin(th)], i * 3);
    }
    col.set([c.r, c.g, c.b], i * 3); sz[i] = size * (0.6 + rand() * 0.8); al[i] = alpha * (0.5 + rand() * 0.5);
  }
  return pointCloud(pos, col, sz, al, pointMaterial(true, 1.0, 4));
}
const ring = (radius, color, opacity) => new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(Array.from({ length: 256 }, (_, k) => new THREE.Vector3(Math.cos(k / 128 * Math.PI) * radius, 0, Math.sin(k / 128 * Math.PI) * radius))),
  new THREE.LineBasicMaterial({ color, transparent: true, opacity }));

export function createSolar() {
  const scene = new THREE.Scene(), labels = [];
  const add = (el, pos, opts = {}) => labels.push({ el, pos: typeof pos === "function" ? pos : () => pos, ...opts });

  // the Sun: a fixed-size core plus a glow
  const sun = new THREE.Group();
  sun.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff1dc, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: false })));
  sun.children[0].scale.setScalar(0.085);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTexture(), color: 0xfff6e6, sizeAttenuation: false, depthWrite: false }));
  core.scale.setScalar(0.013);
  sun.add(core);
  scene.add(sun);
  add(label("Sun"), new THREE.Vector3(), { sun: true });

  // planets and their orbits
  const disc = discTexture();
  const bodies = PLANETS.map(p => {
    const name = p[0], color = new THREE.Color(BODY_COLOR[name]);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc, color, sizeAttenuation: false, depthWrite: false }));
    sprite.scale.setScalar(0.0052 + 0.0016 * Math.log2(p[13] / 1000 + 1));
    scene.add(sprite);
    const body = { name, row: p, sprite, orbit: null, label: label(name) };
    add(body.label, () => sprite.position, { body });
    return body;
  });
  let orbitJD = null;
  function drawOrbits(d) {
    for (const b of bodies) {
      if (b.orbit) { scene.remove(b.orbit); b.orbit.geometry.dispose(); }
      const mat = b.name === "Pluto"
        ? new THREE.LineDashedMaterial({ color: BODY_COLOR[b.name], transparent: true, opacity: 0.35, dashSize: 1.2, gapSize: 0.9 })
        : new THREE.LineBasicMaterial({ color: BODY_COLOR[b.name], transparent: true, opacity: 0.3 });
      b.orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPath(b.row, d).map(S)), mat);
      if (b.name === "Pluto") b.orbit.computeLineDistances();
      scene.add(b.orbit);
    }
    orbitJD = d;
  }

  // the main asteroid belt, the Kuiper belt, the heliopause and the Oort cloud
  scene.add(belt(5000, 21, rand => 2.1 + rand() * 1.2, 0.08, 0.012, 0.55, "#a99dc9"));
  add(label("Asteroid belt", "2.1–3.3 AU"), S([0, -2.75, 0]), { minPx: 70 });
  scene.add(belt(7000, 22, rand => (rand() < 0.6 ? 42 + rand() * 5 : 30 + rand() * 20), 0.07, 0.25, 0.5, "#8f9fd9"));
  add(label("Kuiper belt", "30–50 AU · Pluto lives here"), S([-44, 0, 0]), { minPx: 70 });
  scene.add(ring(120, 0x7c5cff, 0.35));
  add(label("Heliopause", "~120 AU · the Sun's wind gives way to interstellar space"), new THREE.Vector3(0, 0, 120), { minPx: 70 });
  scene.add(belt(9000, 23, rand => 2000 * Math.pow(10, rand()), 0.3, 160, 0.75, "#9c8cf0"));
  add(label("Inner Oort cloud", "~2,000–20,000 AU"), new THREE.Vector3(-9000, 0, 0), { minPx: 60 });
  scene.add(belt(16000, 24, rand => 20000 + rand() * 80000, null, 900, 0.7, "#c9bfff"));
  add(label("Outer Oort cloud", "out to ~100,000 AU · about 1.6 light-years"), new THREE.Vector3(0, 95000, 0), { minPx: 60 });

  // where Kepler looked: a line from the Sun toward Cygnus–Lyra
  const keplerDir = S(eclipticUnit(FIELD.ra, FIELD.dec)).normalize();
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), keplerDir.clone().multiplyScalar(250000)]),
    new THREE.LineBasicMaterial({ color: 0xa48fff, transparent: true, opacity: 0.55 }));
  scene.add(line);
  add(label("Toward the Kepler field", "Cygnus–Lyra · its stars are thousands of light-years away"), null, { kepler: true });

  function setDate(d) {
    for (const b of bodies) b.sprite.position.copy(S(planetEcliptic(b.row, d)));
    if (orbitJD == null || Math.abs(d - orbitJD) > 3652) drawOrbits(d);  // elements drift slowly; redraw each decade
  }
  return { scene, bodies, labels, keplerDir, setDate };
}
