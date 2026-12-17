/* MadAs Finder search engine.
 *
 * A small, dependency-free fuzzy search tuned for the MadAsMaths catalogue:
 *  - matches as you type (the last word is treated as a prefix)
 *  - tolerates spelling mistakes (Damerau-Levenshtein, scaled to word length)
 *  - understands plurals / word forms ("integrals" -> integration)
 *  - knows common maths abbreviations ("trig", "diff eq", "stats", "shm")
 *  - understands paper shortcuts ("fp1 c", "mp2 paper k solutions", "c 3 b")
 */
(function (root) {
  "use strict";

  // Words that carry no meaning for this catalogue.
  var STOP = new Set(("the of and an to in for by with on or at from into using is are be how what " +
    "pdf pdfs file files download madasmaths madas maths math mathematics doc docs me my all").split(" "));

  // query word -> extra index words it should also match
  var SYN = {
    trig: "trigonometry trigonometric", trigo: "trigonometry trigonometric", sohcahtoa: "trigonometry trigonometric",
    stats: "statistics statistical", stat: "statistics statistical",
    prob: "probability", probs: "probability",
    diff: "differentiation differential", differentiate: "differentiation", derivative: "differentiation",
    derivatives: "differentiation", dydx: "differentiation", deriv: "differentiation",
    integral: "integration integrals", integrals: "integration integrals", integrate: "integration",
    integrating: "integration", antiderivative: "integration",
    de: "differential odes pdes", des: "differential odes pdes", diffeq: "differential odes", diffeqs: "differential odes",
    ode: "odes differential", pde: "pdes", eq: "equations", eqs: "equations", eqn: "equations", eqns: "equations",
    log: "logarithms", logs: "logarithms", ln: "logarithms", logarithm: "logarithms",
    exp: "exponentials exponential", exponent: "indices powers", exponents: "indices powers",
    simult: "simultaneous", sim: "simultaneous",
    quad: "quadratics quadratic", quadratic: "quadratics",
    vec: "vectors vector", vecs: "vectors",
    matrix: "matrices", mat: "matrices",
    imaginary: "complex", argand: "complex", de_moivre: "complex",
    coord: "coordinates coordinate", coords: "coordinates",
    calc: "calculus", mech: "mechanics", mechs: "mechanics",
    pure: "mp1 mp2 syn pure", applied: "mms mechanics statistics",
    further: "further fp1 fp2 fp3 fp4 synf", fm: "further", furthermaths: "further", fmaths: "further",
    fp: "fp1 fp2 fp3 fp4", fs: "fs1 fs2", core: "c1 c2 c3 c4",
    alevel: "level", aslevel: "as", gcses: "gcse", igcse: "gcse",
    uni: "undergraduate university degree advanced", university: "undergraduate degree advanced",
    undergrad: "undergraduate university degree advanced", degree: "undergraduate university advanced",
    answers: "solutions", answer: "solutions", ms: "marks", markscheme: "marks", worked: "solutions",
    solution: "solutions", mark: "marks", scheme: "marks",
    sinh: "hyperbolic", cosh: "hyperbolic", tanh: "hyperbolic",
    shm: "harmonic", suvat: "kinematics", newton: "dynamics", newtons: "dynamics", force: "dynamics resultants",
    forces: "dynamics resultants", friction: "dynamics equilibrium", momentum: "collisions impulse",
    com: "centre", center: "centre", gaussian: "normal", pmcc: "correlation", chi: "goodness contingency",
    hyperbola: "conic", parabola: "conic", ellipse: "conic", conics: "conic",
    abs: "modulus", absolute: "modulus", pythag: "pythagoras pythagorean",
    percent: "percentages percentage", percentage: "percentages", percents: "percentages",
    ppt: "slides powerpoint", powerpoint: "slides", presentation: "slides", lesson: "lesson",
    past: "paper", exam: "exam paper", exams: "exam paper", test: "paper", tests: "paper",
    revision: "practice", practise: "practice",
    mathmeth: "mm1 mm2 mm3 mm4 methods", methods: "methods"
  };

  // Paper series codes (as typed) -> category id
  var SERIES = {
    mp1: "mp1", mp2: "mp2", syn: "syn", synf: "synf", mms: "mms",
    fp1: "fp1", fp2: "fp2", fp3: "fp3", fp4: "fp4", fs1: "fs1", fs2: "fs2", fm1: "fm1", fm2: "fm2",
    c1: "c1", c2: "c2", c3: "c3", c4: "c4", sp: "sp", spx: "spx", m456: "m456",
    mm1: "mm1", mm2: "mm2", mm3: "mm3", mm4: "mm4",
    mathmeth1: "mm1", mathmeth2: "mm2", mathmeth3: "mm3", mathmeth4: "mm4"
  };

  function normalize(s) {
    return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ").replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function words(s) { var n = normalize(s); return n ? n.split(" ") : []; }

  function stem(w) {
    if (w.length <= 3) return w;
    if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + "y";
    if (/(ch|sh|x|z|ss)es$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }
  var SUFFIXES = ["isations", "izations", "isation", "ization", "ations", "ation", "ically", "ical", "ions",
    "ion", "ing", "ity", "ive", "ics", "ic", "al", "ed", "es", "y", "e"];
  function stem2(w) {
    w = stem(w);
    for (var i = 0; i < SUFFIXES.length; i++) {
      var s = SUFFIXES[i];
      if (w.length - s.length >= 4 && w.slice(-s.length) === s) return w.slice(0, -s.length);
    }
    return w;
  }

  // Optimal-string-alignment distance with an early exit once it exceeds max.
  function osa(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var prev2 = null, prev = new Array(lb + 1), cur = new Array(lb + 1), j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (var i = 1; i <= la; i++) {
      cur[0] = i;
      var rowMin = cur[0];
      for (j = 1; j <= lb; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      var t = prev2 || new Array(lb + 1);
      prev2 = prev; prev = cur; cur = t;
    }
    return prev[lb];
  }
  function maxEdits(len) { return len <= 3 ? 0 : len <= 5 ? 1 : len <= 8 ? 2 : 3; }

  /* ------------------------------------------------------------------ index */
  function Index(docs) {
    // docs: [{fields: [[text, weight], ...], ...anything}]
    this.docs = docs;
    this.post = new Map();   // token -> Map(docIdx -> weight)
    this.df = new Map();
    var self = this;
    docs.forEach(function (d, i) {
      d.fields.forEach(function (f) {
        words(f[0]).forEach(function (w) {
          var m = self.post.get(w);
          if (!m) { m = new Map(); self.post.set(w, m); }
          if (!(m.get(i) >= f[1])) m.set(i, f[1]);
        });
      });
      d._title = normalize(d.title);
      d._compact = d._title.replace(/ /g, "");
      d._titleWords = new Set(d._title.split(" "));
    });
    this.vocab = Array.from(this.post.keys());
    this.s1 = new Map(); this.s2 = new Map();
    this.vocab.forEach(function (v) {
      self.df.set(v, self.post.get(v).size);
      var a = stem(v), b = stem2(v);
      (self.s1.get(a) || self.s1.set(a, []).get(a)).push(v);
      (self.s2.get(b) || self.s2.set(b, []).get(b)).push(v);
    });
  }

  // All vocab words a query word could mean, each with a 0..1 confidence.
  Index.prototype.expand = function (q, isLast) {
    var out = new Map(), self = this;
    function add(v, s, kind) { var o = out.get(v); if (!o || o.s < s) out.set(v, { s: s, kind: kind }); }
    if (this.post.has(q)) add(q, 1, "exact");
    (this.s1.get(stem(q)) || []).forEach(function (v) { add(v, 0.95, "stem"); });
    if (q.length >= 4) (this.s2.get(stem2(q)) || []).forEach(function (v) { add(v, 0.88, "stem"); });
    var syn = SYN[q] || SYN[stem(q)];
    if (syn) syn.split(" ").forEach(function (t) {
      if (self.post.has(t)) add(t, 0.92, "syn");
      (self.s1.get(stem(t)) || []).forEach(function (v) { add(v, 0.9, "syn"); });
    });
    var me = maxEdits(q.length), mp = q.length <= 6 ? 1 : 2;
    for (var i = 0; i < this.vocab.length; i++) {
      var v = this.vocab[i];
      if (v === q) continue;
      if (v.length > q.length && v.lastIndexOf(q, 0) === 0) {
        if (q.length >= 2 || isLast) add(v, q.length === 1 ? 0.5 : 0.78 + 0.17 * q.length / v.length, "prefix");
        continue;
      }
      if (q.length >= 4 && v.indexOf(q) > 0) add(v, 0.6, "sub");
      if (me && Math.abs(v.length - q.length) <= me) {
        var d = osa(q, v, me);
        if (d <= me) add(v, 0.8 - 0.12 * d, "fuzzy");
      }
      if (isLast && q.length >= 4 && v.length > q.length) {
        var dp = osa(q, v.slice(0, q.length), mp);
        if (dp <= mp) add(v, 0.62 - 0.1 * dp, "fuzzy");
      }
    }
    return out;
  };

  function parseQuery(raw) {
    var ws = words(raw);
    // join "fp 1" -> "fp1", "mm 3" -> "mm3", "m 456" -> "m456"
    var merged = [];
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i], n = ws[i + 1];
      if (n && /^[a-z]{1,8}$/.test(w) && /^\d{1,3}$/.test(n) && SERIES[w + n]) { merged.push(w + n); i++; }
      else merged.push(w);
    }
    var series = [], letters = [], terms = [];
    merged.forEach(function (w, idx) {
      if (SERIES[w]) { series.push(SERIES[w]); return; }
      if (/^[a-z]$/.test(w)) { letters.push(w.toUpperCase()); return; }
      if (STOP.has(w) && merged.length > 1) return;
      terms.push({ w: w, last: idx === merged.length - 1 });
    });
    return { raw: raw, words: merged, series: series, letters: letters, terms: terms };
  }

  /* Search. Returns {results:[{doc, score, i}], corrected, relaxed, matched:Set} */
  Index.prototype.search = function (raw, opts) {
    opts = opts || {};
    var q = parseQuery(raw), self = this, docs = this.docs;
    var nTerms = q.terms.length;
    var scores = new Map(), hits = new Map(), titleHits = new Map();
    var matched = new Set(), corrected = [], anyCorrection = false;

    // A lone letter while typing ("l") still acts as a prefix
    if (!nTerms && !q.series.length && q.letters.length === 1 && q.words.length === 1) {
      q.terms.push({ w: q.letters[0].toLowerCase(), last: true }); q.letters = []; nTerms = 1;
    }

    q.terms.forEach(function (t, ti) {
      var exp = self.expand(t.w, t.last);
      var best = new Map();
      var strong = false, bestFuzzy = null;
      exp.forEach(function (m, v) {
        if (m.kind !== "fuzzy" && m.kind !== "sub") strong = true;
        else if (!bestFuzzy || m.s > bestFuzzy.s || (m.s === bestFuzzy.s && self.df.get(v) > self.df.get(bestFuzzy.v))) bestFuzzy = { v: v, s: m.s };
        matched.add(v);
        self.post.get(v).forEach(function (w, di) {
          var s = m.s * w;
          var b = best.get(di);
          if (!b || b.s < s) best.set(di, { s: s, title: docs[di]._titleWords.has(v) });
        });
      });
      if (!strong && bestFuzzy) { corrected.push(bestFuzzy.v); anyCorrection = true; } else corrected.push(t.w);
      best.forEach(function (b, di) {
        scores.set(di, (scores.get(di) || 0) + b.s);
        hits.set(di, (hits.get(di) || 0) + 1);
        if (b.title) titleHits.set(di, (titleHits.get(di) || 0) + 1);
      });
    });

    // squashed queries like "integrationbyparts"
    var compactQ = normalize(raw).replace(/ /g, "");
    if (compactQ.length >= 7) docs.forEach(function (d, di) {
      if (d._compact.indexOf(compactQ) >= 0) {
        scores.set(di, (scores.get(di) || 0) + nTerms * 2.5);
        hits.set(di, nTerms); titleHits.set(di, nTerms);
      }
    });

    // series / paper letter shortcuts
    var seriesSet = new Set(q.series), letterSet = new Set(q.letters);
    var mentionsPaper = q.words.indexOf("paper") >= 0 || q.words.indexOf("papers") >= 0;
    var candidates = new Set(scores.keys());
    if (seriesSet.size) docs.forEach(function (d, di) {
      if (d.cats && d.cats.some(function (c) { return seriesSet.has(c); })) candidates.add(di);
    });
    if (letterSet.size && (seriesSet.size || mentionsPaper)) docs.forEach(function (d, di) {
      if (d.letter && letterSet.has(d.letter)) candidates.add(di);
    });

    var normQ = normalize(raw), res = [];
    function collect(minHits) {
      var out = [];
      candidates.forEach(function (di) {
        var d = docs[di], h = hits.get(di) || 0;
        var inSeries = seriesSet.size && d.cats && d.cats.some(function (c) { return seriesSet.has(c); });
        if (seriesSet.size && !inSeries) return;
        if (h < minHits) return;
        var s = scores.get(di) || 0;
        if (inSeries) s += 3;
        if (d.letter && letterSet.size) {
          if (letterSet.has(d.letter)) s += inSeries ? 20 : 2;
          else if (inSeries) s -= 2;
        }
        if (nTerms && normQ.length > 2) {
          if (d._title === normQ) s += 4;
          else if (d._title.lastIndexOf(normQ, 0) === 0) s += 2.5;
          else if (d._title.indexOf(normQ) >= 0) s += 1.5;
        }
        if (nTerms && (titleHits.get(di) || 0) === nTerms) s += 1;
        s -= 0.03 * d._titleWords.size;
        if (opts.boost) s += opts.boost(d) || 0;
        out.push({ doc: d, score: s, i: di });
      });
      return out;
    }
    res = collect(nTerms);
    var relaxed = false;
    if (!res.length && nTerms > 1) { res = collect(Math.ceil(nTerms / 2)); relaxed = res.length > 0; }
    res.sort(function (a, b) { return b.score - a.score || a.i - b.i; });

    var correctedQuery = null;
    if (anyCorrection) {
      var ci = 0;
      correctedQuery = q.words.map(function (w) {
        if (SERIES[w] || /^[a-z]$/.test(w) || (STOP.has(w) && q.words.length > 1)) return w;
        return corrected[ci++] || w;
      }).join(" ");
      // Re-run with the corrected spelling so results rank as if typed correctly.
      if (!opts._retry && correctedQuery !== normalize(raw)) {
        var again = this.search(correctedQuery, Object.assign({}, opts, { _retry: true }));
        if (again.results.length) {
          again.matched.forEach(function (v) { matched.add(v); });
          return { results: again.results, corrected: correctedQuery, relaxed: again.relaxed, matched: matched, query: q };
        }
      }
    }
    return { results: res, corrected: correctedQuery, relaxed: relaxed, matched: matched, query: q };
  };

  /* Turn catalog.json into search documents (shared by the app and the tests). */
  function buildDocs(cat) {
    var cats = {}, secs = {};
    cat.sections.forEach(function (s) { secs[s.id] = s; });
    cat.cats.forEach(function (c) { cats[c.id] = c; });
    var items = cat.items.map(function (it, i) {
      var cs = it.c.map(function (id) { return cats[id]; });
      var catText = cs.map(function (c) { return c.full + " " + c.g + " " + secs[c.s].name; }).join(" ");
      var avail = it.f[0][3] === 0;
      return {
        type: "item", idx: i, item: it, title: it.t, cats: it.c, letter: it.l || null,
        section: cs[0].s, kind: it.k, avail: avail,
        ext: it.f[0][1].split(".").pop().toLowerCase(),
        fields: [[it.t, 3], [(it.tags || []).join(" "), 2], [catText, 1.2], [it.kw, 1],
          [it.f.filter(function (f) { return !f[3]; }).map(function (f) { return f[0]; }).join(" "), 0.8]]
      };
    });
    var catDocs = cat.cats.map(function (c, i) {
      return {
        type: "cat", idx: i, cat: c, title: c.full, cats: [c.id], section: c.s,
        fields: [[c.full, 3], [c.n + " " + c.id, 3], [c.g + " " + secs[c.s].name, 1.5], [c.d, 0.6]]
      };
    });
    return { items: items, cats: catDocs, catById: cats, secById: secs };
  }

  var api = { Index: Index, buildDocs: buildDocs, normalize: normalize, words: words, stem: stem, stem2: stem2, osa: osa, parseQuery: parseQuery, SERIES: SERIES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MadasSearch = api;
})(typeof window !== "undefined" ? window : globalThis);
