"""
Scrapes all courses from the SDSU course catalog (catalog.sdsu.edu, catoid=12).
Uses async Playwright with parallel workers for fast scraping.
Resumes automatically from an existing CSV.

Output: Backend/data/sdsu_all_courses.csv
"""

import asyncio
import csv
import os
import re
import time

BASE_URL = "https://catalog.sdsu.edu"
CATOID = 12
OUTPUT_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "data", "sdsu_all_courses.csv")
)
SEARCH_URL = (
    f"{BASE_URL}/search_advanced.php"
    f"?cur_cat_oid={CATOID}&search_database=Search&search_db=Search"
    f"&filter%5Bkeyword%5D=%20&filter%5B3%5D=1"
    f"&ecpage=1&ppage=1&spage=1&tpage=1"
)

WORKERS = 8          # parallel browser pages for detail fetching
PAGE_DELAY = 0.3     # pause between list-page navigations
DETAIL_DELAY = 0.1   # pause after each detail page per worker

COURSE_CODE_RE = re.compile(r"^([A-Z][A-Z ]{0,8}\d+[A-Z]?W?)\s*-\s*(.+)$")
FIELDNAMES = ["course_code", "course_title", "units", "prerequisites",
              "description", "catalog_url", "coid"]


# ---------------------------------------------------------------------------
# Parsing helpers
# ---------------------------------------------------------------------------

def parse_total_pages(text: str) -> int:
    m = re.search(r"->\s*(\d+)", text)
    if m:
        return int(m.group(1))
    nums = re.findall(r"\b(\d+)\b", text[text.rfind("Page:"):] if "Page:" in text else "")
    return max(int(n) for n in nums) if nums else 1


def parse_course_links_from_html(html: str) -> list:
    pattern = re.compile(
        r'<a\s+href=["\']preview_course_nopop\.php\?catoid=\d+&(?:amp;)?coid=(\d+)["\'][^>]*>(.*?)</a>',
        re.IGNORECASE | re.DOTALL,
    )
    courses = []
    seen = set()
    for m in pattern.finditer(html):
        coid = m.group(1)
        raw_name = re.sub(r"<[^>]+>", "", m.group(2)).replace("\xa0", " ").strip()
        if coid not in seen and raw_name:
            seen.add(coid)
            courses.append({"coid": coid, "raw_name": raw_name})
    return courses


def parse_course_detail(text: str, coid: str, raw_name: str = "") -> dict:
    catalog_url = f"{BASE_URL}/preview_course_nopop.php?catoid={CATOID}&coid={coid}"
    text = text.replace("\xa0", " ")

    heading_re = re.compile(r"^([A-Z][A-Z ]{0,8}\d+[A-Z]?W?)\s*-\s*(.+)$", re.MULTILINE)
    m_heading = heading_re.search(text)
    if m_heading:
        text = text[m_heading.start():]

    course_code = ""
    course_title = ""
    first_line = text.split("\n")[0].strip()
    m_code = COURSE_CODE_RE.match(first_line)
    if m_code:
        course_code = m_code.group(1).strip()
        course_title = m_code.group(2).strip()
    elif raw_name:
        m2 = COURSE_CODE_RE.match(raw_name)
        if m2:
            course_code = m2.group(1).strip()
            course_title = m2.group(2).strip()
        else:
            course_code = raw_name
    else:
        course_code = first_line

    units = ""
    units_m = re.search(r"Units?:\s*([\d\s\-]+)", text)
    if units_m:
        units = units_m.group(1).strip().replace(" ", "")

    prerequisites = ""
    prereq_m = re.search(
        r"Prerequisite[s]?\(s\)?:?\s*(.+?)(?=\nGrading|\nUnits|\nMaximum|\nCo-?requisite|\Z)",
        text, re.DOTALL | re.I,
    )
    if prereq_m:
        prerequisites = re.sub(r"\s+", " ", prereq_m.group(1)).strip()

    skip_starts = (
        "Units:", "Grading Method:", "Prerequisite", "Maximum Credits",
        "Print (", "Help (", "Skip to Content", "Future Students",
        "Current Students", "Faculty/Staff", "Alumni", "Disability Services",
        "Campus Directory", "Select a Catalog", "Catalog Home", "Catalog Search",
        "Copyright", "Accessibility", "San Diego State University",
        "Curriculum Services", "A-Z Index", "Co-requisite",
    )
    desc_lines = []
    in_content = False
    for line in text.split("\n"):
        line_s = line.strip()
        if not line_s:
            continue
        if not in_content:
            if m_code and line_s.startswith(course_code):
                in_content = True
            continue
        if line_s.startswith("Curriculum Services") or line_s.startswith("Copyright"):
            break
        if any(line_s.startswith(p) for p in skip_starts):
            continue
        desc_lines.append(line_s)

    description = re.sub(r"\s+", " ", " ".join(desc_lines)).strip()

    return {
        "course_code": course_code,
        "course_title": course_title,
        "units": units,
        "prerequisites": prerequisites,
        "description": description,
        "catalog_url": catalog_url,
        "coid": coid,
    }


