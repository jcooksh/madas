#!/usr/bin/env python3
"""Turn data/files.json (raw crawl) into data/catalog.json (what the website loads).

- groups related files into one item (paper + solutions + mark scheme,
  booklet + student version, ...)
- turns file names into readable titles ("m3_m5_s.h.m" -> "Simple Harmonic Motion")
- attaches categories, tags and hidden search keywords

Usage:  python3 scripts/build.py
"""
import json, re, datetime
from collections import OrderedDict, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://madasmaths.com/archive/"

# --------------------------------------------------------------------------- categories
SECTIONS = [
    {"id": "booklets", "name": "Maths Booklets", "short": "Booklets",
     "desc": "Topic booklets full of exam-style questions. The full version of each booklet "
             "includes answers and worked solutions; the student version is questions only."},
    {"id": "papers", "name": "IYGB Practice Papers", "short": "Practice papers",
     "desc": "Full practice papers with model solutions, A to Z for each module."},
    {"id": "project", "name": "Project Maths", "short": "Project Maths",
     "desc": "A large library of PowerPoint lessons, starters and problems for ages 11–16 "
             "(KS3 / GCSE). Schools need a licence from the author for classroom use."},
    {"id": "various", "name": "Various", "short": "Various",
     "desc": "Other uploads."},
]

DIFF_NOTE = ("Papers A–R are standard difficulty (later papers are usually harder), "
             "S and T are extremely hard, and U–Z are hard.")

