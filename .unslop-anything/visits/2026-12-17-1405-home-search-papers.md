Dr. Unslopovich's diagnosis
Verdict: A good search engine dressed as a 2023 startup landing page: violet gradients, a glowing pill and a stat row that told students nothing about which papers exist.
Stack: plain HTML, CSS and JS, static (GitHub Pages)
Reviewed: home, search results, a module page (FP1), a booklet category; top tasks "find a paper or booklet" and "open its solutions"; from the running site in the browser at 375, 812x375 and 1280 wide, light and dark
Score before: 15/24 Admitted  Task path 3 · Truth 3 · Native fit 3 · States 3 · Access 3 · Specificity 0
Score after: 20/24 Outpatient  Task path 4 · Truth 4 · Native fit ~3 · States 3 · Access ~3 · Specificity 3
Performance: Not profiled. Static lead: data/catalog.js (522 KB) loads before first render.

Treated (heavy case)
- Tokens: indigo/violet palette, gradients, glow and frosted-glass bars removed; black on white, hairlines, one 6px radius, weights 400 and 600, system fonts (Google Fonts removed)
- Home: gradient headline, eyebrow pill with dot, tips with icon tiles, and the stat tiles removed. Practice papers now show each module as an A–Z strip (published letters link to the paper; unpublished are grey). Booklet and Project Maths category cards became grouped link lists
- Rows: fake file icons and coloured pills removed; meta is "where it lives" then "PDF, 4.8 MB, standard" in words, no middle dots
- Module pages: gradient letter tiles and progress bar replaced by the A–Z strip and a plain list of papers
- Suggestions, sidebar: icon tiles and tracked capitals removed; sentence-case headings
- Category names in scripts/build.py rewritten in sentence case without middle dots; catalogue rebuilt
- App icon and favicon: purple gradient to black

Self-check
1. Cover the logo: the A–Z strips and module codes only fit this product.
2. Neighbour test: a generic "resource finder" would get cards; this gets an exam-paper index.
3. Containers: cards removed everywhere; rows are separated by hairlines.
4. Colours: only the yellow match highlight and the flash on a jumped-to paper.
5. Dots and pills: none left. Unpublished letters use colour plus no border plus screen-reader text.
6. Top task: search box in the same place; paper solutions one tap from a strip letter.
7. Detector: 19 findings before, 0 after. record --check: 4 links gone on purpose (Google Fonts x3, style.css?v=2 bumped to v=3).
8. Fresh look: not run (no sub-agent started).
9. Not checked: 200% zoom, 1920 wide, screen reader pass, real phones, performance.

Rewritten
- index.html hero: "Every MadAsMaths PDF, one search away." -> "Find any MadAsMaths booklet or practice paper" (gradient-text, accent-word)
- index.html eyebrow: "1,712 files from madasmaths.com, all searchable" -> folded into the lede sentence (tracked pill, status-dot)
- app.js home: "Pick up where you left off" -> "Recently opened"; "Search like a pro" tips and "What's in here" stats removed (icon-tile, invented-feeling stat row)
- app.js: "Coming soon" pill -> "not published yet"; "Paper · soon" -> "Paper not published"; "Hide coming soon" -> "Hide the N unpublished papers"
- app.js footer: "Spot a missing file? Re-run scripts/crawl.py." -> catalogue date and link counts in words
- scripts/build.py: "Basic Topics · Calculus" -> "Calculus, basic topics", "Lessons · Algebra" -> "Algebra lessons", "A Level · 2019 spec" -> "A Level, 2019 spec", and sentence case throughout (template-punctuation)
