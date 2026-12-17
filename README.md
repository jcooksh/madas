# MadAs Finder

A fast, friendly way to find the PDFs on [madasmaths.com](https://madasmaths.com): every
booklet, IYGB practice paper (with solutions and mark schemes) and Project Maths lesson,
in one searchable place.

**Live site: https://jcooksh.github.io/madas/**

**Unofficial.** All materials are © Trifon Madas. Nothing is re-hosted: every button opens the
file straight from madasmaths.com.

## What it does

- **Search that suggests as you type.** Focus the box and you get recent and popular searches.
  Start typing and matching files and categories appear instantly (↑ ↓ Enter work too).
- **Spelling mistakes are fine.** `intergration by prats` finds *Integration by Parts*,
  `hyperbollic funtions` finds *Hyperbolic Functions*, and so on. Plurals and word forms match
  (`integrals` → integration), and so do maths abbreviations (`trig`, `diff eq`, `stats`, `shm`,
  `pythag`, `answers`…).
- **Jump straight to a paper.** `fp1 c`, `mp2 k solutions`, `c 3 b`, `mathmeth 2 a`.
- **Papers grouped properly.** Each paper sits on one card with its Paper, Solutions and Mark scheme.
  Each booklet's full version (with worked solutions) sits next to its student version (questions only).
- **"Coming soon" files flagged.** About 670 links on MadAsMaths are one-page "Coming soon" or
  "Solutions on request" placeholders. They're detected and marked, so you don't click through to nothing.
- **Readable titles.** `m3_m5_s.h.m.pdf` becomes *Simple Harmonic Motion · M3 M5*.
- **Works well on phones.** Large tap targets, a menu you can swipe away (the Back button closes it too),
  suggestions that fit above the on-screen keyboard, and a compact layout for small and sideways screens.
  Add it to your home screen and it gets its own app icon.
- In-page PDF preview (desktop), saved/starred files, recently opened files, dark mode,
  shareable URLs (`?q=…`, `?cat=…`) and the keyboard shortcut `/`.

## Run it locally

It's a static site with no build step:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works.

## Refresh the catalogue

When MadAsMaths adds files, re-crawl and rebuild:

```bash
python3 scripts/crawl.py   # crawls madasmaths.com -> data/files.json (also HEAD-checks every file)
python3 scripts/build.py   # groups files, cleans titles -> data/catalog.js
node tests/search.test.js  # optional: sanity-check search results
```

The crawler is polite: it fetches about 50 HTML pages and sends HEAD requests (4 at a time) to
get file sizes, dates and broken links. It downloads one sample of any suspiciously repeated
file size to detect placeholder PDFs.

## Layout

| Path | What |
| --- | --- |
| `index.html` | Page shell |
| `assets/app.js` | UI: views, autocomplete, preview drawer, saved items |
| `assets/search.js` | Search engine: fuzzy, prefix, stemming, synonyms, paper shortcuts |
| `assets/style.css` | Styles (light and dark) |
| `data/catalog.js` | Generated catalogue the site loads |
| `data/files.json` | Raw crawl output |
| `scripts/` | Crawler and catalogue builder |

## Hosting

Hosted on GitHub Pages from `main` / root, so every push to `main` redeploys the site.
Any other static host works too.
