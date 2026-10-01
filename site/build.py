#!/usr/bin/env python3
"""
Build step for the Internship Find & Track dashboard.

Reads the sources of truth, which it never modifies:
    tracker/internships.csv                 postings and programs
    context/firm-tiers.md                   firm classification (seed list)
    context/research/tier-d-f-firms.md      Tier D / F expansion
    context/research/ats-endpoints.md       which firms have a public job board
    outreach/{pending,approved,sent}/*.md   cold-email drafts by stage

Writes:
    site/data.json   canonical payload
    site/data.js     the same payload as a <script> global, so index.html opens
                     straight off the filesystem with no server

    python site/build.py            local build (everything)
    python site/build.py --public   stripped, audited bundle in public/ for hosting

Standard library only.
"""

import csv
import io
import json
import os
import re
import sys
import tempfile
from datetime import date, datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
CSV_PATH = os.path.join(ROOT, "tracker", "internships.csv")
TIERS_PATHS = [os.path.join(ROOT, "context", "firm-tiers.md"),
               os.path.join(ROOT, "context", "research", "tier-d-f-firms.md")]
ATS_PATH = os.path.join(ROOT, "context", "research", "ats-endpoints.md")
OUTREACH = os.path.join(ROOT, "outreach")
LOGOS_PATH = os.path.join(SITE, "logos.json")

TODAY = date.today()
US_MARK = "[VERIFY WORK AUTH"

# Mirrors tracker/SCHEMA-PROPOSAL.md. Used only to explain a score, never to
# recompute it: the CSV's fit_score is the source of truth.
ROLE_LABEL = {"s_and_t": "Sales & Trading", "tier2": "HF · PE · IB · ECM · DCM · Research",
              "adjacent": "Adjacent finance", "other": "Other"}
ROLE_ORDER = ["s_and_t", "tier2", "adjacent", "other"]
TIER_NAME = {
    "A": "Bulge bracket", "B": "Elite boutique", "C": "Middle market",
    "D": "Regional boutique & independent", "E": "Canadian Big Six",
    "F": "Prop trading & market making", "G": "Hedge funds & asset managers",
    "H": "Private equity", "I": "Canadian pensions",
}
FIRM_TIER_TO_LETTER = {
    "bulge_bracket": "A", "elite_boutique": "B", "middle_market": "C",
    "regional_boutique": "D", "canadian_big6": "E", "prop_trading": "F",
    "hedge_fund": "G", "private_equity": "H", "canadian_pension": "I",
}


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------

def norm(name):
    """Loose firm key: 'Oppenheimer & Co. Inc.' -> 'oppenheimer'."""
    s = re.sub(r"\*|`", "", name or "").lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = s.replace("&", " and ")
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    # Legal suffixes and a few sector words only. "group", "capital" and "partners" stay:
    # dropping them once matched Capital One to Group One Trading and a hedge fund
    # (Capstone Investment Advisors) to a boutique bank (Capstone Partners).
    stop = {"inc", "llc", "ltd", "lp", "the", "and", "co", "corp", "company",
            "securities", "markets", "financial", "limited", "ulc"}
    words = [w for w in s.split() if w not in stop]
    return " ".join(words) or s.strip()


def same_firm(a, b):
    """True when two loose keys name the same firm (one's words contain the other's)."""
    if not a or not b:
        return False
    wa, wb = set(a.split()), set(b.split())
    return wa <= wb or wb <= wa


def parse_iso(raw):
    m = re.fullmatch(r"~?(\d{4})-(\d{2})-(\d{2})", (raw or "").strip())
    if not m:
        return None
    try:
        return date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def md_tables(path):
    """Yield (h2, h3, header_cells, row_cells) for every markdown table row."""
    if not os.path.exists(path):
        return
    h2 = h3 = ""
    header = None
    for line in io.open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if line.startswith("## "):
            h2, h3, header = line[3:].strip(), "", None
            continue
        if line.startswith("### "):
            h3, header = line[4:].strip(), None
            continue
        if not line.startswith("|"):
            header = None
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r":?-{2,}:?", c) for c in cells if c):
            continue
        if header is None:
            header = [re.sub(r"\*", "", c).lower() for c in cells]
            continue
        yield h2, h3, header, cells