# (page id, cat id, section, group, short name, full name, description, extra keywords)
CATS = [
    # ---- booklets
    ("maths_booklets_elementary_topics", "elementary", "booklets", "Elementary Topics", "Elementary Topics", "Elementary Topics",
     "For able GCSE students, and introductory work for A Level.", "gcse basics"),
    ("maths_booklets_basic_topics_calculus", "basic-calculus", "booklets", "Basic Topics", "Calculus", "Basic Topics · Calculus",
     "First-year (AS) A Level calculus, or a calculus introduction for degrees that don't require A Level maths.", "as year 1 calculus"),
    ("maths_booklets_basic_topics_various", "basic-various", "booklets", "Basic Topics", "Various", "Basic Topics · Various",
     "Enrichment for very able GCSE students and the first-year (AS) non-calculus A Level material.", "as year 1 gcse"),
    ("maths_booklets_standard_topics_integration", "standard-integration", "booklets", "Standard Topics", "Integration", "Standard Topics · Integration",
     "Second-year A Level integral calculus; also good revision for undergraduates.", "a level year 2 integration calculus"),
    ("maths_booklets_standard_topics_trigonometry", "standard-trigonometry", "booklets", "Standard Topics", "Trigonometry", "Standard Topics · Trigonometry",
     "First- and second-year A Level trigonometry.", "a level trig"),
    ("maths_booklets_standard_topics_various", "standard-various", "booklets", "Standard Topics", "Various", "Standard Topics · Various",
     "Second-year A Level material other than integration and trigonometry.", "a level year 2"),
    ("maths_booklets_further_topics_integration", "further-integration", "booklets", "Further Topics", "Integration", "Further Topics · Integration",
     "A Level Further Maths integration and differential equations.", "further maths integration"),
    ("maths_booklets_further_topics_linear_algebra", "further-linear-algebra", "booklets", "Further Topics", "Linear Algebra", "Further Topics · Linear Algebra",
     "Vectors and matrices for A Level Maths, Further Maths and undergraduates.", "further maths vectors matrices"),
    ("maths_booklets_further_topics_various", "further-various", "booklets", "Further Topics", "Various", "Further Topics · Various",
     "A Level Further Maths topics beyond integration and linear algebra.", "further maths"),
    ("maths_booklets_advanced_topics", "advanced", "booklets", "Advanced Topics", "Advanced Topics", "Advanced Topics",
     "University-level topics for students heading into, or studying, maths, science or engineering degrees.", "university undergraduate degree"),
    ("maths_booklets_mechanics", "mechanics", "booklets", "Applied", "Mechanics", "Mechanics",
     "Mechanics for A Level Maths and Further Maths. Tags show the old M1–M6 modules each booklet covers.", "applied mechanics"),
    ("maths_booklets_statistics", "statistics", "booklets", "Applied", "Statistics", "Statistics",
     "Statistics for A Level Maths and Further Maths.", "applied statistics stats"),
    # ---- papers
    ("iygb_practice_papers_mp1_practice_papers", "mp1", "papers", "A Level · 2019 spec", "MP1", "MP1 Practice Papers",
     "Pure maths, grouped so MP1 papers also suit students sitting the AS pure paper. Follows the Pearson/Edexcel 2017+ syllabus.", "pure 1 year 1 as"),
    ("iygb_practice_papers_mp2_practice_papers", "mp2", "papers", "A Level · 2019 spec", "MP2", "MP2 Practice Papers",
     "Pure maths (second paper). Follows the Pearson/Edexcel 2017+ syllabus.", "pure 2 year 2"),
    ("iygb_practice_papers_syn_practice_papers", "syn", "papers", "A Level · 2019 spec", "SYN", "SYN Practice Papers",
     "Synoptic pure papers covering MP1 and MP2 together, generally harder than the standard A–R MP1/MP2 papers. Suit any exam board.", "synoptic pure"),
    ("iygb_practice_papers_mms_practice_papers", "mms", "papers", "A Level · 2019 spec", "MMS", "MMS Practice Papers",
     "Mechanics and statistics (the applied paper). These are out of 150 marks rather than 100, so topic coverage is exhaustive.", "mechanics statistics applied"),
    ("iygb_practice_papers_fp1_practice_papers", "fp1", "papers", "A Level · 2019 spec", "FP1", "FP1 Practice Papers",
     "Further Pure 1. Follows the Pearson/Edexcel 2017+ syllabus.", "further pure 1 further maths"),
    ("iygb_practice_papers_fp2_practice_papers", "fp2", "papers", "A Level · 2019 spec", "FP2", "FP2 Practice Papers",
     "Further Pure 2. Follows the Pearson/Edexcel 2017+ syllabus.", "further pure 2 further maths"),
    ("iygb_practice_papers_fp3_practice_papers", "fp3", "papers", "A Level · 2019 spec", "FP3", "FP3 Practice Papers",
     "Further Pure 3. Follows the Pearson/Edexcel 2017+ syllabus.", "further pure 3 further maths"),
    ("iygb_practice_papers_fp4_practice_papers", "fp4", "papers", "A Level · 2019 spec", "FP4", "FP4 Practice Papers",
     "Further Pure 4. Follows the Pearson/Edexcel 2017+ syllabus.", "further pure 4 further maths"),
    ("iygb_practice_papers_synf_practice_papers", "synf", "papers", "A Level · 2019 spec", "SYNF", "SYNF Practice Papers",
     "Synoptic Further Pure papers, generally harder than the standard A–R FP1–FP4 papers. Suit any exam board.", "synoptic further pure further maths"),
    ("iygb_practice_papers_fs1_practice_papers", "fs1", "papers", "A Level · 2019 spec", "FS1", "FS1 Practice Papers",
     "Further Statistics 1.", "further statistics 1 further maths stats"),
    ("iygb_practice_papers_fs2_practice_papers", "fs2", "papers", "A Level · 2019 spec", "FS2", "FS2 Practice Papers",
     "Further Statistics 2.", "further statistics 2 further maths stats"),
    ("iygb_practice_papers_fm1_practice_papers", "fm1", "papers", "A Level · 2019 spec", "FM1", "FM1 Practice Papers",
     "Further Mechanics 1.", "further mechanics 1 further maths"),
    ("iygb_practice_papers_fm2_practice_papers", "fm2", "papers", "A Level · 2019 spec", "FM2", "FM2 Practice Papers",
     "Further Mechanics 2.", "further mechanics 2 further maths"),
    ("iygb_practice_papers_c1_practice_papers", "c1", "papers", "Core · 2005 spec", "C1", "C1 Practice Papers",
     "Core 1 for the Pearson/Edexcel 2005 syllabus. Slightly harder than the real exams. Most have guide mark schemes.", "core 1 old spec legacy"),
    ("iygb_practice_papers_c2_practice_papers", "c2", "papers", "Core · 2005 spec", "C2", "C2 Practice Papers",
     "Core 2 for the Pearson/Edexcel 2005 syllabus. Slightly harder than the real exams. Most have guide mark schemes.", "core 2 old spec legacy"),
    ("iygb_practice_papers_c3_practice_papers", "c3", "papers", "Core · 2005 spec", "C3", "C3 Practice Papers",
     "Core 3 for the Pearson/Edexcel 2005 syllabus. Slightly harder than the real exams.", "core 3 old spec legacy"),
    ("iygb_practice_papers_c4_practice_papers", "c4", "papers", "Core · 2005 spec", "C4", "C4 Practice Papers",
     "Core 4 for the Pearson/Edexcel 2005 syllabus. Slightly harder than the real exams.", "core 4 old spec legacy"),
    ("iygb_practice_papers_sp_practice_papers", "sp", "papers", "Special & Extension", "SP", "SP Special Papers",
     "Extremely hard papers on the C1–C4 syllabus for very able students. Solutions are available on request from the author (max 3 sets per request).", "special hard challenge"),
    ("iygb_practice_papers_spx_practice_papers", "spx", "papers", "Special & Extension", "SPX", "SPX Extension Papers",
     "Extremely hard papers on the Maths / Further Maths pure syllabi. Solutions are available on request from the author (max 3 sets per request).", "special extension hard challenge"),
    ("iygb_practice_papers_m456_practice_papers", "m456", "papers", "Special & Extension", "M456", "M456 Practice Papers",
     "The old M4, M5 and M6 mechanics modules: relative motion, rotational motion, variable mass, polar coordinates and more.", "mechanics m4 m5 m6"),
    ("iygb_practice_papers_mathmeth1_practice_papers", "mm1", "papers", "University methods", "Methods 1", "Mathematical Methods 1",
     "First year, first semester of a maths, engineering or science degree. Topics are listed on each paper's cover.", "undergraduate university degree year 1 mathmeth"),
    ("iygb_practice_papers_mathmeth2_practice_papers", "mm2", "papers", "University methods", "Methods 2", "Mathematical Methods 2",
     "First year, second semester of a maths, engineering or science degree.", "undergraduate university degree year 1 mathmeth"),
    ("iygb_practice_papers_mathmeth3_practice_papers", "mm3", "papers", "University methods", "Methods 3", "Mathematical Methods 3",
     "Second year of a maths, engineering or science degree.", "undergraduate university degree year 2 mathmeth"),
    ("iygb_practice_papers_mathmeth4_practice_papers", "mm4", "papers", "University methods", "Methods 4", "Mathematical Methods 4",
     "Second year of a maths, engineering or science degree.", "undergraduate university degree year 2 mathmeth"),
    # ---- project maths
    ("project_maths_read_me_first", "pm-readme", "project", "Start here", "Read Me First", "Read Me First",
     "Start here: how the Project Maths presentations work, plus the fonts they need.", "fonts instructions"),
    ("project_maths_lessons_algebra", "pm-lessons-algebra", "project", "Lessons", "Algebra", "Lessons · Algebra",
     "Lessons on algebraic topics.", "lesson"),
    ("project_maths_lessons_number", "pm-lessons-number", "project", "Lessons", "Number", "Lessons · Number",
     "Lessons on number topics.", "lesson"),
    ("project_maths_lessons_shape_space_measure", "pm-lessons-shape", "project", "Lessons", "Shape, Space & Measure", "Lessons · Shape, Space & Measure",
     "Lessons on shape, space and measure (geometry).", "lesson geometry"),
    ("project_maths_lessons_data_handling", "pm-lessons-data", "project", "Lessons", "Data Handling", "Lessons · Data Handling",
     "Lessons on statistics and probability.", "lesson statistics probability"),
    ("project_maths_lessons_other", "pm-lessons-other", "project", "Lessons", "Other", "Lessons · Other",
     "Miscellaneous, often thought-provoking or 'fun' lessons.", "lesson fun"),
    ("project_maths_starters_algebra", "pm-starters-algebra", "project", "Starters", "Algebra", "Starters · Algebra",
     "Short activities, good for revision, on algebra.", "starter"),
    ("project_maths_starters_number", "pm-starters-number", "project", "Starters", "Number", "Starters · Number",
     "Short activities, good for revision, on number.", "starter"),
    ("project_maths_starters_shape_space_measure", "pm-starters-shape", "project", "Starters", "Shape, Space & Measure", "Starters · Shape, Space & Measure",
     "Short activities, good for revision, on shape, space and measure.", "starter geometry"),
    ("project_maths_starters_data_handling", "pm-starters-data", "project", "Starters", "Data Handling", "Starters · Data Handling",
     "Short activities, good for revision, on statistics and probability.", "starter statistics probability"),
    ("project_maths_starters_other", "pm-starters-other", "project", "Starters", "Other", "Starters · Other",
     "Short activities on miscellaneous topics.", "starter"),
    ("project_maths_exam_questions", "pm-exam-questions", "project", "More", "Exam Questions", "Exam Questions",
     "Presentations of exam questions on key GCSE topics.", "gcse exam"),
    ("project_maths_problems", "pm-problems", "project", "More", "Problems", "Problems",
     "Thought-provoking problems and puzzles.", "problem puzzle"),
    ("project_maths_investigations", "pm-investigations", "project", "More", "Investigations", "Investigations",
     "Investigative lessons on a variety of topics.", "investigation"),
    # ---- various
    ("various_temporary", "temporary", "various", "", "Temporary", "Temporary Uploads",
     "Files the author has uploaded temporarily (no descriptive names).", "temp"),
]

