#!/usr/bin/env python3
"""
Write rows into tracker/internships.csv for the daily scan, with the backup, dedupe and
schema checks the scan used to improvise in inline Python.

    python tools/upsert_rows.py scans/raw/rows.json
    python tools/upsert_rows.py scans/raw/rows.json --dry-run

The input is a JSON list of objects keyed by tracker column. For each one:
- if its id exists, or the same firm + role already exists, the existing row is updated
  with every non-empty field given (a bare {"id": ..., "last_checked": ...} just bumps it);
- otherwise it is appended, and must then carry all 26 columns.

Before writing, the CSV is backed up to .tracker-backups/internships.csv.<YYYYMMDD>.bak
(never overwriting an earlier backup from the same day). Prints a JSON summary.
"""

import csv
import io
import json
import os
import re
import shutil
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(ROOT, "tracker", "internships.csv")
BACKUPS = os.path.join(ROOT, ".tracker-backups")


def key(firm, role):
    return (re.sub(r"\s+", " ", firm or "").strip().lower(), re.sub(r"\s+", " ", role or "").strip().lower())


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv[1:]
    if len(args) != 1:
        sys.exit("usage: python tools/upsert_rows.py <rows.json> [--dry-run]")
    src = os.path.abspath(os.path.join(ROOT, args[0]))
    incoming = json.load(io.open(src, encoding="utf-8"))
    if not isinstance(incoming, list):
        sys.exit("error: input must be a JSON list of row objects")

    with io.open(CSV_PATH, encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        cols = reader.fieldnames
        rows = list(reader)
    by_id = {r["id"]: r for r in rows}
    by_key = {key(r["firm"], r["role"]): r for r in rows}

    added, updated, errors = [], [], []
    for n, new in enumerate(incoming):
        unknown = [k for k in new if k not in cols]
        if unknown:
            errors.append("item %d: unknown columns %s" % (n, unknown))
            continue
        hit = by_id.get(new.get("id")) or by_key.get(key(new.get("firm"), new.get("role")))
        if hit:
            for k, v in new.items():
                if k != "id" and v not in (None, ""):
                    hit[k] = str(v)
            updated.append(hit["id"])
            continue
        missing = [c for c in cols if c not in new]
        if missing:
            errors.append("item %d (%s): new row is missing %s" % (n, new.get("id"), missing))
            continue
        if not re.fullmatch(r"\d{1,3}", str(new["fit_score"])):
            errors.append("item %d (%s): fit_score must be 0-100" % (n, new["id"]))
            continue
        row = {c: "" if new[c] is None else str(new[c]) for c in cols}
        rows.append(row)
        by_id[row["id"]] = row
        by_key[key(row["firm"], row["role"])] = row
        added.append(row["id"])

    summary = {"added": added, "updated": updated, "errors": errors, "total_rows": len(rows), "dry_run": dry}
    if not dry and (added or updated):
        os.makedirs(BACKUPS, exist_ok=True)
        base = os.path.join(BACKUPS, "internships.csv.%s" % date.today().strftime("%Y%m%d"))
        backup, i = base + ".bak", 1
        while os.path.exists(backup):
            i += 1
            backup = "%s-%d.bak" % (base, i)
        shutil.copy2(CSV_PATH, backup)
        tmp = CSV_PATH + ".tmp"
        with io.open(tmp, "w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=cols, lineterminator="\n")
            w.writeheader()
            w.writerows(rows)
        with io.open(tmp, encoding="utf-8", newline="") as f:
            bad = [r for r in csv.reader(f) if len(r) != len(cols)]
        if bad:
            os.remove(tmp)
            sys.exit("error: write check failed, %d rows without %d fields; tracker left untouched" % (len(bad), len(cols)))
        os.replace(tmp, CSV_PATH)
        summary["backup"] = os.path.relpath(backup, ROOT)
    print(json.dumps(summary, indent=1))
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