def strip_md(text):
    text = re.sub(r"\*\*|`", "", text or "")
    return re.sub(r"\s+", " ", text).strip()


# --------------------------------------------------------------------------
# firms
# --------------------------------------------------------------------------

def load_firms():
    firms = {}
    for path in TIERS_PATHS:
        for h2, h3, header, cells in md_tables(path):
            m = re.match(r"Tier ([A-I])\b", h2)
            if not m or len(cells) < 3 or "firm" not in header[0] or "access" not in header[1]:
                continue
            tier = m.group(1)
            name = strip_md(cells[0])
            if not name or name.lower().startswith("smaller "):
                continue
            acc = re.match(r"\s*(\d)", cells[1])
            access = int(acc.group(1)) if acc else None
            col = {h: i for i, h in enumerate(header)}
            note = strip_md(cells[col["note"]]) if "note" in col and col["note"] < len(cells) else ""
            early = strip_md(cells[col["early program?"]]) if "early program?" in col else ""
            cold = ""
            if "cold email?" in col and col["cold email?"] < len(cells):
                cold = strip_md(cells[col["cold email?"]]).lower()
            else:
                cm = re.search(r"cold email[^.:]*:\s*(yes|maybe|no)", note, re.I)
                cold = cm.group(1).lower() if cm else ("yes" if tier == "D" and (access or 0) >= 4 else "")
            cold = "yes" if cold.startswith("yes") else "maybe" if cold.startswith("maybe") else \
                   "no" if cold.startswith("no") else ""
            key = norm(name)
            if key in firms:  # the seed list and the expansion can both name a firm
                continue
            firms[key] = {
                "name": name, "key": key, "tier": tier, "tier_name": TIER_NAME[tier],
                "group": h3 or "", "access": access, "cold_email": cold,
                "early_program": early, "note": note[:420],
                "verify": "VERIFY" in (cells[0] + note + early),
                "board": None, "postings": [],
            }
    return firms


def attach_boards(firms):
    for h2, h3, header, cells in md_tables(ATS_PATH):
        if len(header) < 5 or "firm" not in header[0] or "tested" not in " ".join(header):
            continue
        col = {h: i for i, h in enumerate(header)}
        ati = next((i for h, i in col.items() if h.startswith("ats")), None)
        epi = next((i for h, i in col.items() if "endpoint" in h), None)
        tsi = next((i for h, i in col.items() if h.startswith("tested")), None)
        if None in (ati, epi, tsi) or tsi >= len(cells):
            continue
        tested = strip_md(cells[tsi]).lower()
        endpoint = strip_md(cells[epi])
        ats = strip_md(cells[ati])
        if (not tested.startswith("yes") or "negative" in tested or "http" not in endpoint
                or re.search(r"near-empty|no (public )?json", ats, re.I)):
            continue  # an HTML-only or near-empty board cannot be monitored by the scanner
        key = norm(cells[0])
        for f in firms.values():
            if f["board"] is None and same_firm(f["key"], key):
                f["board"] = re.split(r"\s+[(—–]|;", ats)[0].strip()


# --------------------------------------------------------------------------
# postings
# --------------------------------------------------------------------------

def deadline_info(raw):
    d = parse_iso(raw)
    if d is None or (raw or "").startswith("~"):
        return None, None
    days = (d - TODAY).days
    if days < 0:
        bucket = "passed"
    elif days <= 1:
        bucket = "d1"
    elif days <= 3:
        bucket = "d3"
    elif days <= 7:
        bucket = "d7"
    else:
        bucket = "later"
    return days, bucket


