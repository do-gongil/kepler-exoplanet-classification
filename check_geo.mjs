// Self-check for docs/geo.js. Run: node check_geo.mjs
import { galacticLB, worldPosition, SUN } from "./docs/geo.js";
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const checks = [
  // Kepler field centre is published at l ≈ 76.3°, b ≈ +13.5°
  ["Kepler field", galacticLB(290.67, 44.5), [76.3, 13.5], 0.3],
  // Galactic Centre (Sgr A*): RA 266.405°, Dec −28.936° -> l ≈ 359.94°, b ≈ −0.05°
  ["Sgr A*", galacticLB(266.405, -28.936).map((v, i) => i === 0 && v > 180 ? v - 360 : v), [-0.06, -0.05], 0.1],
  // North Galactic Pole: RA 192.8595°, Dec 27.1283° -> b = 90°
  ["NGP latitude", [galacticLB(192.8595, 27.1283)[1]], [90], 0.01],
];
for (const [name, got, want, tol] of checks)
  if (!got.every((g, i) => near(g, want[i], tol))) { console.error(`FAIL ${name}: ${got} vs ${want}`); process.exit(1); }
// A star 26,700 ly toward the Galactic Centre lands on the origin (up to the Sun's height)
const gc = worldPosition(266.405, -28.936, 26700);
if (!(Math.hypot(gc[0], gc[2]) < 60)) { console.error(`FAIL GC position ${gc}`); process.exit(1); }
console.log("geo ok:", galacticLB(290.67, 44.5).map(v => v.toFixed(2)).join("°, ") + "°", "| Sun", SUN.join(", "));
