// Coordinates for the space map. Pure functions, no DOM; checked by `node check_geo.mjs`.
// World frame (three.js, y-up), unit = light-year:
//   origin = Galactic Centre, +x = from the Sun toward the Galactic Centre,
//   +y = North Galactic Pole, -z = direction of Galactic rotation (l = 90°).
export const R0_LY = 26700;     // Sun–Galactic Centre distance
export const Z_SUN_LY = 65;     // Sun's height above the Galactic plane
export const SUN = [-R0_LY, Z_SUN_LY, 0];
export const LY_PER_PC = 3.26156;
export const FIELD = { ra: 290.67, dec: 44.5 };  // centre of the Kepler field

// J2000 equatorial -> Galactic rotation (rows give Galactic x, y, z)
const M = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.4448296300, 0.7469822445],
  [-0.8676661490, -0.1980763734, 0.4559837762],
];
const RAD = Math.PI / 180;

/** Heliocentric Galactic unit vector [toward GC, toward l=90°, toward NGP]. */
export function galacticUnit(raDeg, decDeg) {
  const a = raDeg * RAD, d = decDeg * RAD;
  const e = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  return M.map(r => r[0] * e[0] + r[1] * e[1] + r[2] * e[2]);
}

/** Galactic longitude and latitude in degrees. */
export function galacticLB(raDeg, decDeg) {
  const [x, y, z] = galacticUnit(raDeg, decDeg);
  const l = (Math.atan2(y, x) / RAD + 360) % 360;
  return [l, Math.asin(z) / RAD];
}

/** World position (three.js frame) of a star at (ra, dec) and distance in light-years. */
export function worldPosition(raDeg, decDeg, distLy) {
  const [gx, gy, gz] = galacticUnit(raDeg, decDeg);
  return [SUN[0] + gx * distLy, SUN[1] + gz * distLy, SUN[2] - gy * distLy];
}

// ---------- Solar System (unit: AU, heliocentric ecliptic J2000) ----------
// NASA JPL "Approximate Positions of the Planets", Table 1 (E. M. Standish), valid 1800–2050.
// Each row: [a, e, I, L, long. perihelion, long. node] at J2000, then the same six rates per Julian century.
export const PLANETS = [
  ["Mercury", 0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081, 2439.7],
  ["Venus", 0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418, 6051.8],
  ["Earth", 1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0, 6371.0],
  ["Mars", 1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343, 3389.5],
  ["Jupiter", 5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106, 69911],
  ["Saturn", 9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794, 58232],
  ["Uranus", 19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589, 25362],
  ["Neptune", 30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664, 24622],
  ["Pluto", 39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482, 1188.3],
];
export const J2000 = 2451545.0;
export const jd = date => date.getTime() / 86400000 + 2440587.5;

function elementsAt(p, t) {  // t: Julian centuries from J2000
  const [, a, e, I, L, w, N, da, de, dI, dL, dw, dN] = p;
  return { a: a + da * t, e: e + de * t, I: (I + dI * t) * RAD, L: (L + dL * t) * RAD, w: (w + dw * t) * RAD, N: (N + dN * t) * RAD };
}
function orbitPoint({ a, e, I, w, N }, E) {
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), om = w - N;
  const cw = Math.cos(om), sw = Math.sin(om), cN = Math.cos(N), sN = Math.sin(N), cI = Math.cos(I), sI = Math.sin(I);
  return [
    (cw * cN - sw * sN * cI) * xp + (-sw * cN - cw * sN * cI) * yp,
    (cw * sN + sw * cN * cI) * xp + (-sw * sN + cw * cN * cI) * yp,
    sw * sI * xp + cw * sI * yp,
  ];
}
/** Heliocentric ecliptic [x, y, z] in AU of planet row p at Julian date d. */
export function planetEcliptic(p, d) {
  const el = elementsAt(p, (d - J2000) / 36525);
  let M = (el.L - el.w) % (2 * Math.PI);
  if (M > Math.PI) M -= 2 * Math.PI; if (M < -Math.PI) M += 2 * Math.PI;
  let E = M + el.e * Math.sin(M);
  for (let k = 0; k < 8; k++) E -= (E - el.e * Math.sin(E) - M) / (1 - el.e * Math.cos(E));
  return orbitPoint(el, E);
}
/** n points around planet p's orbit (ecliptic AU) for date d. */
export function orbitPath(p, d, n = 256) {
  const el = elementsAt(p, (d - J2000) / 36525);
  return Array.from({ length: n + 1 }, (_, k) => orbitPoint(el, k / n * 2 * Math.PI));
}
/** Ecliptic [x, y, z] -> three.js (y-up) for the Solar System scene. */
export const eclToScene = ([x, y, z]) => [x, z, -y];
/** Unit vector toward (ra, dec) in ecliptic coordinates. */
export function eclipticUnit(raDeg, decDeg) {
  const a = raDeg * RAD, d = decDeg * RAD, eps = 23.4392911 * RAD;
  const x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  return [x, Math.cos(eps) * y + Math.sin(eps) * z, -Math.sin(eps) * y + Math.cos(eps) * z];
}
export const AU_PER_LY = 63241.077;