def window(opens, deadline, days):
    """Timeline state, per context/design-system.md: open / estimate / closed / text / unknown."""
    o = (opens or "").strip()
    if days is not None and days < 0:
        return "closed", "Closed"
    if o.startswith("~"):
        d = parse_iso(o)
        return "estimate", "Typically opens ~" + ("%s %d" % (d.strftime("%b"), d.day) if d else o[1:])
    od = parse_iso(o)
    if o.lower() in ("open", "rolling") or (od and od <= TODAY):
        return "open", "Open now" + (" · closes %s" % deadline if days is not None else "")
    if od:
        return "upcoming", "Opens %s" % od.isoformat()
    if o and o.lower() not in ("unknown", "n/a"):
        return "upcoming", "Opens " + o
    if days is not None:
        return "open", "Closes %s" % deadline
    return "unknown", "Dates unconfirmed"


def load_postings():
    rows = list(csv.DictReader(io.open(CSV_PATH, encoding="utf-8", newline="")))
    out = []
    for r in rows:
        days, bucket = deadline_info(r["deadline"])
        wstate, wlabel = window(r["opens"], r["deadline"], days)
        verify = [v.strip() for v in re.split(r";\s*(?=VERIFY|\[VERIFY|ACTION|NOTE)", r.get("verify") or "")
                  if v.strip()]
        checks = [v for v in verify if not v.startswith(US_MARK)]
        try:
            first_seen = date.fromisoformat(r["first_seen"])
        except ValueError:
            first_seen = None
        link = r["link"] if re.match(r"https?://", r["link"] or "") else ""
        signup = bool(re.search(r"sign.?up|register (interest|now)|notification", r["verify"] or "", re.I))
        out.append(dict(
            r,
            fit_score=int(r["fit_score"] or 0),
            link=link,
            role_label=ROLE_LABEL.get(r["role_tier"], r["role_tier"]),
            days_remaining=days,
            deadline_bucket=bucket,
            window=wstate,
            window_label=wlabel,
            checks=checks,
            us_based=any(v.startswith(US_MARK) for v in verify),
            long_shot=r["firm_tier"] == "bulge_bracket",
            reach=r["eligibility_class"] in ("sophomore_target", "junior_target", "unclear")
                  and r["stage"] != "Not Eligible",
            hard_bar=r["stage"] == "Not Eligible",
            new_this_week=bool(first_seen and (TODAY - first_seen).days <= 7),
            is_signup=signup and r["stage"] == "Watching",
            search_flag="search-fund-eta" in (r["verify"] or ""),
            linkedin_lookup="needs-manual-linkedin-lookup" in (r["verify"] or ""),
        ))
    return out


# --------------------------------------------------------------------------
# outreach
# --------------------------------------------------------------------------

def load_outreach():
    cards = []
    for stage in ("pending", "approved", "sent"):
        d = os.path.join(OUTREACH, stage)
        if not os.path.isdir(d):
            continue
        for fn in sorted(os.listdir(d)):
            if not fn.endswith(".md"):
                continue
            text = io.open(os.path.join(d, fn), encoding="utf-8").read()
            def field(label):
                m = re.search(r"\*\*%s:\*\*\s*(.+)" % label, text, re.I)
                return strip_md(m.group(1)) if m else ""
            cards.append({"stage": stage, "file": "outreach/%s/%s" % (stage, fn),
                          "firm": field("Firm") or fn[:-3].replace("-", " ").title(),
                          "to": field("To") or "contact still needed",
                          "subject": field("Subject")})
    return cards


# --------------------------------------------------------------------------
# needs me
# --------------------------------------------------------------------------

