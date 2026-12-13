// Self-check for docs/geo.js. Run: node check_geo.mjs
import { galacticLB, worldPosition, SUN, PLANETS, planetEcliptic, J2000, jd, eclipticUnit } from "./docs/geo.js";
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const fail = m => { console.error("FAIL " + m); process.exit(1); };
const checks = [
  // Kepler field centre is published at l ≈ 76.3°, b ≈ +13.5°
  ["Kepler field", galacticLB(290.67, 44.5), [76.3, 13.5], 0.3],
  // Galactic Centre (Sgr A*): RA 266.405°, Dec −28.936° -> l ≈ 359.94°, b ≈ −0.05°
  ["Sgr A*", galacticLB(266.405, -28.936).map((v, i) => i === 0 && v > 180 ? v - 360 : v), [-0.06, -0.05], 0.1],
  // North Galactic Pole: RA 192.8595°, Dec 27.1283° -> b = 90°
  ["NGP latitude", [galacticLB(192.8595, 27.1283)[1]], [90], 0.01],
];
for (const [name, got, want, tol] of checks) if (!got.every((g, i) => near(g, want[i], tol))) fail(`${name}: ${got} vs ${want}`);
const gc = worldPosition(266.405, -28.936, 26700);
if (!(Math.hypot(gc[0], gc[2]) < 60)) fail(`GC position ${gc}`);

// Earth–Moon barycentre at J2000 (JPL Horizons): x ≈ −0.1771, y ≈ +0.9672 AU (heliocentric ecliptic)
const earth = planetEcliptic(PLANETS[2], J2000);
if (!(near(earth[0], -0.1771, 0.003) && near(earth[1], 0.9672, 0.003))) fail(`Earth J2000 ${earth}`);
// Every planet stays within perihelion..aphelion on an arbitrary date
for (const p of PLANETS) {
  const r = Math.hypot(...planetEcliptic(p, jd(new Date("2026-12-13T00:00:00Z"))));
  if (!(r > p[1] * (1 - p[2]) - 0.01 && r < p[1] * (1 + p[2]) + 0.01)) fail(`${p[0]} r=${r}`);
}
// Ecliptic north pole (RA 270°, Dec 66.56°) maps to +z
if (!near(eclipticUnit(270, 66.5607)[2], 1, 1e-4)) fail("ecliptic pole");
console.log("geo ok:", galacticLB(290.67, 44.5).map(v => v.toFixed(2)).join("°, ") + "°", "| Earth J2000", earth.slice(0, 2).map(v => v.toFixed(4)).join(", "));
