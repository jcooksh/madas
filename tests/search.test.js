// Quick checks for the search engine:  node tests/search.test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const S = require("../assets/search.js");
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../data/catalog.js"), "utf8"), ctx);
const cat = ctx.window.MADAS_CATALOG;
const D = S.buildDocs(cat);
const idx = new S.Index(D.items);
const cidx = new S.Index(D.cats);

const cases = process.argv.slice(2).length ? process.argv.slice(2) : [
  "integration by parts", "intergration by prats", "integrals", "trig identities", "trigonometery",
  "fp1 c", "fp 1 paper c", "mp2 k solutions", "c3 b", "mathmeth 2 a", "laplace", "laplase transfroms",
  "diff eq", "shm", "complex nubmers", "hyperbolic", "proof by inducton", "vectors", "matrix",
  "normal distribution", "binomial", "stats", "fourier", "integrationbyparts", "partial fractions",
  "pythagoras", "percentages", "differentiation", "volume of revolution", "polar", "simultanous equations",
  "lap", "inte", "circle theorems", "answers", "m1", "projectiles", "logs", "spx", "pure", "Coming",
];
let start = Date.now();
for (const q of cases) {
  const t = Date.now();
  const r = idx.search(q), c = cidx.search(q);
  const top = r.results.slice(0, 4).map(x => `${x.doc.title}${x.doc.avail ? "" : "✗"} (${x.score.toFixed(1)})`).join(" | ");
  const ct = c.results.slice(0, 2).map(x => x.doc.title).join(", ");
  console.log(`${q.padEnd(26)} ${String(r.results.length).padStart(4)} ${String(Date.now() - t).padStart(3)}ms ${r.corrected ? "[→" + r.corrected + "] " : ""}${r.relaxed ? "[relaxed] " : ""}${top}  {${ct}}`);
}
console.log("total", Date.now() - start, "ms");