def build_actions(postings, firms, outreach):
    acts = []

    def add(kind, title, detail, urgency, posting=None):
        acts.append({"kind": kind, "title": title, "detail": detail, "urgency": urgency,
                     "posting_id": posting["id"] if posting else None,
                     "link": posting["link"] if posting else "",
                     "days": posting["days_remaining"] if posting else None})

    live = [p for p in postings if not p["hard_bar"]]
    for p in sorted(live, key=lambda p: (p["days_remaining"] is None, p["days_remaining"] or 0)):
        if p["days_remaining"] is not None and 0 <= p["days_remaining"] <= 7 and p["stage"] in ("Not Started", "Watching"):
            add("deadline", "%s — %s" % (p["firm"], p["role"]),
                "Due %s. Stage: %s." % (p["deadline"], p["stage"]),
                "high" if p["days_remaining"] <= 3 else "normal", p)
    for p in live:
        if p["is_signup"]:
            add("signup", "Register interest: %s %s" % (p["firm"], p["program"] or p["role"]),
                "No published deadline. The action is a notification sign-up, not an application.",
                "normal", p)
    for c in outreach:
        if c["stage"] == "pending":
            acts.append({"kind": "draft", "title": "Review draft: %s" % c["firm"],
                         "detail": "%s · %s" % (c["to"], c["subject"] or "no subject yet"),
                         "urgency": "normal", "posting_id": None, "link": "", "days": None,
                         "file": c["file"]})
    for p in live:
        if p["linkedin_lookup"]:
            add("lookup", "Find a contact: %s" % p["firm"],
                "Manual LinkedIn alumni search — Claude cannot do this step.", "normal", p)
    for p in live:
        for v in p["checks"]:
            add("verify", "%s — %s" % (p["firm"], p["role"]), strip_md(v)[:300], "low", p)
    unknown = sorted({p["firm"] for p in live if p["firm_tier"] == "unknown"})
    if unknown:
        acts.append({"kind": "classify", "title": "Classify %d firm%s into a tier" % (len(unknown), "" if len(unknown) == 1 else "s"),
                     "detail": ", ".join(unknown), "urgency": "low", "posting_id": None,
                     "link": "", "days": None})
    us = sum(1 for p in live if p["us_based"])
    if us:
        acts.append({"kind": "workauth", "title": "Confirm pre-completion OPT timing with NYU ISSO",
                     "detail": "%d live US-based postings depend on it. Form I-765 processing takes real time — "
                               "plan it well before any summer start." % us,
                     "urgency": "normal", "posting_id": None, "link": "", "days": None})
    return acts


# --------------------------------------------------------------------------
# write
# --------------------------------------------------------------------------

def write_atomic(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix=".tmp-")
    os.close(fd)
    try:
        with io.open(tmp, "w", encoding="utf-8", newline="\n") as f:
            f.write(text)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def as_script(payload):
    # "</" is escaped so text that came out of an email can never close the tag.
    return ("window.__IFT_DATA__ = " + json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
            + ";\n")


def stamp_assets(directory, version):
    index = os.path.join(directory, "index.html")
    src = io.open(index, encoding="utf-8").read()
    out = re.sub(r'((?:href|src)=")((?:styles\.css|app\.js|data\.js))(?:\?v=[^"]*)?(")',
                 lambda m: "%s%s?v=%s%s" % (m.group(1), m.group(2), version, m.group(3)), src)
    if out != src:
        write_atomic(index, out)


# --------------------------------------------------------------------------
# calendar feed
# --------------------------------------------------------------------------

# Stages where a deadline no longer needs chasing, so it gets no reminder.
DONE_STAGES = ("Applied", "Interview", "Offer", "Rejected", "Not Eligible")


def ics_text(s):
    s = re.sub(r"[\r\n]+", " ", s or "")
    return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")


def ics_fold(line):
    """RFC 5545: lines over 75 octets continue on the next line after a space."""
    raw = line.encode("utf-8")
    if len(raw) <= 75:
        return line
    parts, cur = [], b""
    for ch in line:
        b = ch.encode("utf-8")
        if len(cur) + len(b) > (75 if not parts else 74):
            parts.append(cur.decode("utf-8"))
            cur = b""
        cur += b
    parts.append(cur.decode("utf-8"))
    return "\r\n ".join(parts)


