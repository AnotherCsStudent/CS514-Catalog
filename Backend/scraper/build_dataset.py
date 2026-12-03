"""
Combine scraped course files into the dataset the frontend loads at runtime.

  .venv/bin/python scraper/build_dataset.py
  -> Frontend/public/data/schedule-2273.json

Each course keeps its class *options* as the choosable "sections"; an option's
classes (e.g. lecture + lab) each carry their own meetings, room and seats.
"""

import argparse
import json
import re
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent


def units_range(text):
    numbers = [float(n) for n in re.findall(r"\d+(?:\.\d+)?", text or "")]
    if not numbers:
        return 0, 0
    return min(numbers), max(numbers)


def iso_date(text):
    return datetime.strptime(text, "%m/%d/%Y").date().isoformat() if text else None


def modality(classes):
    rooms = [c["room"] or "" for c in classes]
    if rooms and all(room.upper() == "ONLINE" for room in rooms):
        timed = any(c["meetings"] for c in classes)
        return "Online (synchronous)" if timed else "Online (asynchronous)"
    if any(room.upper() == "ONLINE" for room in rooms):
        return "Hybrid"
    return "In person"


def build_class(entry):
    return {
        "classNbr": entry["class_nbr"],
        "component": entry["component"],
        "instructor": entry["instructor"],
        "room": entry["room"] or "TBA",
        "meetings": entry["meetings"],
        "scheduleText": entry["schedule_text"],
        "seatsOpen": entry["seats_open"],
        "seatsTotal": entry["seats_total"],
        "startDate": iso_date(entry["start_date"]),
        "endDate": iso_date(entry["end_date"]),
    }


def build_options(raw):
    unit_min, unit_max = units_range(raw["units"])
    options = []
    for option in raw["options"]:
        classes = [build_class(entry) for entry in option["classes"]]
        options.append({
            "id": "-".join(c["classNbr"] or "?" for c in classes),
            "option": option["option"],
            "status": option["status"],
            "session": option["session"],
            "modality": modality(option["classes"]),
            "topic": raw["title"] or raw["short_title"],
            "unitsMin": unit_min,
            "unitsMax": unit_max,
            "classes": classes,
        })
    return options


def build_course(records):
    """Merge every record that shares a course code.

    Topics and variable-content courses (e.g. ENS 122 Sailing / Surfing, HONOR
    313 seminars) are separate SDSU course ids with one code; each option keeps
    its own topic title and units.
    """
    records = sorted(records, key=lambda raw: -len(raw["options"]))
    main = records[0]
    options, seen = [], set()
    for raw in records:
        for option in build_options(raw):
            if option["id"] not in seen:
                seen.add(option["id"])
                options.append(option)

    titles = {option["topic"] for option in options}
    if len(titles) == 1:
        for option in options:
            del option["topic"]
    for number, option in enumerate(options, start=1):
        option["option"] = str(number)

    return {
        "code": main["code"] or main["search_code"],
        "subject": main["subject"],
        "title": titles.pop() if len(titles) == 1 else "Topics vary by section",
        "description": main["description"],
        "unitsMin": min(option["unitsMin"] for option in options),
        "unitsMax": max(option["unitsMax"] for option in options),
        "career": main["career"],
        "components": main["components"],
        "grading": main["grading"],
        "options": options,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--term-code", default="2273")
    parser.add_argument("--src", default=str(ROOT / "Backend" / "data" / "schedule" / "2273"))
    parser.add_argument("--out", default=str(ROOT / "Frontend" / "public" / "data" / "schedule-2273.json"))
    args = parser.parse_args()

    src = Path(args.src)
    raws = [json.loads(path.read_text()) for path in sorted((src / "courses").glob("*.json"))]
    subjects = json.loads((src / "subjects.json").read_text())

    # One code can come from several course ids: cross-listed offerings of the
    # same classes, or topics courses with different classes per id.
    by_code = {}
    for raw in raws:
        by_code.setdefault(raw["code"] or raw["search_code"], []).append(raw)
    courses = sorted(
        (build_course(records) for records in by_code.values()),
        key=lambda c: (c["subject"], c["code"]),
    )

    dates = Counter(
        (c["startDate"], c["endDate"])
        for course in courses
        for option in course["options"]
        for c in option["classes"]
        if c["startDate"]
    )
    (start, end), _ = dates.most_common(1)[0] if dates else ((None, None), 0)
    scraped = [raw["scraped_at"] for raw in raws]
    term_name = raws[0]["term"] if raws else ""

    used = {course["subject"] for course in courses}
    dataset = {
        "term": {
            "code": args.term_code,
            "name": term_name,
            "start": start,
            "end": end,
            "scrapedFrom": min(scraped) if scraped else None,
            "scrapedTo": max(scraped) if scraped else None,
            "source": "SDSU public class search (cmsweb.cms.sdsu.edu, guest access)",
        },
        "subjects": [s for s in subjects if s["code"] in used],
        "courses": courses,
    }

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(dataset, separators=(",", ":")))
    options = sum(len(c["options"]) for c in courses)
    print(f"{len(courses)} courses, {options} options, {len(dataset['subjects'])} subjects "
          f"-> {out} ({out.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