PAPER_CATS = {c[1] for c in CATS if c[2] == "papers"}
SERIES_PREFIX = {"mm1": "mathmeth1", "mm2": "mathmeth2", "mm3": "mathmeth3", "mm4": "mathmeth4"}
DIFFICULTY_SERIES = {"c1", "c2", "c3", "c4", "mp1", "mp2", "mms", "fp1", "fp2", "fp3", "fp4",
                     "fs1", "fs2", "fm1", "fm2", "m456"}

# --------------------------------------------------------------------------- titles
SMALL = {"a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or",
         "the", "to", "under", "using", "with", "via", "vs", "per"}
UPPER = {"odes": "ODEs", "pdes": "PDEs", "3d": "3D", "2d": "2D", "gcse": "GCSE", "lcm": "LCM",
         "hcf": "HCF", "iqr": "IQR", "bidmas": "BIDMAS", "shm": "SHM", "i": "I", "ii": "II",
         "iii": "III", "dvds": "DVDs", "pi": "Pi", "etc": "etc.",
         "introorstarter": "(intro / starter)", "introorproblem": "(intro / problem)"}
TYPOS = {"coodinates": "coordinates", "cordinates": "coordinates", "diffeentiation": "differentiation",
         "tranformations": "transformations", "tranformation": "transformation",
         "simulataneous": "simultaneous", "simulateneous": "simultaneous", "simult": "simultaneous",
         "eratoshenes": "eratosthenes", "pecentages": "percentages", "gsce": "gcse",
         "tesselation": "tessellation", "boufon": "buffon", "stater": "starter",
         "oddoneout": "odd one out", "decomp": "decomposition", "herons": "heron's"}