def build_ics(postings, stamp):
    """All-day events for every confirmed deadline, each with reminders 30 and 7 days
    before; confirmed opening dates get a reminder the day before. Only firm, role, fit and
    link go in — the same fields the public build already publishes."""
    ev = []
    for p in postings:
        if p.get("hard_bar") or p.get("stage") in DONE_STAGES:
            continue
        link = p.get("link") or ""
        desc = "Fit %s/100. %s" % (p["fit_score"], link)
        for kind, raw in (("deadline", p.get("deadline")), ("opens", p.get("opens"))):
            if (raw or "").startswith("~"):
                continue
            d = parse_iso(raw)
            if not d or d < TODAY:
                continue
            label = "Due" if kind == "deadline" else "Opens"
            lines = ["BEGIN:VEVENT", "UID:%s-%s@internship-find-track" % (p["id"], kind),
                     "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + d.strftime("%Y%m%d"),
                     "DTEND;VALUE=DATE:" + date.fromordinal(d.toordinal() + 1).strftime("%Y%m%d"),
                     "SUMMARY:" + ics_text("%s: %s — %s" % (label, p["firm"], p["role"])),
                     "DESCRIPTION:" + ics_text(desc), "TRANSP:TRANSPARENT"]
            if link:
                lines.append("URL:" + link)
            alarms = (("P30D", "in 1 month"), ("P7D", "in 1 week")) if kind == "deadline" else (("P1D", "tomorrow"),)
            for trig, when in alarms:
                lines += ["BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-" + trig,
                          "DESCRIPTION:" + ics_text("%s %s: %s" % (label, when, p["firm"])), "END:VALARM"]
            lines.append("END:VEVENT")
            ev += lines
    cal = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Internship Find & Track//EN",
           "CALSCALE:GREGORIAN", "X-WR-CALNAME:Internship deadlines"] + ev + ["END:VCALENDAR"]
    return "\r\n".join(ics_fold(l) for l in cal) + "\r\n"


def write_ics(path, postings):
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(build_ics(postings, stamp))


# Whitelist, not blacklist: a new column never leaks by default.
PUBLIC_POSTING_FIELDS = (
    "id", "firm", "role", "program", "role_tier", "role_label", "firm_tier", "eligibility_class",
    "target_term", "location", "location_tier", "compensation", "work_mode", "opens", "deadline",
    "source", "link", "stage", "fit_score", "days_remaining", "deadline_bucket", "window",
    "window_label", "long_shot", "reach", "new_this_week", "domain", "first_seen",
)
# Never public: his immigration status and pathway, his language ability, his
# private notes and verification queue, and anything about named contacts.
BANNED = ("notes", "verify", "checks", "work_auth_flag", "work_basis", "us_based",
          "language_flag", "outreach_status", "linkedin_lookup", "hard_bar")


def build_public(payload):
    pub = {
        "generated_at": payload["generated_at"], "today": payload["today"],
        "public": True,
        # Rows closed on a legal bar (citizenship, no F-1 support) are dropped entirely:
        # which three firms are closed to him, and why, would let anyone infer his
        # immigration status, which must never reach a public URL.
        "postings": [{k: p[k] for k in PUBLIC_POSTING_FIELDS if k in p}
                     for p in payload["postings"] if not p["hard_bar"]],
        "firms": [], "outreach": [], "actions": [],
        "meta": {k: v for k, v in payload["meta"].items() if k != "sources"},
    }
    for p in pub["postings"]:
        if p.get("stage") == "Not Eligible":
            sys.exit("error: public build leaked a hard-barred row: %s" % p["id"])
        leaked = [k for k in BANNED if k in p]
        if leaked:
            sys.exit("error: public build leaked %s on %s" % (leaked, p["id"]))
    blob = json.dumps(pub)
    if "ISSO" in blob or "pre-completion OPT" in blob or "F-1" in blob:
        sys.exit("error: public build leaked work-authorization text")
    out = os.path.join(ROOT, "public")
    for name in ("index.html", "app.js", "styles.css"):
        write_atomic(os.path.join(out, name), io.open(os.path.join(SITE, name), encoding="utf-8").read())
    write_atomic(os.path.join(out, "data.js"), as_script(pub))
    write_ics(os.path.join(out, "deadlines.ics"), pub["postings"])
    stamp_assets(out, re.sub(r"\D", "", payload["generated_at"])[:14])
    print("built public/ — %d postings, no notes, no work-auth, no firms, no outreach" % len(pub["postings"]))


