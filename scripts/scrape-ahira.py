#!/usr/bin/env python3
"""Download the Ahira magazine catalog, issues, and sumarios into src/data."""

import json
import re
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAGS_PATH = ROOT / "src/data/ahira-mags.json"
ISSUES_PATH = ROOT / "src/data/ahira-issues.json"
UA = "Kiosco/1.0 (hemeroteca argentina; +https://ahira.com.ar/)"
MONTHS = {
    "enero": 1,
    "febrero": 2,
    "marzo": 3,
    "abril": 4,
    "mayo": 5,
    "junio": 6,
    "julio": 7,
    "agosto": 8,
    "septiembre": 9,
    "setiembre": 9,
    "octubre": 10,
    "noviembre": 11,
    "diciembre": 12,
}


def fetch(url: str) -> str:
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "text/html",
            "Accept-Language": "es-AR,es;q=0.9",
        },
    )
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                body = response.read().decode("utf-8", "replace")
            if "Security Check" in body and "Solve the example" in body:
                time.sleep(1.2 + attempt)
                continue
            return body
        except Exception as error:
            last = error
            time.sleep(0.8 + attempt)
    raise RuntimeError(f"{url} {last}")


def text_of(fragment: str) -> str:
    raw = re.sub(r"<br\s*/?>", "\n", fragment, flags=re.I)
    raw = re.sub(r"<[^>]+>", " ", raw)
    raw = unescape(raw)
    return re.sub(r"[ \t]+", " ", raw).strip()


def years_in(value: str) -> list[int]:
    return [int(item) for item in re.findall(r"(?:18|19|20)\d{2}", value)]


def month_in(value: str) -> int | None:
    lowered = value.lower()
    for name, number in MONTHS.items():
        if name in lowered:
            return number
    return None


def page_count(html: str) -> int:
    match = re.search(r"Página\s+\d+\s+de\s+(\d+)", html)
    return int(match.group(1)) if match else 1


def catalog() -> list[dict]:
    first = fetch("https://ahira.com.ar/revistas/")
    pages = page_count(first)
    htmls = [first]
    if pages > 1:
        with ThreadPoolExecutor(max_workers=4) as pool:
            futures = {
                pool.submit(fetch, f"https://ahira.com.ar/revistas/page/{page}/"): page
                for page in range(2, pages + 1)
            }
            ordered = {}
            for future in as_completed(futures):
                ordered[futures[future]] = future.result()
        for page in range(2, pages + 1):
            htmls.append(ordered[page])
    mags = []
    seen = set()
    for html in htmls:
        for block in re.findall(
            r'<article id="post-\d+" class="[^"]*type-publication[^"]*"[\s\S]*?</article>',
            html,
        ):
            link = re.search(r'href="https://ahira.com.ar/revistas/([^"/]+)/"', block)
            image = re.search(r'<img[^>]+src="([^"]+)"', block)
            title = re.search(r'class="title">([\s\S]*?)</div>', block)
            excerpt = re.search(r'class="excerpt">([\s\S]*?)</div>', block)
            if not link or not title:
                continue
            slug = link.group(1)
            if slug in seen or slug == "page":
                continue
            seen.add(slug)
            lines = [line.strip() for line in text_of(title.group(1)).split("\n") if line.strip()]
            name = lines[0]
            span = lines[1] if len(lines) > 1 else ""
            found = years_in(span)
            blurb = text_of(excerpt.group(1)) if excerpt else ""
            if not found:
                found = years_in(blurb)
            mags.append(
                {
                    "slug": slug,
                    "name": name,
                    "years": span,
                    "from": min(found) if found else 0,
                    "to": max(found) if found else 0,
                    "blurb": blurb[:280],
                    "cover": image.group(1) if image else "",
                }
            )
    mags.sort(key=lambda item: item["name"].lower())
    return mags


