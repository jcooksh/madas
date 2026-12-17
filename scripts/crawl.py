#!/usr/bin/env python3
"""Crawl madasmaths.com and build data/files.json — an index of every downloadable file.

Usage:  python3 scripts/crawl.py
Re-run whenever MadAsMaths adds new material.
"""
import json, re, sys, time, urllib.request, urllib.parse, urllib.error
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path

BASE = "https://madasmaths.com/"
FILE_EXT = {"pdf", "ppt", "pptx", "doc", "docx", "xls", "xlsx", "zip"}
SKIP_PAGES = {"contact.html", "various_legal.html", "various_gallery.html", "various_useful_links.html", "news.html"}
UA = "Mozilla/5.0 (madas-index crawler)"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""
        self._in_title = False
        self.links = []          # (href, text)
        self._a = None
        self._text = []
        self.bold = []           # bold headings in reading order (pos, text)
        self._b = 0
        self._btext = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "a" and a.get("href"):
            self._a = a["href"]
            self._text = []
        elif tag == "b":
            self._b += 1
            self._btext = []

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "a" and self._a is not None:
            self.links.append((self._a, " ".join("".join(self._text).split())))
            self._a = None
        elif tag == "b" and self._b:
            self._b -= 1
            t = " ".join("".join(self._btext).split())
            if t:
                self.bold.append((len(self.links), t))

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._a is not None:
            self._text.append(data)
        if self._b:
            self._btext.append(data)


def head(item):
    """Fill in size / last-modified / ok for one file with a HEAD request."""
    url = item["url"]
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                item["size"] = int(r.headers.get("Content-Length") or 0)
                lm = r.headers.get("Last-Modified")
                item["modified"] = parsedate_to_datetime(lm).date().isoformat() if lm else ""
                item["ok"] = True
                return
        except urllib.error.HTTPError as e:
            if e.code in (403, 404, 410):
                item["ok"] = False
                return
        except Exception:
            pass
        time.sleep(1 + attempt)
    item["ok"] = None  # unknown (network trouble) - treat as fine


# Sizes of placeholder PDFs seen so far, and what they say.
KNOWN_PLACEHOLDERS = {
    115205: "coming-soon",
    62007: "coming-soon",
    347351: "coming-soon",
    50440: "coming-soon",      # an "availability summary" chart instead of the paper
    150695: "on-request",      # "Solutions available on request"
}


def pdf_pages(data):
    return len(re.findall(rb"/Type\s*/Page(?!s)", data))


def flag_placeholders(files):
    """MadAsMaths uses identical one-page PDFs ("Coming Soon", "Solutions available
    on request") as stand-ins for files that aren't published yet. Any PDF size that
    repeats 3+ times is sampled; if the sample is a single page it's a placeholder."""
    from collections import Counter
    sizes = Counter(f.get("size") for f in files if f["ext"] == "pdf" and f.get("size"))
    for size, n in sizes.items():
        if n < 3:
            continue
        kind = KNOWN_PLACEHOLDERS.get(size)
        if kind is None:
            sample = next(f for f in files if f.get("size") == size)
            try:
                req = urllib.request.Request(sample["url"], headers={"User-Agent": UA})
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = r.read()
            except Exception:
                continue
            if pdf_pages(data) != 1:
                continue
            kind = "coming-soon"
            print(f"  new placeholder size {size} ({n} files, e.g. {sample['file']})")
        for f in files:
            if f.get("size") == size and f["ext"] == "pdf":
                f["placeholder"] = kind
    print(f"  {sum(1 for f in files if f.get('placeholder'))} placeholder files")


def main():
    out = Path(__file__).resolve().parent.parent / "data" / "files.json"
    home = fetch(BASE)
    pages = sorted(set(re.findall(r'href="([a-z0-9_]+\.html)"', home)) - SKIP_PAGES)
    seen_pages, queue = set(), list(pages)
    files, seen_files = [], set()
    while queue:
        page = queue.pop(0)
        if page in seen_pages:
            continue
        seen_pages.add(page)
        try:
            html = fetch(BASE + page)
        except Exception as e:
            print(f"  ! {page}: {e}", file=sys.stderr)
            continue
        p = PageParser()
        p.feed(html)
        crumbs = [c.strip() for c in p.title.split("::")][1:]  # drop "MadAsMaths"
        n_before = len(files)
        for idx, (href, text) in enumerate(p.links):
            path = urllib.parse.urlparse(href).path
            ext = path.rsplit(".", 1)[-1].lower() if "." in path else ""
            if ext in FILE_EXT and not href.startswith("http"):
                url = urllib.parse.quote(urllib.parse.urljoin(BASE + page, href), safe=":/+()',!=;~")
                if url in seen_files:
                    continue
                seen_files.add(url)
                # nearest bold heading before this link that isn't the page heading
                heading = ""
                for pos, t in p.bold:
                    if pos <= idx:
                        heading = t
                files.append({
                    "url": url,
                    "file": urllib.parse.unquote(path.rsplit("/", 1)[-1]),
                    "text": text,
                    "ext": ext,
                    "crumbs": crumbs,
                    "page": page,
                    "heading": heading,
                })
            elif re.fullmatch(r"[a-z0-9_]+\.html", href) and href not in seen_pages and href not in SKIP_PAGES:
                queue.append(href)
        print(f"{page:70s} {len(files) - n_before:4d} files")
        time.sleep(0.2)
    if "--no-head" not in sys.argv:
        print(f"\nChecking {len(files)} files (HEAD)...")
        with ThreadPoolExecutor(max_workers=4) as pool:
            for i, _ in enumerate(pool.map(head, files), 1):
                if i % 250 == 0:
                    print(f"  {i}/{len(files)}")
        bad = [f["url"] for f in files if f.get("ok") is False]
        print(f"  {len(bad)} broken links")
        for b in bad:
            print("   x", b)
    flag_placeholders(files)
    for f in files:
        f["crumbs"] = [" ".join(c.split()) for c in f["crumbs"]]
        f.pop("heading", None)
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(files, indent=0, ensure_ascii=False))
    print(f"\n{len(files)} files from {len(seen_pages)} pages -> {out}")


if __name__ == "__main__":
    main()