# ---------------------------------------------------------------------------
# Async scraping logic
# ---------------------------------------------------------------------------

async def nav_list_page(page, url: str, retries: int = 3) -> str:
    for attempt in range(retries):
        try:
            await page.goto(url, timeout=45000)
            await page.wait_for_load_state("domcontentloaded", timeout=20000)
            await page.wait_for_selector("a[href*='preview_course_nopop']", timeout=15000)
            return await page.content()
        except Exception as e:
            if attempt < retries - 1:
                print(f"    [retry {attempt+1}] list page: {e}", flush=True)
                await asyncio.sleep(2)
            else:
                raise


async def fetch_detail(page, coid: str, raw_name: str, retries: int = 3) -> dict:
    url = f"{BASE_URL}/preview_course_nopop.php?catoid={CATOID}&coid={coid}"
    for attempt in range(retries):
        try:
            await page.goto(url, timeout=45000)
            await page.wait_for_load_state("domcontentloaded", timeout=20000)
            await asyncio.sleep(DETAIL_DELAY)
            text = await page.inner_text("body")
            return parse_course_detail(text, coid, raw_name)
        except Exception as e:
            if attempt < retries - 1:
                await asyncio.sleep(2)
            else:
                print(f"    [warn] Failed coid={coid}: {e}", flush=True)
                return {"course_code": "", "course_title": "", "units": "",
                        "prerequisites": "", "description": "",
                        "catalog_url": url, "coid": coid}


async def worker(worker_id: int, context, queue: asyncio.Queue, writer, f, lock, counter, total):
    page = await context.new_page()
    while True:
        try:
            entry = queue.get_nowait()
        except asyncio.QueueEmpty:
            break
        coid = entry["coid"]
        raw_name = entry["raw_name"]
        detail = await fetch_detail(page, coid, raw_name)
        async with lock:
            writer.writerow(detail)
            f.flush()
            counter[0] += 1
            if counter[0] % 50 == 0:
                print(f"  [{counter[0]}/{total}] {raw_name}", flush=True)
        queue.task_done()
    await page.close()


async def main():
    from playwright.async_api import async_playwright

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)

    # Load already-scraped coids so we can resume
    done_coids: set = set()
    if os.path.exists(OUTPUT_PATH):
        with open(OUTPUT_PATH, newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                if row.get("coid"):
                    done_coids.add(row["coid"])
        print(f"Resuming: {len(done_coids)} courses already done.", flush=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        list_page = await browser.new_page()

        # --- Phase 1: collect all coid entries from search list pages ---
        print("Fetching page 1 to determine total pages...", flush=True)
        html1 = await nav_list_page(list_page, SEARCH_URL + "&cpage=1")
        body_text = await list_page.inner_text("body")
        total_pages = parse_total_pages(body_text)
        print(f"Total pages: {total_pages}", flush=True)

        all_entries = []
        seen_coids: set = set()

        def collect(html: str):
            for e in parse_course_links_from_html(html):
                if e["coid"] not in seen_coids:
                    seen_coids.add(e["coid"])
                    all_entries.append(e)

        collect(html1)
        await asyncio.sleep(PAGE_DELAY)

        for pg in range(2, total_pages + 1):
            if pg % 50 == 0:
                print(f"  List page {pg}/{total_pages} ({len(all_entries)} courses)...", flush=True)
            try:
                html = await nav_list_page(list_page, SEARCH_URL + f"&cpage={pg}")
                collect(html)
            except Exception as e:
                print(f"  [warn] Skipped list page {pg}: {e}", flush=True)
            await asyncio.sleep(PAGE_DELAY)

        await list_page.close()

        # Filter out already-done courses
        remaining = [e for e in all_entries if e["coid"] not in done_coids]
        total = len(all_entries)
        print(f"\nTotal courses: {total}  |  Already done: {len(done_coids)}  |  Remaining: {len(remaining)}", flush=True)
        print(f"Starting {WORKERS} parallel workers...", flush=True)

        # --- Phase 2: parallel detail fetching ---
        queue: asyncio.Queue = asyncio.Queue()
        for entry in remaining:
            await queue.put(entry)

        lock = asyncio.Lock()
        counter = [len(done_coids)]

        context = await browser.new_context()
        open_mode = "a" if done_coids else "w"
        with open(OUTPUT_PATH, open_mode, newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
            if not done_coids:
                writer.writeheader()

            workers = [
                asyncio.create_task(
                    worker(i, context, queue, writer, f, lock, counter, total)
                )
                for i in range(WORKERS)
            ]
            await asyncio.gather(*workers)

        await context.close()
        await browser.close()

    print(f"\nDone! {counter[0]} courses saved to: {OUTPUT_PATH}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