PHRASES = [  # applied to the underscore form before splitting
    (r"\bs\.h\.m\b", "simple_harmonic_motion"),
    (r"\bco_ordinates\b", "coordinates"), (r"\bco_ords\b", "coordinates"),
    (r"\bcum_freq\b", "cumulative_frequency"), (r"\bvol_surface\b", "volume_and_surface_area"),
    (r"\brot_symmetry\b", "rotational_symmetry"), (r"\bf_e_v\b", "faces_edges_vertices"),
    (r"\bsig_figures\b", "significant_figures"), (r"\badd_sub\b", "addition_and_subtraction"),
    (r"\bmulti_divide\b", "multiplication_and_division"), (r"\bmulti_by\b", "multiply_by"), (r"\bmultiply_divide\b", "multiplication_and_division"),
    (r"\bsub_into_temp\b", "substitution_into_temperature"), (r"\binc_\b", "including_"),
    (r"\bintro_or_starter\b", "introorstarter"), (r"\bintro_or_problem\b", "introorproblem"),
    (r"\by10_", "year_10_"), (r"\bt_distribution\b", "t-distribution"), (r"\bz_transforms\b", "z-transforms"),
    (r"\bd_operator\b", "d-operator"), (r"\br_transformations\b", "r-transformations"),
    (r"\bpart_([ab])\b", lambda m: "part_" + m.group(1).upper()),
    (r"\bpart_(\d)\b", r"part_\1"),
    (r"\bdiagonalization\b", "diagonalisation"),
    (r"%s", "percentages"),
]


# Underscores separate words in file names, but regex \b treats "_" as part of a
# word, so swap \b for explicit "not a letter/digit" look-arounds.
def _bounded(pat):
    head, sep, tail = pat.partition(r"\b")
    if not sep:
        return pat
    if r"\b" in tail:
        mid, _, end = tail.rpartition(r"\b")
        return head + r"(?<![a-z0-9])" + mid + r"(?![a-z0-9])" + end
    return head + r"(?<![a-z0-9])" + tail


