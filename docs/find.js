// Search parser for the space map (index.html); also loaded by check_site.js in Node.
// Accepts "K00351", "351", "KOI-351.01", "KIC 11442793" or "11442793"; returns a kepid or null.
// D is the column-oriented data.json object. Self-check: node check_site.js
function findStar(q, D) {
  const s = q.toUpperCase().replace(/^(KOI|KIC)[-\s]*/, "");
  if (/^\d{6,}$/.test(s)) return D.kepid.includes(+s) ? +s : null;
  const m = s.match(/^K?0*(\d{1,5})(\.\d{2})?$/);
  if (!m) return null;
  const name = "K" + m[1].padStart(5, "0");
  const i = D.kepoi_name.findIndex(n => m[2] ? n === name + m[2] : n.startsWith(name + "."));
  return i >= 0 ? D.kepid[i] : null;
}
if (typeof module !== "undefined") module.exports = { findStar };
