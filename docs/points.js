// Shared drawing helpers for the space map: soft round points sized in world units, glow textures.
import * as THREE from "three";

/** Candidate colour by model score (0 → 1); the map and the charts both use it. */
export const CAND_SCALE = [[0, "#5641c4"], [0.55, "#8b5cf6"], [0.8, "#d65fd0"], [1, "#ff8fd8"]];

const materials = [];
let pixelScale = 1;
/** Pixels per world unit at distance 1; every point material (existing and future) follows it. */
export function setPointScale(scale) {
  pixelScale = scale;
  for (const m of materials) m.uniforms.uScale.value = scale;
}

export function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Sub-pixel points fade instead of popping; fadeNear (world units) fades points close to the camera
// so a dense cloud never smothers the view from inside it.
export function pointMaterial(additive, minPx = 1.2, maxPx = 48, fadeNear = 0) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: pixelScale }, uMin: { value: minPx }, uMax: { value: maxPx }, uFadeNear: { value: fadeNear } },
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
  materials.push(m);
  return m;
}

export function pointCloud(pos, col, size, alpha, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
  return new THREE.Points(g, material);
}

function radialTexture(stops) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [t, col] of stops) r.addColorStop(t, col);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
/** Star glow: white core fading through violet. */
export const glowTexture = () => radialTexture([[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,0.55)"], [0.45, "rgba(164,143,255,0.22)"], [1, "rgba(124,92,255,0)"]]);
/** Solid disc with a soft rim, for planets drawn at a fixed screen size. */
export const discTexture = () => radialTexture([[0, "rgba(255,255,255,1)"], [0.62, "rgba(255,255,255,1)"], [0.8, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]);
