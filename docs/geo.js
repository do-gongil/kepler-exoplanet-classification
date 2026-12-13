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