def issues_of(slug: str) -> list[dict]:
    first = fetch(f"https://ahira.com.ar/revistas/{slug}/")
    pages = page_count(first)
    htmls = [first]
    for page in range(2, pages + 1):
        htmls.append(fetch(f"https://ahira.com.ar/revistas/{slug}/page/{page}/"))
    issues = []
    seen = set()
    for html in htmls:
        for block in re.findall(
            r'<article id="post-\d+" class="[^"]*type-copies[^"]*"[\s\S]*?</article>',
            html,
        ):
            url = re.search(r'href="(https://ahira.com.ar/ejemplares/[^"]+)"', block)
            pdf = re.search(r'href="(https://[^"]+\.pdf)"', block, flags=re.I)
            image = re.search(r'<img[^>]+src="([^"]+)"', block)
            date = re.search(r'class="date">([\s\S]*?)</div>', block)
            subtitle = re.search(r'class="subtitle">([\s\S]*?)</div>', block)
            if not url:
                continue
            link = url.group(1).split("?")[0]
            if link in seen:
                continue
            seen.add(link)
            label = text_of(subtitle.group(1)) if subtitle else ""
            when = text_of(date.group(1)) if date else ""
            found = years_in(when) or years_in(label)
            issues.append(
                {
                    "t": label or when or slug,
                    "d": when,
                    "y": found[0] if found else 0,
                    "m": month_in(when) or 0,
                    "pdf": pdf.group(1) if pdf else "",
                    "img": image.group(1) if image else "",
                    "url": link,
                    "s": "",
                }
            )
    return issues


def sumario(url: str) -> str:
    html = fetch(url)
    match = re.search(r'class="single-content[^"]*">([\s\S]*?)</div>', html)
    if not match:
        return ""
    raw = re.sub(r"<br\s*/?>", "\n", match.group(1), flags=re.I)
    raw = re.sub(r"</p>", "\n", raw, flags=re.I)
    raw = re.sub(r"<[^>]+>", " ", raw)
    raw = unescape(raw)
    raw = re.sub(r"[ \t]+\n", "\n", raw)
    raw = re.sub(r"\n{2,}", "\n", raw)
    raw = re.sub(r"[ \t]{2,}", " ", raw).strip()
    return raw[:2400]


def main() -> None:
    mags = catalog()
    print(f"magazines {len(mags)}", flush=True)
    MAGS_PATH.write_text(json.dumps(mags, ensure_ascii=False), encoding="utf-8")
    done: dict[str, list] = {}
    if ISSUES_PATH.exists():
        previous = json.loads(ISSUES_PATH.read_text(encoding="utf-8"))
        if isinstance(previous, dict):
            done = previous
    pending = [mag for mag in mags if mag["slug"] not in done]
    print(f"pending magazines {len(pending)}", flush=True)

    def one(mag: dict) -> tuple[str, list]:
        rows = issues_of(mag["slug"])
        for row in rows:
            try:
                row["s"] = sumario(row["url"])
            except Exception:
                row["s"] = ""
        return mag["slug"], rows

    with ThreadPoolExecutor(max_workers=3) as pool:
        futures = [pool.submit(one, mag) for mag in pending]
        finished = 0
        for future in as_completed(futures):
            slug, rows = future.result()
            done[slug] = rows
            finished += 1
            if finished % 5 == 0 or finished == len(pending):
                ISSUES_PATH.write_text(json.dumps(done, ensure_ascii=False), encoding="utf-8")
                print(f"saved {finished}/{len(pending)} {slug} issues {len(rows)}", flush=True)
    counts = {slug: len(rows) for slug, rows in done.items()}
    for mag in mags:
        mag["issues"] = counts.get(mag["slug"], 0)
    MAGS_PATH.write_text(json.dumps(mags, ensure_ascii=False), encoding="utf-8")
    print("done", sum(counts.values()), "issues", flush=True)


if __name__ == "__main__":
    main()
