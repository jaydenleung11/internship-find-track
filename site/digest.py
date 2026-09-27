#!/usr/bin/env python3
"""
Weekly digest: what is new, what is urgent, what needs Jayden.

Reads site/data.json (run `python site/build.py` first) and writes
digests/<YYYY-MM-DD>.md. Private: it quotes notes and verify items, so it lives
in the repo but never in the public build.

    python site/digest.py
"""
import io
import json
import os
from collections import Counter
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(io.open(os.path.join(ROOT, "site", "data.json"), encoding="utf-8"))
P = D["postings"]
TODAY = date.fromisoformat(D["today"])
live = [p for p in P if not p["hard_bar"]]


def line(p):
    dl = p["deadline"] if p["days_remaining"] is not None else "no deadline stated"
    return "| %s | %s | %s | %s | %d |" % (p["firm"], p["role"].replace("|", "/"), p["location"], dl, p["fit_score"])


out = ["# Weekly digest — week ending %s" % TODAY.isoformat(), ""]

due = sorted([p for p in live if p["days_remaining"] is not None and 0 <= p["days_remaining"] <= 14],
             key=lambda p: p["days_remaining"])
out += ["## Due in the next 14 days (%d)" % len(due), ""]
if due:
    out += ["| Firm | Role | Location | Deadline | Fit |", "|---|---|---|---|---|"] + [line(p) for p in due]
else:
    out.append("Nothing dated inside two weeks.")

new = sorted([p for p in live if p["new_this_week"]], key=lambda p: -p["fit_score"])
out += ["", "## New this week (%d)" % len(new), ""]
if new:
    by = Counter(p["role_label"] for p in new)
    out.append("By role: " + " · ".join("%s %d" % (k, v) for k, v in by.most_common()) + ".")
    out += ["", "Top ten by fit:", "", "| Firm | Role | Location | Deadline | Fit |", "|---|---|---|---|---|"]
    out += [line(p) for p in new[:10]]
else:
    out.append("No new postings logged this week.")

signups = [p for p in live if p["is_signup"]]
if signups:
    out += ["", "## Register interest — no deadline, nothing to apply to yet (%d)" % len(signups), ""]
    out += ["- %s — %s" % (p["firm"], p["program"] or p["role"]) for p in signups]

canada = sorted([p for p in live if p.get("work_auth_flag") == "canada_ok"], key=lambda p: -p["fit_score"])
if canada:
    out += ["", "## No visa needed — Canadian roles (%d)" % len(canada), ""]
    out += ["- %s — %s (fit %d)" % (p["firm"], p["role"], p["fit_score"]) for p in canada]

acts = Counter(a["kind"] for a in D["actions"])
out += ["", "## Needs you", "",
        "- %d deadline%s inside 7 days" % (acts.get("deadline", 0), "" if acts.get("deadline", 0) == 1 else "s"),
        "- %d firm%s to classify into a tier" % (len([a for a in D["actions"] if a["kind"] == "classify"]) and
                                                 len(next(a for a in D["actions"] if a["kind"] == "classify")["detail"].split(", ")),
                                                 "s"),
        "- %d verification item%s across the tracker" % (acts.get("verify", 0), "" if acts.get("verify", 0) == 1 else "s"),
        "- Confirm pre-completion OPT timing with NYU ISSO — %d live US-based postings depend on it"
        % sum(1 for p in live if p.get("us_based")),
        "- %d draft%s awaiting approval" % (acts.get("draft", 0), "" if acts.get("draft", 0) == 1 else "s")]

stale = [p for p in P if p.get("last_checked") and (TODAY - date.fromisoformat(p["last_checked"])).days > 60]
out += ["", "## Stale (not re-checked in 60+ days): %d" % len(stale)]
out += ["- %s — %s" % (p["firm"], p["role"]) for p in stale]

scan = D["meta"].get("last_scan")
out += ["", "---", "", "Tracker: %d postings, %d live. Last daily scan: %s." % (len(P), len(live), scan or "never")]

os.makedirs(os.path.join(ROOT, "digests"), exist_ok=True)
path = os.path.join(ROOT, "digests", "%s.md" % TODAY.isoformat())
io.open(path, "w", encoding="utf-8", newline="\n").write("\n".join(out) + "\n")
print("wrote", os.path.relpath(path, ROOT))
