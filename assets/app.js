/* MadAs Finder – UI */
(function () {
  "use strict";

  var CAT = window.MADAS_CATALOG, S = window.MadasSearch;
  var view = document.getElementById("view");
  if (!CAT || !S) {
    view.innerHTML = '<div class="empty"><h3>Couldn\'t load the catalogue</h3><p>Try refreshing the page.</p></div>';
    return;
  }

  /* ------------------------------------------------------------ data */
  var D = S.buildDocs(CAT);
  var itemIdx = new S.Index(D.items);
  var catIdx = new S.Index(D.cats);
  var BASE = CAT.base;
  var catById = D.catById, secById = D.secById;
  var keyOf = function (it) { return it.f[0][1]; };
  var itemByKey = new Map(D.items.map(function (d) { return [keyOf(d.item), d]; }));
  var catOrder = CAT.cats.map(function (c) { return c.id; });

  var SUB = {
    mp1: "Pure 1", mp2: "Pure 2", syn: "Synoptic pure", mms: "Mechanics & stats", fp1: "Further pure 1",
    fp2: "Further pure 2", fp3: "Further pure 3", fp4: "Further pure 4", synf: "Synoptic further", fs1: "Further stats 1",
    fs2: "Further stats 2", fm1: "Further mechanics 1", fm2: "Further mechanics 2", c1: "Core 1", c2: "Core 2",
    c3: "Core 3", c4: "Core 4", sp: "Special papers", spx: "Extension papers", m456: "Mechanics 4–6",
    mm1: "Uni year 1, sem 1", mm2: "Uni year 1, sem 2", mm3: "Uni year 2", mm4: "Uni year 2"
  };
  var POPULAR = [
    { label: "Integration by parts", q: "integration by parts" },
    { label: "MP1 papers", cat: "mp1" },
    { label: "Complex numbers", q: "complex numbers" },
    { label: "Differential equations", q: "differential equations" },
    { label: "Vectors", q: "vectors" },
    { label: "Hyperbolic functions", q: "hyperbolic functions" },
    { label: "Normal distribution", q: "normal distribution" },
    { label: "Laplace transforms", q: "laplace transforms" },
    { label: "Proof by induction", q: "proof by induction" },
    { label: "FP1 papers", cat: "fp1" }
  ];
  var PLACEHOLDERS = [
    "Search topics, papers, booklets…",
    "Try “integration by parts”",
    "Try “fp1 c” to jump straight to a paper",
    "Try “laplace transforms”",
    "Typos are fine: “hyperbollic funtions”",
    "Try “mp2 k solutions”"
  ];
  // Phones have about half the width, so the rotating hints are shorter there.
  var PLACEHOLDERS_SHORT = [
    "Search topics, papers…",
    "Try “integration by parts”",
    "Try “fp1 c”",
    "Try “laplace transforms”",
    "Typos are fine: “hyperbollic”",
    "Try “mp2 k solutions”"
  ];
  function placeholders() { return isNarrow() ? PLACEHOLDERS_SHORT : PLACEHOLDERS; }

  /* ------------------------------------------------------------ icons */
  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    zip: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    paper: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    book: '<path d="M4 19V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    home: '<path d="M3 11 12 4l9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    enter: '<path d="M9 10 4 15l5 5"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>',
    sigma: '<path d="M17 6H7l6 6-6 6h10"/>',
    wand: '<path d="m15 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1zM5 19 15 9"/><path d="M19 13v2M18 14h2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3v3a5 5 0 0 0 10 0V3M7 21v-3a5 5 0 0 1 10 0v3"/>',
    typo: '<path d="M4 7V5h12v2M10 5v14M7 19h6"/><path d="m15 15 2 2 4-4"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    keyboard: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    google: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>'
  };
  function ic(name, extra) {
    return '<svg class="i' + (extra ? " " + extra : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }
  function fillIcons(root) {
    (root || document).querySelectorAll("[data-icon]").forEach(function (el) {
      if (!el.firstElementChild) el.insertAdjacentHTML("afterbegin", ic(el.getAttribute("data-icon")));
    });
  }

  /* ------------------------------------------------------------ helpers */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtNum(n) { return Number(n).toLocaleString("en-GB"); }
  function fmtSize(b) {
    if (!b) return "";
    if (b < 1e6) return Math.max(1, Math.round(b / 1e3)) + " KB";
    return (b / 1e6).toFixed(b < 1e7 ? 1 : 0) + " MB";
  }
  function fileUrl(f) { return BASE + f[1]; }
  function extOf(f) { return f[1].split(".").pop().toLowerCase(); }
  function plural(n, s, p) { return fmtNum(n) + " " + (n === 1 ? s : (p || s + "s")); }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("madas:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("madas:" + k, JSON.stringify(v)); } catch (e) { } }
  };
  var isTouch = function () { return window.matchMedia("(hover: none) and (pointer: coarse)").matches; };
  var isNarrow = function () { return window.matchMedia("(max-width: 760px)").matches; };

  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  /* ------------------------------------------------------------ state */
  var state = { q: "", cat: null, sec: "all", type: "all", showAll: false, view: "", limit: 40, focus: null };
  var saved = new Set(store.get("saved", []).filter(function (k) { return itemByKey.has(k); }));
  var recentQ = store.get("recent", []);
  var opened = store.get("opened", []).filter(function (k) { return itemByKey.has(k); });
  var hideSoonPapers = store.get("hideSoon", true);
  var navPushed = false;  // the phone menu added a history entry that Back should consume
  var ignorePop = false;  // skip the popstate caused by our own history.back()

  function readURL() {
    var p = new URLSearchParams(location.search);
    state.q = p.get("q") || "";
    state.cat = catById[p.get("cat")] ? p.get("cat") : null;
    state.sec = p.get("sec") || "all";
    state.type = p.get("type") || "all";
    state.showAll = p.get("all") === "1";
    state.view = p.get("view") || "";
    state.focus = p.get("item") || null;
    state.limit = 40;
  }
  function urlFor(s) {
    var p = new URLSearchParams();
    if (s.view) p.set("view", s.view);
    if (s.q) p.set("q", s.q);
    if (s.cat) p.set("cat", s.cat);
    if (s.sec && s.sec !== "all") p.set("sec", s.sec);
    if (s.type && s.type !== "all") p.set("type", s.type);
    if (s.showAll) p.set("all", "1");
    var qs = p.toString();
    return location.pathname + (qs ? "?" + qs : "");
  }
  function writeURL(push) {
    var u = urlFor(state);
    if (u === location.pathname + location.search) return;
    history[push ? "pushState" : "replaceState"](null, "", u);
  }
  function go(patch, opts) {
    opts = opts || {};
    // Navigating from the phone menu: reuse the history entry the menu added, so Back doesn't land on a duplicate page.
    var fromNav = navPushed;
    if (fromNav) { navPushed = false; hideNav(); }
    Object.assign(state, { sec: "all", type: "all", showAll: false, view: "", limit: 40, focus: null }, patch);
    if (fromNav) {
      var u = urlFor(state);
      if (u === location.pathname + location.search) popSilently();
      else history.replaceState(null, "", u);
    } else writeURL(opts.push !== false);
    input.value = state.q;
    syncClear();
    closeSuggest();
    closeNav();
    render();
    if (!opts.keepScroll && !patch.focus) window.scrollTo({ top: 0 });
  }

  /* ------------------------------------------------------------ search */
  function boost(d) { return (d.ext === "pdf" ? 0.4 : 0) + (d.avail ? 0 : -4); }
  function runSearch(q) { return itemIdx.search(q, { boost: boost }); }
  function targeted(r) { return r.query.series.length > 0 && r.query.letters.length > 0; }

  function hlCtx(r, q) {
    var ws = S.words(q);
    var last = ws[ws.length - 1] || "";
    return { matched: r ? r.matched : new Set(), prefix: last.length >= 2 ? last : "" };
  }
  function highlight(title, ctx) {
    if (!ctx) return esc(title);
    return title.split(/([A-Za-z0-9]+)/).map(function (part, i) {
      if (i % 2 === 0) return esc(part);
      var n = part.toLowerCase();
      if (ctx.prefix && n.length > ctx.prefix.length && n.lastIndexOf(ctx.prefix, 0) === 0)
        return "<mark>" + esc(part.slice(0, ctx.prefix.length)) + "</mark>" + esc(part.slice(ctx.prefix.length));
      if (ctx.matched.has(n)) return "<mark>" + esc(part) + "</mark>";
      return esc(part);
    }).join("");
  }

  /* ------------------------------------------------------------ fragments */
  function crumbText(cid) {
    var c = catById[cid], s = secById[c.s];
    if (c.s === "papers") return s.short + " › " + c.n;
    return s.short + (c.g && c.g !== c.n ? " › " + c.g : "") + " › " + c.n;
  }
  var TYPE_NAME = { pdf: "PDF", ppt: "Slides", zip: "ZIP", doc: "Word", xls: "Excel" };
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  var FILE_DESC = {
    "Booklet": "Full booklet: questions with answers and worked solutions",
    "Student version": "Student version: questions only, no solutions",
    "Student (condensed)": "Student version in a compact layout: questions only",
    "Paper": "Question paper", "Solutions": "Model solutions", "Mark scheme": "Guide marking scheme",
    "Slides": "PowerPoint presentation"
  };
  function fileBtns(doc, small) {
    var it = doc.item, key = keyOf(it), sm = small ? " sm" : "";
    return it.f.map(function (f, i) {
      var ext = extOf(f), label = esc(f[0]);
      if (f[3] === 1) return '<span class="btn' + sm + ' disabled" title="MadAsMaths links a ‘Coming soon’ page here; the file isn’t published yet">' + label + " not published</span>";
      if (f[3] === 2) return '<span class="btn' + sm + ' disabled" title="The author sends these on request">' + label + " on request</span>";
      var isFirstAvail = it.f.findIndex(function (x) { return !x[3]; }) === i;
      var cls = isFirstAvail ? " btn-primary" : "";
      return '<a class="btn' + sm + cls + '" href="' + esc(fileUrl(f)) + '" target="_blank" rel="noopener" data-open="' + esc(key) +
        '" title="' + esc(FILE_DESC[f[0]] || "Open " + f[0]) + " (" + ext.toUpperCase() + (f[2] ? ", " + fmtSize(f[2]) : "") + ')">' + label + "</a>";
    }).join("");
  }
  function starBtn(key, small) {
    var on = saved.has(key);
    return '<button class="icon-btn star-btn" data-action="save" data-key="' + esc(key) + '" aria-pressed="' + on +
      '" aria-label="' + (on ? "Remove from saved" : "Save for later") + '" title="' + (on ? "Saved" : "Save for later") + '">' + ic("star") + "</button>";
  }
  function canPreview(doc) { return doc.item.f.some(function (f) { return !f[3] && /^(pdf|ppt)$/.test(extOf(f)); }); }

  // Facts about a file in plain words: "PDF, 4.8 MB, standard".
  function factsText(doc, opts) {
    var it = doc.item, f0 = it.f[0], facts = [TYPE_NAME[doc.ext] || doc.ext.toUpperCase()];
    if (f0[2] && !f0[3]) facts.push(fmtSize(f0[2]));
    (it.tags || []).forEach(function (t) { facts.push(t.toLowerCase()); });
    if (opts && opts.showDate && it.m) facts.push("updated " + fmtDate(it.m));
    if (!doc.avail) facts.push("not published yet");
    return facts.join(", ");
  }
  function rowHTML(doc, ctx, opts) {
    opts = opts || {};
    var it = doc.item, key = keyOf(it);
    var cats = it.c.slice(0, 2).map(function (cid) {
      return '<a href="?cat=' + cid + '" data-nav="cat" data-cat="' + cid + '">' + esc(crumbText(cid)) + "</a>";
    }).join("; ") + (it.c.length > 2 ? "; and " + (it.c.length - 2) + " more" : "");
    var meta = (opts.hideCat ? "" : '<span class="crumb">' + cats + "</span>") + '<span class="facts">' + esc(factsText(doc, opts)) + "</span>";
    var title = '<button data-action="preview" data-key="' + esc(key) + '">' + highlight(it.t, ctx) + "</button>";
    return '<article class="row' + (doc.avail ? "" : " unavail") + '" data-key="' + esc(key) + '">' +
      '<div class="row-main"><h3 class="row-title">' + title + "</h3>" +
      '<p class="row-meta">' + meta + "</p></div>" +
      '<div class="row-actions">' + fileBtns(doc) +
      (canPreview(doc) ? '<button class="icon-btn hide-mobile" data-action="preview" data-key="' + esc(key) + '" aria-label="Preview ' + esc(it.t) + '" title="Preview">' + ic("eye") + "</button>" : "") +
      "</div>" + starBtn(key) + "</article>";
  }
  function rowsHTML(docs, ctx, opts) { return '<div class="rows">' + docs.map(function (d) { return rowHTML(d, ctx, opts); }).join("") + "</div>"; }

  // Papers by letter for one module.
  var LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  var lettersByCat = {};
  function papersOf(cid) {
    if (!lettersByCat[cid]) {
      var m = {};
      D.items.forEach(function (d) { if (d.item.l && d.cats.indexOf(cid) >= 0) m[d.item.l] = d; });
      lettersByCat[cid] = m;
    }
    return lettersByCat[cid];
  }
  function letterCell(c, L) {
    var d = papersOf(c.id)[L];
    if (!d) return '<td class="l"><span class="sr">none</span></td>';
    if (!d.avail) return '<td class="l"><span class="unpub" title="' + esc(d.item.t) + ' is not published yet">' + L + '<span class="sr"> not published</span></span></td>';
    return '<td class="l"><a href="?cat=' + c.id + '" data-nav="cat" data-cat="' + c.id + '" data-focus="' + esc(keyOf(d.item)) + '" title="' + esc(d.item.t) + '" aria-label="' + esc(d.item.t) + '">' + L + "</a></td>";
  }

  // Home: every module as one row of a table, letters A to Z across.
  var paperGroup = store.get("paperGroup", "all");
  function ledgerHTML() {
    var groups = groupsOf("papers");
    if (!groups.some(function (g) { return g.g === paperGroup; })) paperGroup = "all";
    var shown = paperGroup === "all" ? groups : groups.filter(function (g) { return g.g === paperGroup; });
    var mods = 0, listed = 0, pub = 0;
    var body = shown.map(function (g) {
      return "<tbody>" + (paperGroup === "all" ? '<tr class="group-row"><th scope="rowgroup" colspan="28">' + esc(g.g) + "</th></tr>" : "") +
        g.cats.map(function (c) {
          mods++; listed += c.count; pub += c.avail;
          return '<tr><th scope="row"><a class="module-name" href="?cat=' + c.id + '" data-nav="cat" data-cat="' + c.id + '">' + esc(c.n) + "</a>" +
            '<span class="module-sub">' + esc(SUB[c.id] || "") + "</span></th>" +
            '<td data-number>' + c.avail + '<span class="of">/' + c.count + "</span></td>" +
            LETTERS.map(function (L) { return letterCell(c, L); }).join("") + "</tr>";
        }).join("") + "</tbody>";
    }).join("");
    var tool = function (val, label) {
      return '<button class="tool" data-action="paper-group" data-group="' + esc(val) + '" aria-pressed="' + (paperGroup === val) + '">' + esc(label) + "</button>";
    };
    return '<section class="ledger" aria-labelledby="papersTitle">' +
      '<h2 class="title ts-title" id="papersTitle">IYGB practice papers</h2>' +
      '<div class="tools" role="group" aria-label="Show modules from">' + tool("all", "All") +
      groups.map(function (g) { return tool(g.g, g.g); }).join("") + "</div>" +
      '<div class="work" role="region" aria-labelledby="papersTitle" tabindex="0"><table>' +
      '<caption class="sr">Practice papers A to Z for each module. Linked letters are published; the others are listed on MadAsMaths but not online yet.</caption>' +
      '<thead><tr><th scope="col">Module</th><th scope="col" data-number>Online</th><th scope="colgroup" colspan="26" class="az">Papers A to Z</th></tr></thead>' +
      body + "</table></div>" +
      '<p class="ledger-scope">' + plural(mods, "module") + ": " + fmtNum(pub) + " of " + fmtNum(listed) + " papers are online." + (pub < listed ? " Grey letters are listed on MadAsMaths but not published yet." : "") + "</p></section>";
  }

  // Module page: one row per paper, its files in columns.
  function paperTable(c, docs) {
    var labels = [];
    docs.forEach(function (d) { d.item.f.forEach(function (f) { if (labels.indexOf(f[0]) < 0) labels.push(f[0]); }); });
    var rows = docs.map(function (d) {
      var it = d.item, key = keyOf(it), firstAvail = it.f.findIndex(function (x) { return !x[3]; });
      var cells;
      if (!d.avail) cells = '<td class="na" colspan="' + labels.length + '">Not published yet</td>';
      else cells = labels.map(function (lab) {
        var i = it.f.findIndex(function (f) { return f[0] === lab; }), f = it.f[i];
        if (!f) return "<td></td>";
        if (f[3] === 1) return '<td class="na">Not published</td>';
        if (f[3] === 2) return '<td class="na">On request</td>';
        return '<td><a class="btn sm' + (i === firstAvail ? " btn-primary" : "") + '" href="' + esc(fileUrl(f)) + '" target="_blank" rel="noopener" data-open="' + esc(key) +
          '" aria-label="' + esc(it.t + ", " + lab.toLowerCase() + " (" + extOf(f).toUpperCase() + (f[2] ? ", " + fmtSize(f[2]) : "") + ")") + '">' + esc(lab) + "</a></td>";
      }).join("");
      return '<tr data-key="' + esc(key) + '"' + (d.avail ? "" : ' class="unavail"') + '><th scope="row"><span class="letter" aria-hidden="true">' + esc(it.l) + "</span>" +
        '<span class="sr">' + esc(it.t) + "</span>" + (it.tags && it.tags.length ? '<span class="diff">' + esc(it.tags.join(", ")) + "</span>" : "") + "</th>" +
        cells + '<td class="act">' + (d.avail && canPreview(d) ? '<button class="icon-btn hide-mobile" data-action="preview" data-key="' + esc(key) + '" aria-label="Preview ' + esc(it.t) + '" title="Preview">' + ic("eye") + "</button>" : "") +
        starBtn(key, true) + "</td></tr>";
    }).join("");
    return '<div class="work" role="region" aria-label="' + esc(c.full) + '" tabindex="0"><table class="mod-table">' +
      '<thead class="sr"><tr><th scope="col">Paper</th>' + labels.map(function (l) { return '<th scope="col">' + esc(l) + "</th>"; }).join("") + '<th scope="col">Preview and save</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table></div>";
  }

  /* ------------------------------------------------------------ sidebar */
  var sidebar = $("#sidebar");
  function renderSidebar() {
    var h = '<div class="side-head"><span>Browse</span><button class="icon-btn" data-action="close-nav" aria-label="Close menu">' + ic("x") + "</button></div>" +
      '<div class="nav-top">' +
      '<a class="nav-link" href="./" data-nav="home">Home</a>' +
      '<a class="nav-link" href="?view=saved" data-nav="saved">Saved<span class="n" id="navSaved">' + (saved.size || "") + "</span></a></div>";
    CAT.sections.forEach(function (sec) {
      var cats = CAT.cats.filter(function (c) { return c.s === sec.id; });
      var total = cats.reduce(function (a, c) { return a + c.count; }, 0);
      h += '<details class="nav-sec" data-sec="' + sec.id + '"' + (sec.id === "booklets" || sec.id === "papers" ? " open" : "") + ">" +
        "<summary>" + esc(sec.name) + '<span class="n">' + fmtNum(total) + "</span>" + ic("chev", "chev") + "</summary>";
      var groups = [];
      cats.forEach(function (c) { var g = groups.find(function (x) { return x.g === c.g; }); if (!g) groups.push(g = { g: c.g, cats: [] }); g.cats.push(c); });
      groups.forEach(function (g) {
        h += '<div class="nav-group">' + (g.g && !(g.cats.length === 1 && g.cats[0].n === g.g) ? '<div class="nav-group-title">' + esc(g.g) + "</div>" : "");
        if (sec.id === "papers") {
          h += '<div class="nav-papers">' + g.cats.map(function (c) {
            return '<a class="nav-paper" href="?cat=' + c.id + '" data-nav="cat" data-cat="' + c.id + '" title="' + esc(c.full + ": " + c.avail + " of " + c.count + " published") + '">' + esc(c.n.replace("Methods ", "MM")) + "</a>";
          }).join("") + "</div>";
        } else {
          h += g.cats.map(function (c) {
            return '<a class="nav-link" href="?cat=' + c.id + '" data-nav="cat" data-cat="' + c.id + '">' + esc(c.n) + '<span class="n">' + c.count + "</span></a>";
          }).join("");
        }
        h += "</div>";
      });
      h += "</details>";
    });
    sidebar.innerHTML = h;
  }
  function syncSidebar() {
    var mode = currentMode();
    sidebar.querySelectorAll("[data-nav]").forEach(function (a) {
      var nav = a.getAttribute("data-nav");
      var on = (nav === "home" && mode === "home") || (nav === "saved" && mode === "saved") ||
        (nav === "cat" && state.cat === a.getAttribute("data-cat") && mode !== "saved");
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (state.cat) {
      var d = sidebar.querySelector('.nav-sec[data-sec="' + catById[state.cat].s + '"]');
      if (d) d.open = true;
    }
    var n = $("#navSaved"); if (n) n.textContent = saved.size || "";
    var b = $("#savedCount"); b.textContent = saved.size; b.hidden = !saved.size;
    document.querySelectorAll(".top-link[data-nav]").forEach(function (a) {
      var nav = a.getAttribute("data-nav");
      a.classList.toggle("active", nav === "saved" ? mode === "saved" :
        nav === "cat" && state.cat && catById[state.cat].s === catById[a.getAttribute("data-cat")].s && mode !== "saved");
    });
  }

  /* ------------------------------------------------------------ views */
  function currentMode() { return state.view === "saved" ? "saved" : state.q ? "search" : state.cat ? "cat" : "home"; }

  function render() {
    var mode = currentMode();
    document.body.classList.toggle("compact", mode !== "home");
    renderScope();
    syncSidebar();
    if (mode === "home") renderHome();
    else if (mode === "saved") renderSaved();
    else if (mode === "cat") renderCat();
    else renderSearch();
    fillIcons(view);
    document.title = (mode === "home" ? "MadAs Finder: search every MadAsMaths PDF" :
      mode === "saved" ? "Saved – MadAs Finder" :
      mode === "cat" ? catById[state.cat].full + " – MadAs Finder" : "“" + state.q + "” – MadAs Finder");
    if (state.focus) {
      var el = view.querySelector('[data-key="' + (window.CSS && CSS.escape ? CSS.escape(state.focus) : state.focus) + '"]');
      if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("flash"); }
      state.focus = null;
    }
  }

  function renderHome() {
    var h = "";
    var openedDocs = opened.map(function (k) { return itemByKey.get(k); }).filter(Boolean).slice(0, 5);
    if (openedDocs.length) {
      h += '<section class="block"><div class="block-head"><h2 class="ts-title">Recently opened</h2>' +
        '<button class="link" data-action="clear-opened">Clear</button></div>' + rowsHTML(openedDocs, null) + "</section>";
    }
    if (saved.size) {
      var sv = Array.from(saved).map(function (k) { return itemByKey.get(k); }).filter(Boolean);
      h += '<section class="block"><div class="block-head"><h2 class="ts-title">Saved</h2>' +
        (sv.length > 4 ? '<a href="?view=saved" data-nav="saved">All ' + sv.length + " saved files</a>" : "") + "</div>" + rowsHTML(sv.slice(0, 4), null) + "</section>";
    }

    h += ledgerHTML();

    h += '<section class="block"><div class="block-head"><h2 class="ts-title">Maths booklets</h2></div><p class="block-note">' + esc(secById.booklets.desc) + "</p>" + linkList("booklets") + "</section>";

    var recent = D.items.filter(function (d) { return d.avail && d.item.m && d.section !== "papers"; })
      .sort(function (a, b) { return a.item.m < b.item.m ? 1 : a.item.m > b.item.m ? -1 : a.idx - b.idx; }).slice(0, 6);
    h += '<section class="block"><div class="block-head"><h2 class="ts-title">Booklets updated most recently</h2></div>' + rowsHTML(recent, null, { showDate: true }) + "</section>";

    h += '<section class="block"><div class="block-head"><h2 class="ts-title">Project Maths</h2></div><p class="block-note">' + esc(secById.project.desc) + "</p>" + linkList("project") + "</section>";
    view.innerHTML = h;
  }

  function groupsOf(secId) {
    var groups = [];
    CAT.cats.filter(function (c) { return c.s === secId; }).forEach(function (c) {
      var g = groups.find(function (x) { return x.g === c.g; });
      if (!g) groups.push(g = { g: c.g, cats: [] });
      g.cats.push(c);
    });
    return groups;
  }
  // Categories as plain grouped link lists, with the number of files in each.
  function linkList(secId) {
    return '<div class="linklist">' + groupsOf(secId).map(function (g) {
      var single = g.cats.length === 1 && g.cats[0].n === g.g;
      var items = g.cats.map(function (c) {
        return '<li><a href="?cat=' + c.id + '" data-nav="cat" data-cat="' + c.id + '">' + esc(c.n) + '</a> <span class="n">' + c.count + "</span></li>";
      }).join("");
      return '<div class="ll-group">' + (single ? "" : "<h3>" + esc(g.g) + "</h3>") + "<ul>" + items + "</ul></div>";
    }).join("") + "</div>";
  }

  function catHeader(c) {
    var sec = secById[c.s];
    var unit = c.s === "papers" ? "paper" : c.s === "project" ? "presentation" : "booklet";
    if (c.id === "temporary") unit = "file";
    var h = '<header class="cat-head"><nav class="crumbs" aria-label="Breadcrumb"><a href="./" data-nav="home">Home</a>' + ic("chev") +
      "<span>" + esc(sec.name) + "</span>" + (c.g && c.g !== c.n ? ic("chev") + "<span>" + esc(c.g) + "</span>" : "") + "</nav>" +
      '<h1 class="ts-title">' + esc(c.full) + "</h1><p>" + esc(c.d) + "</p>";
    var facts = plural(c.count, unit);
    if (c.avail < c.count) facts += ", " + c.avail + " published";
    if (c.diffNote) facts += ". A to R are standard, S and T very hard, U to Z hard";
    h += '<p class="cat-meta">' + esc(facts) + '. <a href="https://madasmaths.com/' + esc(c.page) + '" target="_blank" rel="noopener">Open the MadAsMaths page</a></p>';
    return h + "</header>";
  }

  function renderCat() {
    var c = catById[state.cat];
    var docs = D.items.filter(function (d) { return d.cats.indexOf(c.id) >= 0; });
    var h = catHeader(c);
    if (c.s === "papers") {
      var nSoon = docs.filter(function (d) { return !d.avail; }).length;
      var show = hideSoonPapers ? docs.filter(function (d) { return d.avail; }) : docs;
      h += '<section class="ledger mod-ledger">' + (nSoon ? '<div class="tools"><label class="check"><input type="checkbox" data-action="hide-soon"' + (hideSoonPapers ? " checked" : "") +
        "> Hide the " + nSoon + " unpublished papers</label></div>" : "") + paperTable(c, show) + "</section>";
    } else {
      h += rowsHTML(docs, null, { hideCat: true });
    }
    view.innerHTML = h;
  }

  function renderSaved() {
    var docs = Array.from(saved).map(function (k) { return itemByKey.get(k); }).filter(Boolean);
    var h = '<header class="cat-head"><nav class="crumbs"><a href="./" data-nav="home">Home</a>' + ic("chev") + "<span>Saved</span></nav>" +
      '<h1 class="ts-title">Saved files</h1><p>Files you starred. They’re kept in this browser only.</p>' +
      (docs.length ? '<p class="cat-meta">' + plural(docs.length, "file") + ' <button class="link" data-action="clear-saved">Remove all</button></p>' : "") + "</header>";
    if (!docs.length) h += emptyHTML("Nothing saved yet", "Tap the star next to a file to keep it here.");
    else h += rowsHTML(docs, null);
    view.innerHTML = h;
  }

  function emptyHTML(title, text, extra) {
    return '<div class="empty"><h3>' + esc(title) + "</h3><p>" + text + "</p>" + (extra || "") + "</div>";
  }

  function renderSearch() {
    var r = runSearch(state.q);
    var list = r.results;
    var scoped = state.cat ? catById[state.cat] : null;
    if (scoped) list = list.filter(function (x) { return x.doc.cats.indexOf(scoped.id) >= 0; });
    var tgt = targeted(r);
    var soon = list.filter(function (x) { return !x.doc.avail; }).length;
    if (!state.showAll && !tgt) list = list.filter(function (x) { return x.doc.avail; });

    var secCount = { all: list.length }, typeCount = { all: 0, pdf: 0, ppt: 0 };
    list.forEach(function (x) { secCount[x.doc.section] = (secCount[x.doc.section] || 0) + 1; });
    var bySec = state.sec === "all" ? list : list.filter(function (x) { return x.doc.section === state.sec; });
    bySec.forEach(function (x) { typeCount.all++; typeCount[x.doc.ext] = (typeCount[x.doc.ext] || 0) + 1; });
    var final = state.type === "all" ? bySec : bySec.filter(function (x) { return x.doc.ext === state.type; });

    var ctx = hlCtx(r, r.corrected || state.q);
    var h = '<div class="res-head"><div><h2>' + (final.length ? plural(final.length, "result") : "No results") +
      (scoped ? " in " + esc(scoped.full) : "") + " for <q>" + esc(state.q) + "</q></h2>";
    if (r.corrected) h += '<p class="res-sub">Showing results for <strong>' + esc(r.corrected) + "</strong>. No exact match for “" + esc(state.q) + "”.</p>";
    else if (scoped) h += '<p class="res-sub"><button data-action="unscope">Search all of MadAsMaths instead</button></p>';
    h += "</div>";
    if (!scoped && list.length) {
      h += '<div class="filters"><div class="seg" role="group" aria-label="Section">' +
        segBtn("sec", "all", "All", secCount.all) + segBtn("sec", "booklets", "Booklets", secCount.booklets || 0) +
        segBtn("sec", "papers", "Papers", secCount.papers || 0) + segBtn("sec", "project", "Project Maths", secCount.project || 0) + "</div>" +
        '<div class="seg" role="group" aria-label="File type">' + segBtn("type", "all", "Any type", typeCount.all) +
        segBtn("type", "pdf", "PDF", typeCount.pdf || 0) + segBtn("type", "ppt", "Slides", typeCount.ppt || 0) + "</div></div>";
    }
    h += "</div>";
    if (r.relaxed && final.length) h += '<p class="notice">No file matches every word, so these are the closest matches.</p>';
    if (!state.showAll && !tgt && soon) h += '<p class="notice">' + plural(soon, "unpublished file") +
      " not shown. MadAsMaths lists them, but they aren’t online yet. <button class=\"link\" data-action=\"show-all\">Show them</button></p>";

    if (!final.length) {
      var chips = '<div class="chips">' + POPULAR.slice(0, 6).map(chipHTML).join("") + "</div>" +
        '<p><a href="https://www.google.com/search?q=' + encodeURIComponent("site:madasmaths.com " + state.q) + '" target="_blank" rel="noopener">Search madasmaths.com with Google</a></p>';
      h += emptyHTML("No files match “" + state.q + "”", "Try fewer or different words" + (scoped ? ", or search every category" : "") + ". Or try one of these:", chips);
    } else {
      h += rowsHTML(final.slice(0, state.limit).map(function (x) { return x.doc; }), ctx);
      if (final.length > state.limit) h += '<div class="more"><button class="btn" data-action="more">Show ' + Math.min(40, final.length - state.limit) + " more of " + fmtNum(final.length - state.limit) + "</button></div>";
    }
    view.innerHTML = h;
  }
  function segBtn(kind, val, label, n) {
    var on = state[kind] === val;
    return '<button data-action="filter" data-kind="' + kind + '" data-val="' + val + '" aria-pressed="' + on + '"' + (!n && !on ? " disabled" : "") + ">" + label + ' <span class="n">' + fmtNum(n) + "</span></button>";
  }
  function chipHTML(p) {
    return p.cat ? '<a class="chip" href="?cat=' + p.cat + '" data-nav="cat" data-cat="' + p.cat + '">' + esc(p.label) + "</a>"
      : '<button class="chip" data-q="' + esc(p.q) + '">' + esc(p.label) + "</button>";
  }

  /* ------------------------------------------------------------ search box & suggestions */
  var input = $("#q"), suggest = $("#suggest"), clearBtn = $("#clearBtn"), scopeEl = $("#scope");
  var options = [], active = -1;

  function syncClear() { clearBtn.hidden = !input.value; }
  function renderScope() {
    if (state.cat && currentMode() !== "saved") {
      scopeEl.hidden = false;
      scopeEl.innerHTML = '<span title="Searching within ' + esc(catById[state.cat].full) + '">in ' + esc(catById[state.cat].n) + '</span><button data-action="unscope" aria-label="Search everywhere instead">' + ic("x") + "</button>";
      input.placeholder = "Search " + (isNarrow() ? catById[state.cat].n : catById[state.cat].full) + "…";
    } else {
      scopeEl.hidden = true;
      input.placeholder = placeholders()[0];
    }
  }

  function openSuggest() { suggest.hidden = false; input.setAttribute("aria-expanded", "true"); fitSuggest(); }
  function closeSuggest() {
    suggest.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant");
    active = -1;
  }
  // On phones, keep the dropdown inside the part of the screen the on-screen keyboard leaves visible.
  function fitSuggest() {
    if (suggest.hidden) return;
    if (!isNarrow() && !isTouch()) { suggest.style.maxHeight = ""; return; }
    var vv = window.visualViewport;
    var bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    var room = Math.floor(bottom - suggest.getBoundingClientRect().top - 10);
    suggest.style.maxHeight = Math.max(160, room) + "px";
  }
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", fitSuggest);
    visualViewport.addEventListener("scroll", fitSuggest);
  }

  function buildSuggest() {
    var q = input.value, h = "";
    options = [];
    function opt(o, html) { o.id = "sg" + options.length; options.push(o); return html.replace("%ID%", o.id); }
    if (!q.trim()) {
      if (recentQ.length) {
        h += '<div class="sg-head">Recent searches<button data-action="clear-recent">Clear</button></div>';
        recentQ.slice(0, 5).forEach(function (rq) {
          h += '<div class="sg-recent">' + opt({ type: "query", q: rq }, '<button class="sg-item" id="%ID%" role="option" data-opt>' +
            '<span class="sg-text"><span class="sg-title">' + esc(rq) + "</span></span>" + '<span class="sg-enter">' + ic("enter") + "</span></button>") +
            '<button class="sg-x" data-action="forget" data-q="' + esc(rq) + '" aria-label="Remove ' + esc(rq) + ' from recent searches">' + ic("x") + "</button></div>";
        });
      }
      h += '<div class="sg-head">Popular</div>';
      POPULAR.slice(0, recentQ.length ? 6 : 8).forEach(function (p) {
        h += opt(p.cat ? { type: "cat", cat: p.cat } : { type: "query", q: p.q }, '<button class="sg-item" id="%ID%" role="option" data-opt>' +
          '<span class="sg-text"><span class="sg-title">' + esc(p.label) + "</span>" +
          (p.cat ? '<span class="sg-sub">' + esc(catById[p.cat].full) + ", " + catById[p.cat].avail + " published</span>" : "") + "</span>" +
          '<span class="sg-enter">' + ic("enter") + "</span></button>");
      });
    } else {
      var r = runSearch(q);
      var c = catIdx.search(q);
      var tgt = targeted(r);
      var ctx = hlCtx(r, r.corrected || q);
      var items = r.results.filter(function (x) { return x.doc.avail || tgt; });
      if (state.cat) items = items.filter(function (x) { return x.doc.cats.indexOf(state.cat) >= 0; });
      var cats = c.relaxed || state.cat ? [] : c.results.filter(function (x) { return x.score >= 2.6; }).slice(0, 3);
      if (tgt) cats = cats.slice(0, 1);
      if (r.corrected) h += '<div class="sg-dym">Showing results for <strong>' + esc(r.corrected) + "</strong></div>";
      if (cats.length) {
        h += '<div class="sg-head">Categories</div>';
        cats.forEach(function (x) {
          var cc = x.doc.cat;
          h += opt({ type: "cat", cat: cc.id }, '<button class="sg-item" id="%ID%" role="option" data-opt>' +
            '<span class="sg-text"><span class="sg-title">' + highlight(cc.full, hlCtx(c, q)) + "</span>" +
            '<span class="sg-sub">' + esc(secById[cc.s].name) + ", " + plural(cc.count, cc.s === "papers" ? "paper" : "file") + (cc.avail < cc.count ? " (" + cc.avail + " published)" : "") + "</span></span>" +
            '<span class="sg-enter">' + ic("enter") + "</span></button>");
        });
      }
      var top = items.slice(0, cats.length ? 6 : 7);
      if (top.length) {
        h += '<div class="sg-head">Files</div>';
        top.forEach(function (x) {
          var d = x.doc, it = d.item, key = keyOf(it);
          var files = it.f.filter(function (f) { return !f[3]; }).slice(0, 3).map(function (f, i) {
            return '<a class="sg-file" href="' + esc(fileUrl(f)) + '" target="_blank" rel="noopener" data-open="' + esc(key) + '" tabindex="-1">' + esc(f[0]) + "</a>";
          }).join("");
          h += opt({ type: "item", key: key }, '<div class="sg-item" id="%ID%" role="option" data-opt>' +
            '<span class="sg-text"><span class="sg-title">' + highlight(it.t, ctx) + "</span>" +
            '<span class="sg-sub">' + esc(crumbText(it.c[0])) + ", " + (TYPE_NAME[d.ext] || d.ext.toUpperCase()) + (d.avail ? "" : ", not published yet") + "</span></span>" +
            '<span class="sg-files">' + files + "</span></div>");
        });
      }
      var total = items.length;
      if (!top.length && !cats.length) {
        h += '<div class="sg-empty">Nothing matches “' + esc(q) + "”. Try another word for the topic.</div>";
      }
      h += '<div class="sg-foot">' + (total ? opt({ type: "all" }, '<button class="sg-all" id="%ID%" role="option" data-opt>All ' + plural(total, "result") + " for “" + esc(q) + "”</button>") : "<span></span>") +
        '<span class="hide-mobile"><kbd>↑</kbd> <kbd>↓</kbd> to choose, <kbd>Enter</kbd> to open</span></div>';
    }
    suggest.innerHTML = h;
    active = -1;
    input.removeAttribute("aria-activedescendant");
    openSuggest();
  }

  function setActive(i) {
    var els = suggest.querySelectorAll("[data-opt]");
    if (!els.length) return;
    if (i < 0) i = els.length - 1;
    if (i >= els.length) i = 0;
    els.forEach(function (e) { e.classList.remove("active"); e.setAttribute("aria-selected", "false"); });
    active = i;
    var el = els[i];
    el.classList.add("active"); el.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", el.id);
    el.scrollIntoView({ block: "nearest" });
  }

  function choose(o, opts) {
    opts = opts || {};
    if (!o) return;
    if (o.type === "query") { input.value = o.q; commit(o.q); }
    else if (o.type === "cat") { addRecent(input.value); go({ cat: o.cat, q: "" }); input.blur(); }
    else if (o.type === "all") commit(input.value);
    else if (o.type === "item") {
      addRecent(input.value);
      closeSuggest();
      openItem(o.key);
    }
  }

  function commit(q) {
    q = (q || "").trim();
    addRecent(q);
    go({ q: q, cat: state.cat });
    if (isNarrow()) input.blur();
  }

  function addRecent(q) {
    q = (q || "").trim();
    if (q.length < 2) return;
    recentQ = [q].concat(recentQ.filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); })).slice(0, 8);
    store.set("recent", recentQ);
  }

  var liveTimer;
  input.addEventListener("input", function () {
    syncClear();
    buildSuggest();
    // Results already on screen update live; the home page waits for Enter so the layout doesn't jump.
    if (currentMode() === "search" || currentMode() === "cat") {
      clearTimeout(liveTimer);
      liveTimer = setTimeout(function () {
        var q = input.value.trim();
        if (q === state.q) return;
        state.q = q; state.limit = 40; state.sec = "all"; state.type = "all"; state.showAll = false;
        writeURL(false);
        render();
      }, 140);
    }
  });
  input.addEventListener("blur", function () { document.documentElement.classList.remove("q-focus"); });
  input.addEventListener("focus", function () {
    // The search box is sticky; this stops the browser scrolling the page when it brings the caret into view.
    document.documentElement.classList.add("q-focus");
    buildSuggest();
    // On phones, slide the hero away so the suggestions have room above the keyboard.
    if ((isNarrow() || isTouch()) && currentMode() === "home") {
      // Scroll until the search bar reaches its pinned position (works whether or not the top bar is pinned too).
      var hero = $("#hero"), band = $("#searchband");
      var pinAt = hero.offsetTop + hero.offsetHeight - (parseFloat(getComputedStyle(band).top) || 0);
      if (window.scrollY < pinAt - 1) window.scrollTo({ top: pinAt, behavior: "smooth" });
    }
  });
  input.addEventListener("keydown", function (e) {
    var open = !suggest.hidden;
    if (e.key === "ArrowDown") { e.preventDefault(); if (!open) buildSuggest(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (open) setActive(active - 1); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0) choose(options[active]);
      else if (input.value.trim()) commit(input.value);
    } else if (e.key === "Escape") {
      if (open) closeSuggest();
      else if (input.value) { input.value = ""; syncClear(); }
      else input.blur();
    } else if (e.key === "Backspace" && !input.value && state.cat && currentMode() !== "saved") {
      unscope();
    } else if (e.key === "Tab") closeSuggest();
  });
  suggest.addEventListener("mousedown", function (e) { if (!e.target.closest("a")) e.preventDefault(); });
  suggest.addEventListener("click", function (e) {
    var a = e.target.closest("[data-action]");
    if (a) {
      var act = a.getAttribute("data-action");
      if (act === "clear-recent") { recentQ = []; store.set("recent", recentQ); buildSuggest(); }
      if (act === "forget") { var fq = a.getAttribute("data-q"); recentQ = recentQ.filter(function (x) { return x !== fq; }); store.set("recent", recentQ); buildSuggest(); }
      return;
    }
    if (e.target.closest("a[data-open]")) { trackOpen(e.target.closest("a").getAttribute("data-open")); closeSuggest(); return; }
    var o = e.target.closest("[data-opt]");
    if (o) choose(options[Array.prototype.indexOf.call(suggest.querySelectorAll("[data-opt]"), o)]);
  });
  suggest.addEventListener("mousemove", function (e) {
    var o = e.target.closest("[data-opt]");
    if (!o) return;
    var i = Array.prototype.indexOf.call(suggest.querySelectorAll("[data-opt]"), o);
    if (i !== active) setActive(i);
  });
  document.addEventListener("mousedown", function (e) { if (!e.target.closest("#search")) closeSuggest(); });
  clearBtn.addEventListener("click", function () {
    input.value = ""; syncClear(); input.focus();
    if (state.q) { go({ q: "", cat: state.cat }, { push: true }); input.focus(); }
  });
  function unscope() {
    var q = input.value.trim();
    go({ cat: null, q: q });
    input.focus();
  }

  // rotating placeholder on the home page
  var phI = 0;
  setInterval(function () {
    if (document.activeElement === input || input.value || state.cat) return;
    var list = placeholders();
    phI = (phI + 1) % list.length;
    input.placeholder = list[phI];
  }, 3200);

  /* ------------------------------------------------------------ preview drawer */
  var drawer = $("#drawer"), drawerBody = $("#drawerBody"), drawerTabs = $("#drawerTabs"), drawerOpenBtn = $("#drawerOpen");
  var lastFocus = null, curDoc = null;

  function openItem(key, fileIdx) {
    var doc = itemByKey.get(key);
    if (!doc) return;
    var fi = typeof fileIdx === "number" ? fileIdx : doc.item.f.findIndex(function (f) { return !f[3]; });
    if (fi < 0) {
      // Nothing published: show it in its category instead
      go({ cat: doc.cats[0], q: "", focus: key });
      toast("That one isn't published on MadAsMaths yet");
      return;
    }
    if (isTouch() || isNarrow() || !canPreview(doc)) {
      window.open(fileUrl(doc.item.f[fi]), "_blank", "noopener");
      trackOpen(key);
      return;
    }
    curDoc = doc;
    lastFocus = document.activeElement;
    $("#drawerTitle").textContent = doc.item.t;
    $("#drawerCrumb").textContent = crumbText(doc.cats[0]);
    var it = doc.item;
    drawerTabs.innerHTML = it.f.length > 1 ? it.f.map(function (f, i) {
      return '<button role="tab" data-tab="' + i + '"' + (f[3] ? " disabled title=\"" + (f[3] === 2 ? "Available on request from the author" : "Not published yet") + '"' : "") + ">" +
        esc(f[0]) + (f[3] ? " " + (f[3] === 2 ? "on request" : "not published") : f[2] ? ' <span class="muted">' + fmtSize(f[2]) + "</span>" : "") + "</button>";
    }).join("") + '<button class="btn sm btn-ghost" data-action="copy">Copy link</button>' : "";
    drawer.hidden = false;
    document.body.style.overflow = "hidden";
    showFile(fi);
    trackOpen(key);
    setTimeout(function () { $(".drawer [data-action=close-preview].icon-btn").focus(); }, 30);
  }
  function showFile(i) {
    var f = curDoc.item.f[i], ext = extOf(f), url = fileUrl(f);
    drawerTabs.querySelectorAll("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", String(+b.getAttribute("data-tab") === i)); });
    drawerOpenBtn.href = url;
    drawerOpenBtn.setAttribute("data-open", keyOf(curDoc.item));
    drawerOpenBtn.dataset.url = url;
    var src = ext === "pdf" ? url + "#view=FitH&navpanes=0" : ext === "ppt" ? "https://view.officeapps.live.com/op/embed.aspx?src=" + encodeURIComponent(url) : null;
    if (!src) {
      drawerBody.innerHTML = '<div class="drawer-msg"><div><span class="empty"><span class="big">' + ic("zip") + "</span></span><h3>No preview for this file</h3><p>Open it to download.</p>" +
        '<a class="btn btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener">Download ' + fmtSize(f[2]) + "</a></div></div>";
      return;
    }
    drawerBody.innerHTML = '<div class="drawer-msg"><div><span class="spinner"></span><p style="margin-top:12px">Loading ' + (ext === "ppt" ? "slides" : "PDF") + " from madasmaths.com" +
      (f[2] > 8e6 ? " (" + fmtSize(f[2]) + ", this may take a moment)" : "") + "…</p></div></div>" +
      '<iframe title="' + esc(curDoc.item.t + " – " + f[0]) + '" src="' + esc(src) + '" style="opacity:0"></iframe>';
    var fr = drawerBody.querySelector("iframe");
    var show = function () { fr.style.opacity = "1"; };
    fr.addEventListener("load", show);
    setTimeout(show, 5000);
  }
  function closePreview() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    drawerBody.innerHTML = "";
    document.body.style.overflow = "";
    curDoc = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  drawer.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tab]");
    if (t && !t.disabled) { showFile(+t.getAttribute("data-tab")); return; }
    var a = e.target.closest("[data-action]");
    if (!a) return;
    if (a.getAttribute("data-action") === "close-preview") closePreview();
    if (a.getAttribute("data-action") === "copy") copyLink(drawerOpenBtn.dataset.url);
  });
  drawer.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var f = drawer.querySelectorAll("button:not([disabled]), a[href], iframe");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function copyLink(url) {
    var done = function () { toast("Link copied"); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt("Copy this link:", url); });
    else prompt("Copy this link:", url);
  }

  function trackOpen(key) {
    if (!key) return;
    opened = [key].concat(opened.filter(function (k) { return k !== key; })).slice(0, 12);
    store.set("opened", opened);
  }

  /* ------------------------------------------------------------ global events */
  document.addEventListener("click", function (e) {
    var t = e.target;
    var nav = t.closest("[data-nav]");
    if (nav && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      var kind = nav.getAttribute("data-nav");
      if (kind === "home") go({ q: "", cat: null });
      else if (kind === "saved") go({ view: "saved", q: "", cat: null });
      else if (kind === "cat") go({ cat: nav.getAttribute("data-cat"), q: "", focus: nav.getAttribute("data-focus") || null });
      return;
    }
    var openA = t.closest("a[data-open]");
    if (openA && !openA.closest("#suggest")) trackOpen(openA.getAttribute("data-open"));
    var qBtn = t.closest("[data-q]");
    if (qBtn && !qBtn.closest("#suggest")) { input.value = qBtn.getAttribute("data-q"); commit(input.value); return; }
    var a = t.closest("[data-action]");
    if (!a || a.closest("#suggest") || a.closest("#drawer")) return;
    var act = a.getAttribute("data-action"), key = a.getAttribute("data-key");
    if (act === "preview") openItem(key);
    else if (act === "save") toggleSave(key);
    else if (act === "more") { state.limit += 40; render(); }
    else if (act === "filter") { state[a.getAttribute("data-kind")] = a.getAttribute("data-val"); if (a.getAttribute("data-kind") === "sec") state.type = "all"; state.limit = 40; writeURL(false); render(); }
    else if (act === "show-all") { state.showAll = true; writeURL(false); render(); }
    else if (act === "unscope") unscope();
    else if (act === "focus") { input.focus(); }
    else if (act === "close-nav") closeNav();
    else if (act === "paper-group") {
      paperGroup = a.getAttribute("data-group"); store.set("paperGroup", paperGroup); render();
      var again = view.querySelector('[data-action="paper-group"][aria-pressed="true"]'); if (again) again.focus({ preventScroll: true });
    }
    else if (act === "clear-opened") { opened = []; store.set("opened", opened); render(); }
    else if (act === "clear-saved") { if (confirm("Remove all saved files?")) { saved.clear(); store.set("saved", []); render(); } }
  });
  view.addEventListener("change", function (e) {
    if (e.target.matches("[data-action=hide-soon]")) { hideSoonPapers = e.target.checked; store.set("hideSoon", hideSoonPapers); render(); }
  });
  function toggleSave(key) {
    if (saved.has(key)) { saved.delete(key); toast("Removed from saved"); }
    else { saved.add(key); toast("Saved"); }
    store.set("saved", Array.from(saved));
    document.querySelectorAll('.star-btn[data-key="' + (window.CSS && CSS.escape ? CSS.escape(key) : key) + '"]').forEach(function (b) {
      var on = saved.has(key);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Remove from saved" : "Save for later");
      b.title = on ? "Saved" : "Save for later";
    });
    syncSidebar();
    if (currentMode() === "saved") render();
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !drawer.hidden) { closePreview(); return; }
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) { closeNav(); return; }
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault();
      input.focus(); input.select();
    }
  });
  window.addEventListener("popstate", function () {
    if (ignorePop) { ignorePop = false; return; }
    // Back button while the phone menu is open just closes the menu.
    if (navPushed) { navPushed = false; hideNav(); return; }
    hideNav();
    readURL(); input.value = state.q; syncClear(); closeSuggest(); closePreview(); render();
  });
  window.addEventListener("scroll", function () {
    document.body.classList.toggle("scrolled", window.scrollY > 120);
    fitSuggest();
  }, { passive: true });

  // theme
  var themeBtn = $("#themeBtn");
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function syncTheme() {
    themeBtn.innerHTML = ic(isDark() ? "sun" : "moon");
    themeBtn.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
    // Match the browser's toolbar to the page background.
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.content = isDark() ? "#0b0b0b" : "#ffffff"; });
  }
  themeBtn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    store.set("theme", next);
    syncTheme();
  });

  // mobile nav drawer
  // Opening it adds a history entry, so the phone's Back button/gesture closes the menu instead of leaving the page.
  var menuBtn = $("#menuBtn"), scrim = $("#scrim");
  function navIsOpen() { return document.body.classList.contains("nav-open"); }
  function hideNav() {
    if (!navIsOpen()) return;
    document.body.classList.remove("nav-open"); scrim.hidden = true; menuBtn.setAttribute("aria-expanded", "false");
  }
  function popSilently() {
    ignorePop = true;
    setTimeout(function () { ignorePop = false; }, 600);
    history.back();
  }
  function openNav() {
    if (navIsOpen()) return;
    closeSuggest();
    document.body.classList.add("nav-open"); scrim.hidden = false; menuBtn.setAttribute("aria-expanded", "true");
    try { history.pushState({ nav: true }, "", location.href); navPushed = true; } catch (e) { navPushed = false; }
    setTimeout(function () { var b = sidebar.querySelector("[data-action=close-nav]"); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  function closeNav() {
    if (!navIsOpen()) return;
    hideNav();
    if (navPushed) { navPushed = false; popSilently(); }
    menuBtn.focus({ preventScroll: true });
  }
  menuBtn.addEventListener("click", function () { if (navIsOpen()) closeNav(); else openNav(); });
  scrim.addEventListener("click", closeNav);
  // swipe the menu to the left to close it
  var swipe = null;
  sidebar.addEventListener("touchstart", function (e) {
    if (navIsOpen() && e.touches.length === 1) swipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  sidebar.addEventListener("touchmove", function (e) {
    if (!swipe) return;
    var dx = e.touches[0].clientX - swipe.x, dy = e.touches[0].clientY - swipe.y;
    if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) { swipe = null; return; }
    if (dx < -60) { swipe = null; closeNav(); }
  }, { passive: true });
  sidebar.addEventListener("touchend", function () { swipe = null; }, { passive: true });

  /* ------------------------------------------------------------ boot */
  menuBtn.innerHTML = ic("menu");
  clearBtn.innerHTML = ic("x");
  fillIcons(document);
  syncTheme();
  var nFiles = CAT.items.reduce(function (a, it) { return a + it.f.filter(function (f) { return !f[3]; }).length; }, 0);
  $("#heroCount").textContent = fmtNum(nFiles);
  $("#genDate").textContent = fmtDate(CAT.generated);
  var nLinked = CAT.items.reduce(function (a, it) { return a + it.f.length; }, 0);
  $("#footStats").textContent = ". It holds " + fmtNum(nLinked) + " links, of which " + fmtNum(nFiles) + " open a file; the rest go to ‘Coming soon’ or ‘Solutions on request’ pages.";
  $("#quick").innerHTML = POPULAR.map(chipHTML).join("");
  renderSidebar();
  readURL();
  if (state.q) input.value = state.q;
  syncClear();
  render();
})();