PHRASES = [(re.compile(_bounded(p)), r) for p, r in PHRASES]


def fix_typos(s):
    return "_".join(TYPOS.get(w, w) for w in s.split("_"))


def pretty(base):
    s = base.lower().strip("_ ").replace(" ", "_")
    s = fix_typos(s)
    for pat, rep in PHRASES:
        s = pat.sub(rep, s)
    words = [w for w in s.split("_") if w]
    out = []
    for i, w in enumerate(words):
        if w in UPPER:
            out.append(UPPER[w])
        elif "-" in w:
            out.append("-".join(p if p.isupper() else (p.upper() if len(p) == 1 else p.capitalize()) for p in w.split("-")))
        elif w.startswith("("):
            out.append(w)
        elif i > 0 and w in SMALL:
            out.append(w)
        elif re.fullmatch(r"\d+(st|nd|rd|th)", w) or re.fullmatch(r"[\d.%]+", w):
            out.append(w)
        elif w.isupper():
            out.append(w)
        else:
            out.append(w[:1].upper() + w[1:])
    t = " ".join(out)
    t = re.sub(r"\s+", " ", t).strip()
    # "t-Distribution" style fix-ups
    t = t.replace(" a Level", " A Level")
    t = t.replace("T-Distribution", "t-Distribution").replace("D-Operator", "D Operator").replace("R-Transformations", "R Transformations")
    return t


def tokens(s):
    return " ".join(w for w in re.split(r"[^a-z0-9]+", s.lower()) if w)


