// Self-check for the explorer's search parser (docs/index.html). Run: node check_site.js
const html = require("fs").readFileSync(__dirname + "/docs/index.html", "utf8");
const src = html.match(/function findStar[\s\S]*?\r?\n}\r?\n/)[0];
const D = { kepid: [11442793, 11442793, 10662202], kepoi_name: ["K00351.01", "K00351.02", "K00750.01"] };
const findStar = new Function("D", src + "return findStar;")(D);
const cases = {
  "K00351": 11442793, "351": 11442793, "koi-351.02": 11442793, "KIC 11442793": 11442793,
  "11442793": 11442793, "K00750.01": 10662202, "K00351.09": null, "999999": null, "hello": null,
};
for (const [q, want] of Object.entries(cases)) {
  const got = findStar(q);
  if (got !== want) { console.error(`FAIL ${q}: got ${got}, want ${want}`); process.exit(1); }
}
console.log(`findStar ok (${Object.keys(cases).length} cases)`);