def last_scan():
    """When the scheduled daily scan last finished, written by the scan itself."""
    path = os.path.join(ROOT, "tracker", "last-scan.json")
    try:
        return json.load(io.open(path, encoding="utf-8")).get("finished_at")
    except (OSError, ValueError):
        return None


def load_logos():
    """Firm -> website domain, for logos only. Missing firms get a lettered tile."""
    if not os.path.exists(LOGOS_PATH):
        return []
    raw = json.load(io.open(LOGOS_PATH, encoding="utf-8"))
    return [(k, norm(k), v) for k, v in raw.items() if not k.startswith("_")
            and re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}", v or "")]


def domain_for(name, logos):
    for k, key, dom in logos:  # exact name first, then the loose match
        if k == name:
            return dom
    n = norm(name)
    for k, key, dom in logos:
        if key == n:
            return dom
    for k, key, dom in logos:
        if same_firm(key, n):
            return dom
    return ""


def main():
    public = "--public" in sys.argv[1:]
    if not os.path.exists(CSV_PATH):
        sys.exit("error: %s not found" % CSV_PATH)

    postings = load_postings()
    firms = load_firms()
    attach_boards(firms)
    for p in postings:
        k = norm(p["firm"])
        for f in firms.values():
            if same_firm(f["key"], k):
                f["postings"].append(p["id"])
                p["firm_key"] = f["key"]
                break
    logos = load_logos()
    for p in postings:
        p["domain"] = domain_for(p["firm"], logos)
    for f in firms.values():
        f["domain"] = domain_for(f["name"], logos)
    outreach = load_outreach()
    actions = build_actions(postings, firms, outreach)

    now = datetime.now(timezone.utc)
    mtime = datetime.fromtimestamp(os.path.getmtime(CSV_PATH), timezone.utc)
    live = [p for p in postings if not p["hard_bar"]]
    payload = {
        "generated_at": now.isoformat(timespec="seconds"),
        "today": TODAY.isoformat(),
        "public": False,
        "postings": postings,
        "firms": sorted(firms.values(), key=lambda f: (-(f["access"] or 0), f["tier"], f["name"])),
        "outreach": outreach,
        "actions": actions,
        "meta": {
            "tracker_updated": mtime.isoformat(timespec="seconds"),
            "last_scan": last_scan(),
            "total": len(postings), "live": len(live),
            "new_this_week": sum(p["new_this_week"] for p in postings),
            "due_7": sum(1 for p in live if p["days_remaining"] is not None and 0 <= p["days_remaining"] <= 7),
            "sources": ["tracker/internships.csv", "context/firm-tiers.md",
                        "context/research/tier-d-f-firms.md", "context/research/ats-endpoints.md",
                        "outreach/"],
            "tier_names": TIER_NAME, "role_order": ROLE_ORDER, "role_labels": ROLE_LABEL,
            "firm_tier_letter": FIRM_TIER_TO_LETTER,
        },
    }

    if public:
        build_public(payload)
        return
    write_atomic(os.path.join(SITE, "data.json"), json.dumps(payload, ensure_ascii=False, indent=1))
    write_atomic(os.path.join(SITE, "data.js"), as_script(payload))
    write_ics(os.path.join(SITE, "deadlines.ics"), postings)
    stamp_assets(SITE, re.sub(r"\D", "", payload["generated_at"])[:14])
    print("built site/ — %d postings (%d live), %d firms, %d with a public board, %d actions, %d drafts"
          % (len(postings), len(live), len(firms), sum(1 for f in firms.values() if f["board"]),
             len(actions), len(outreach)))


if __name__ == "__main__":
    main()