# --------------------------------------------------------------------------- build
def main():
    files = json.loads((ROOT / "data" / "files.json").read_text())
    page_to_cat = {"archive_" + c[0] + ".html": c for c in CATS}
    page_to_cat["various_temporary.html"] = next(c for c in CATS if c[1] == "temporary")

    by_cat = defaultdict(list)
    for f in files:
        c = page_to_cat.get(f["page"])
        if not c:
            raise SystemExit(f"no category for page {f['page']}")
        by_cat[c[1]].append(f)

    def flag(f):
        p = f.get("placeholder")
        return 0 if not p else (2 if p == "on-request" else 1)

    def fentry(label, f, force_flag=None):
        path = f["url"].replace(BASE, "")
        fl = flag(f) if force_flag is None else (force_flag if flag(f) else 0)
        return [label, path, f.get("size") or 0, fl]

    items = []
    for c in CATS:
        page, cid, section, group, short, full, desc, extra = c
        fs = by_cat.get(cid, [])
        catkw = f"{full} {group} {extra}"
        if section == "papers":
            prefix = SERIES_PREFIX.get(cid, cid)
            papers = OrderedDict()
            for f in fs:
                m = re.fullmatch(rf"{prefix}_([a-z])(?:_(solutions|marks))?\.pdf", f["file"])
                if not m:
                    raise SystemExit(f"unexpected paper file {f['file']}")
                papers.setdefault(m.group(1), {})[m.group(2) or "paper"] = f
            for letter, parts in papers.items():
                L = letter.upper()
                fl = []
                on_request = cid in ("sp", "spx")
                if "paper" in parts:
                    fl.append(fentry("Paper", parts["paper"]))
                if "solutions" in parts:
                    fl.append(fentry("Solutions", parts["solutions"], 2 if on_request else None))
                if "marks" in parts:
                    fl.append(fentry("Mark scheme", parts["marks"]))
                tags = []
                if cid in DIFFICULTY_SERIES:
                    tags.append("Very hard" if L in "ST" else ("Hard" if L >= "U" else "Standard"))
                kw = f"{cid} {prefix} {short} paper {L} {catkw}"
                items.append({"t": f"{short} Paper {L}", "c": [cid], "k": "paper", "l": L,
                              "tags": tags, "kw": tokens(kw), "f": fl,
                              "m": max((p.get("modified") or "") for p in parts.values())})
        elif section == "booklets":
            groups = OrderedDict()
            for f in fs:
                base = f["file"].rsplit(".", 1)[0]
                variant = "full"
                for suf, v in (("_student_version_condense", "condensed"), ("_student_version", "student")):
                    if base.endswith(suf):
                        base, variant = base[: -len(suf)], v
                        break
                groups.setdefault(base, {})[variant] = f
            for base, parts in groups.items():
                tags, b = [], base
                if section == "booklets" and cid == "mechanics":
                    mods = re.findall(r"^(?:m\d_)+", b)
                    if mods:
                        tags = [x.upper() for x in mods[0].strip("_").split("_")]
                        b = b[len(mods[0]):]
                title = pretty(b)
                if "with_solutions" in b:
                    title = title.replace(" with Solutions", "")
                fl = []
                if "full" in parts:
                    fl.append(fentry("Booklet", parts["full"]))
                if "student" in parts:
                    fl.append(fentry("Student version", parts["student"]))
                if "condensed" in parts:
                    fl.append(fentry("Student (condensed)", parts["condensed"]))
                kw = f"{base} {' '.join(tags)} booklet {catkw}"
                items.append({"t": title, "c": [cid], "k": "booklet", "tags": tags, "kw": tokens(kw),
                              "f": fl, "m": max((p.get("modified") or "") for p in parts.values())})
        else:
            for f in fs:
                base = f["file"].rsplit(".", 1)[0]
                b, tags, extra_kw = base, [], ""
                if section == "project":
                    if b.startswith("investigation_"):
                        b = b[len("investigation_"):]
                        tags.append("Investigation")
                    if not b.rstrip("_").endswith("intro_or_starter"):
                        b = re.sub(r"(_starter)+$", "", b)
                    b = re.sub(r"_stater$", "", b)
                    if cid == "pm-problems":
                        b = re.sub(r"_problem$", "", b)
                    sub = {"pm-problems": "Problem", "pm-exam-questions": "Exam questions",
                           "pm-investigations": "Investigation"}.get(cid)
                    if cid.startswith("pm-starters"):
                        sub = "Starter"
                    elif cid.startswith("pm-lessons"):
                        sub = "Lesson"
                    extra_kw = sub or ""
                title = pretty(b)
                if cid == "temporary":
                    title = "Temporary upload " + base.lstrip("t")
                if f["file"] == "fonts.zip":
                    title = "Fonts for Project Maths"
                label = {"ppt": "Slides", "pdf": "PDF", "zip": "Download"}.get(f["ext"], "File")
                kw = f"{base} {extra_kw} {' '.join(tags)} {catkw} {'powerpoint presentation slides' if f['ext'] == 'ppt' else ''}"
                items.append({"t": title, "c": [cid], "k": "slides" if f["ext"] == "ppt" else ("file" if f["ext"] == "zip" else "booklet"),
                              "tags": tags, "kw": tokens(kw), "f": [fentry(label, f)], "m": f.get("modified") or "",
                              "_size": f.get("size")})

    # merge identical Project Maths files that appear in several categories
    merged, seen = [], {}
    for it in items:
        key = (it["t"].lower(), it.get("_size")) if it.get("_size") and it["c"][0].startswith("pm-") else None
        if key and key in seen:
            first = seen[key]
            for c in it["c"]:
                if c not in first["c"]:
                    first["c"].append(c)
            for t in it["tags"]:
                if t not in first["tags"]:
                    first["tags"].append(t)
            first["kw"] = " ".join(OrderedDict.fromkeys((first["kw"] + " " + it["kw"]).split()))
            continue
        if key:
            seen[key] = it
        merged.append(it)
    for it in merged:
        it.pop("_size", None)
        if not it["tags"]:
            del it["tags"]

    cats = []
    for page, cid, section, group, short, full, desc, extra in CATS:
        its = [i for i in merged if cid in i["c"]]
        avail = sum(1 for i in its if i["f"][0][3] == 0)
        cat = {"id": cid, "s": section, "g": group, "n": short, "full": full, "d": desc,
               "page": ("archive_" if not page.startswith("various") else "") + page + ".html",
               "count": len(its), "avail": avail}
        if cid in DIFFICULTY_SERIES:
            cat["diffNote"] = DIFF_NOTE
        cats.append(cat)

    catalog = {
        "generated": datetime.date.today().isoformat(),
        "base": BASE,
        "sections": SECTIONS,
        "cats": cats,
        "items": merged,
    }
    out = ROOT / "data" / "catalog.js"
    out.write_text("window.MADAS_CATALOG=" + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + ";\n")
    n_files = sum(len(i["f"]) for i in merged)
    print(f"{len(merged)} items ({n_files} files) in {len(cats)} categories -> {out} ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
