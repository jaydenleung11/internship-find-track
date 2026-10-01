#!/usr/bin/env python3
"""
Deadline milestones for push notifications, run by the daily scan.

A posting hits a milestone the first time its confirmed deadline is within 30 days
("1 month") and again within 7 days ("1 week"). Rows Jayden is done with (applied,
interviewing, offer, rejected, not eligible) are skipped. Each milestone is reported once:
tracker/notified.json remembers what has already gone out.

    python site/notify.py           print new milestones as JSON, change nothing
    python site/notify.py --mark    print them and record them as sent

The JSON carries a one-line "message" under 200 characters, ready for a push notification,
or null when nothing new crossed a milestone. Standard library only.
"""

import csv
import io
import json
import os
import re
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(ROOT, "tracker", "internships.csv")
STATE = os.path.join(ROOT, "tracker", "notified.json")
DONE_STAGES = ("Applied", "Interview", "Offer", "Rejected", "Not Eligible")


def due(raw):
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", (raw or "").strip())
    if not m:
        return None  # "~" estimates and month-level text never trigger a reminder
    try:
        return date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def milestones(today):
    out = []
    for r in csv.DictReader(io.open(CSV_PATH, encoding="utf-8", newline="")):
        d = due(r["deadline"])
        if not d or r["stage"] in DONE_STAGES:
            continue
        days = (d - today).days
        kind = "week" if 0 <= days <= 7 else "month" if 8 <= days <= 30 else None
        if kind:
            out.append({"id": r["id"], "kind": kind, "days": days, "deadline": d.isoformat(),
                        "firm": r["firm"], "role": r["role"], "fit": int(r["fit_score"] or 0)})
    return sorted(out, key=lambda m: (m["days"], -m["fit"]))


def message(new):
    if not new:
        return None
    def items(ms):
        """One entry per firm and date, so three Evercore sessions on one day read 'Evercore x3'."""
        groups = []
        for m in ms:
            k = (m["firm"], m["deadline"])
            if groups and groups[-1][0] == k:
                groups[-1][1] += 1
            else:
                groups.append([k, 1])
        out = []
        for (firm, dl), n in groups:
            d = date.fromisoformat(dl)
            out.append("%s%s (%s %d)" % (firm, " x%d" % n if n > 1 else "", d.strftime("%b"), d.day))
        return out
    parts = []
    for kind, label in (("week", "Due within a week"), ("month", "Due within a month")):
        ms = [m for m in new if m["kind"] == kind]
        if ms:
            parts.append("%s: %s" % (label, ", ".join(items(ms))))
    text = "; ".join(parts)
    if len(text) <= 190:
        return text
    head = "Deadlines: %d new" % len(new)
    all_items, shown = items(new), []
    for it in all_items:
        if len(head + " - " + ", ".join(shown + [it])) > 170:
            break
        shown.append(it)
    rest = len(all_items) - len(shown)
    return head + " - " + ", ".join(shown) + (" +%d more" % rest if rest else "")


def main():
    today = date.today()
    try:
        sent = json.load(io.open(STATE, encoding="utf-8"))
    except (OSError, ValueError):
        sent = {}
    current = milestones(today)
    # A week milestone also covers the month one: a posting first seen 5 days out gets one alert.
    new = [m for m in current if "%s|%s" % (m["id"], m["kind"]) not in sent]
    print(json.dumps({"today": today.isoformat(), "new": new, "message": message(new)}, ensure_ascii=False, indent=1))
    if "--mark" in sys.argv[1:]:
        for m in new:
            sent["%s|%s" % (m["id"], m["kind"])] = today.isoformat()
            if m["kind"] == "week":
                sent.setdefault("%s|month" % m["id"], today.isoformat())
        live = {m["id"] for m in current}
        # Forget postings whose deadline has passed, so the file does not grow forever.
        sent = {k: v for k, v in sent.items() if k.split("|")[0] in live}
        with io.open(STATE, "w", encoding="utf-8", newline="\n") as f:
            json.dump(sent, f, indent=1, sort_keys=True)
            f.write("\n")


if __name__ == "__main__":
    main()
