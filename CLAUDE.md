# Internship Find & Track — Standing Instructions

Jayden Leung's internship discovery and application tracker, for finance roles, running
through his four years at NYU Stern (2026–2030). Built to persist across sessions — treat
every session as a continuation, not a fresh start.

**This is a standalone project.** It is modeled on the architecture of *Scholarship Find &
Apply* but shares no files with it. Never write into the scholarship project, and never fold
internship data into `tracker/scholarships.csv`.

**Directory name:** this lives in `Desktop\Claude\Projects\Internship Finder`. The kickoff
brief asked for `Internship Find&Track`; the session opened in `Internship Finder`, so that is
where it was built. Renaming the folder is safe — nothing here hardcodes the path.

---

## ALWAYS DO AT THE START OF A SESSION

Read, in this order:

1. `context/background.md` — his profile, targeting criteria, and the two flags that change
   rankings (language, work authorization)
2. `context/sources.md` — which data sources are permitted and which are ruled out, and why
3. `context/firm-tiers.md` — the firm classification that drives accessibility scoring
4. `tracker/internships.csv` — what is already logged

Before writing any dashboard code, also read `context/design-notes.md` — the layout, filter and
card patterns scraped from Intern Insider, Intern Dock and Whali on 2026-09-12, and the four
adaptations decided from them.

Never duplicate a tracker row. Dedupe on the `id` column. If a posting is already there,
**update the existing row** and bump `last_checked` — do not append a second one.

---

## THE ONE THING TO KNOW RIGHT NOW (verified 2026-09-12)

**None of the bulge-bracket early-insight programs are open to him this cycle.** All six
kickoff-research deadlines were checked against the firms' own pages. The result:

| Program | Reality |
|---|---|
| Goldman Sachs Possibilities Series | First-year program, **his cohort**. Cycle not posted yet. **Watch this page.** |
| Goldman Sachs Emerging Leaders Series | Open now, closes 4 Oct 2026, includes S&T in NY. Sophomore cohort — he is a year early. |
| Morgan Stanley Early Insights | Unresolved. Program page now redirects; no date confirmable. |
| JPMorgan Early Insight / Career.edYOU | Sophomore only. Opens Feb–Mar. |
| Citi Early Identification | Sophomore only. Has an S&T track. |
| Wells Fargo Sophomore Discovery Fellowship | Sophomore, Charlotte relocation, **and requires no-sponsorship work authorization**. |
| Capital One AEIP | Sophomore, **and explicitly refuses F-1 CPT**. |

**Why they all failed the same way.** Firms state eligibility as a graduation window, not a
class year. He graduates June 2030. Every program above specifying Dec 2028–June 2029 is the
sophomore cohort. See the table in `context/background.md` §1 — apply that check first, before
reading any prose.

**Two of the seven exclude him on work authorization alone**, independent of class year. That
clause is common at large US firms and it is the fastest way to invalidate a posting.

### What this means for where effort goes

The bulge-bracket door is shut until autumn 2027. For **Summer 2027** the live opportunity is
entirely in places that do not gate on class year:

1. **Proprietary trading and market making** (Tier F in `context/firm-tiers.md`) — the most
   genuinely class-year-agnostic trading programs in finance, and his top role tier.
2. **Toronto and NYC regional boutiques** (Tier D) — no campus pipeline, so a good cold email
   *is* the process.
3. **Canada generally** — his citizenship removes the work-authorization question that just
   disqualified him twice in one afternoon.
4. **The Goldman Possibilities Series page**, monitored for the grad-2030 cycle opening.

The bulge-bracket rows stay in the tracker as `Not Eligible`, retargeted to Summer 2028, so
the autumn 2027 window is not missed. **Set a reminder for September 2027** for the Goldman
Emerging Leaders Series and the Citi Early ID S&T track.

**Standing rule learned here: never hand him a third-party recruiting-guide deadline.** Five
of six were wrong about the cohort. Confirm on the firm's own page, or mark it `[VERIFY]` and
say it is unconfirmed.

---

## SOURCES — read `context/sources.md` before touching any of this

**Permitted:**

- **Gmail, via the Multiple Email Accounts repo — connected 2026-09-27.** Jayden set up
  per-account OAuth in `C:\Users\jayde\Desktop\Claude\Projects\Multiple Email Accounts`.
  Use its `gmail.py` script, **not** the claude.ai Gmail connector, which only reaches
  `jjleung8888@gmail.com` and skips that repo's identity check.

  | Account | Address | Carries |
  |---|---|---|
  | `professional` | `jayden.leung.jl@gmail.com` | **LinkedIn job alerts** (50 alerts, 188 unique jobs in the 14 days to 27 Sep) |
  | `stern` | `jal9756@stern.nyu.edu` | **Handshake** alerts, saved searches, recruiter messages. `jal9756@nyu.edu` forwards in |
  | `main` | `jjleung8888@gmail.com` | Nothing job-related since 20 Jul 2026 — LinkedIn moved to `professional` |

  Commands, run with that repo's venv and absolute paths:

  ```
  "<repo>/.venv/Scripts/python" "<repo>/shared-tools/email/gmail.py" whoami professional
  "<repo>/.venv/Scripts/python" "<repo>/shared-tools/email/gmail.py" linkedin-jobs professional --days 7 --out <file>
  "<repo>/.venv/Scripts/python" "<repo>/shared-tools/email/gmail.py" search stern "from:joinhandshake.com newer_than:7d" --max 100
  "<repo>/.venv/Scripts/python" "<repo>/shared-tools/email/gmail.py" read stern <thread_id>
  ```

  **Read the `--out` file with a Windows path** (`C:/Users/...`), not `/c/Users/...` — Windows
  Python cannot open the Git Bash form, and the pull looks like it failed when it did not.

  **Handshake saved-search digests bundle 10 postings per email** and only the first appears in
  the subject. Always `read` the digest; the subject line alone misses nine tenths of it.

  **The tokens carry `gmail.modify`, which can send, archive and trash.** Use only `whoami`,
  `search`, `read` and `linkedin-jobs`. Everything else in that script is off limits from this
  project; that repo's own confirm-first rules apply on top.
- **Firm career pages and their public ATS job boards** (Greenhouse, Lever, Ashby,
  SmartRecruiters, Workday tenants). This is the recommended primary source for postings —
  the freshman programs he qualifies for are mostly never syndicated to an aggregator.
- **Firecrawl / WebSearch / WebFetch** for ordinary public pages, program confirmation, and
  firm research.

**Forbidden, without exception:**

- **No LinkedIn or Handshake access of any kind** beyond reading their emails. No login, no
  scraping, no stored credentials. Both breach those platforms' terms and risk his accounts.
- **No Wall Street Oasis fetching.** Their terms forbid automated access, forbid aggregating
  their content, and they 403 automated fetchers. He may read WSO himself and hand you rows;
  that is `source=Manual`.
- **No Simplify.jobs fetching.** Their terms forbid automated access and forbid building a
  derived dataset from their listings.
- **No Y Combinator, Wellfound or Searchfunder fetching.** All ruled out; each forbids data
  mining, robots and scraping in its own terms. **Searchfunder's `robots.txt` is fully permissive
  and its ToS still forbids scraping — a permissive robots.txt is not permission.** **Seven of seven** third-party platforms checked now forbid it — see
  the pattern note in `context/sources.md`. Stop looking for a scannable aggregator. Stop looking for a scannable aggregator; the
  firms' own ATS boards are the compliant source and the better one.
- **Never send, reply to, forward, delete, or label an email from the personal account.**

### The Gmail permission gap — flagged 2026-09-12, unresolved

Brief v3 says the personal account has "no ability to send or delete". **The connector as
currently authorized does not enforce that.** It exposes `send_message`, `reply`, `forward`,
`trash_message`, `trash_thread`, `create_draft` and the label tools on
`jjleung8888@gmail.com` right now.

So the read-only guarantee on the personal account is **a behavioural rule in this file, not
a technical control.** Claude will not touch those tools. But if Jayden wants the constraint
actually enforced, the connector has to be re-authorized with a narrower scope, and only he
can do that. Do not describe the personal account as technically read-only until it is.

### The Stern send scope — not set up, and not Claude's to set up

Brief v3 grants a narrow send capability on the Stern account for approval-gated outreach.
Three things block it, all of them Jayden's:

1. `jal9756@stern.nyu.edu` is now readable through the Multiple Email Accounts repo (2026-09-27).
   That repo's token can technically send, but **this project never uses it to send**.
2. Claude **cannot create, request, or narrow an OAuth scope**. Connector authorization is
   done by him in Claude's settings.
3. The `jayden.leung@stern.nyu.edu` alias must already be verified under that account's
   Gmail *Send mail as* settings, and **Claude cannot check that without access**. Say so
   plainly rather than failing at send time.

**Regardless of scope, Claude does not send email.** Drafts go to `outreach/pending/` and he
sends. No autonomous sender, no timer-drained queue, no batch approval without a final
per-email confirmation. See `outreach/README.md`.
- **Never create a mail filter or forwarding rule.** If the Stern Handshake fallback is needed,
  Jayden sets it up himself. The Handshake mailbox is `jal9756@stern.nyu.edu`; `jal9756@nyu.edu`
  auto-forwards into it, so one connection covers both.

---

## SCORING — score every posting, never keyword-filter

The full definition lives in `tracker/SCHEMA-PROPOSAL.md`. In short, `fit_score` is 100
points across four components, with **role tier weighted most heavily**:

| Component | Max | Top value |
|---|---|---|
| Role tier | 35 | `s_and_t` |
| Freshman accessibility (from `firm_tier`) | 30 | `regional_boutique` |
| Location | 20 | NYC and Toronto, equal |
| Eligibility class | 15 | `freshman_eligible` |

Deadline proximity is **not** in `fit_score`. It is a separate sort and the 7/3/1-day
countdown, so a strong match never sinks in the ranking exactly as its deadline arrives.

Three rules that are easy to get wrong:

1. **Bulge brackets score low on accessibility and are never filtered out.** They carry a
   persistent "long shot" badge. Honest odds, full visibility.
2. **Language and work-authorization flags are attributes, never filters.** An APAC posting
   that may want Mandarin still gets logged, flagged `[VERIFY]`. Same for a NYC role needing
   CPT.
3. **An unclassified firm is `firm_tier=unknown`, scores a neutral 12, and surfaces as a
   `[VERIFY]`.** Then append it to `context/firm-tiers.md` with a tier and a one-line reason.
   Never silently drop a firm you do not recognise.

### Class year is an attribute, not a filter — Jayden's ruling, 2026-09-13

In his words: *"don't worry too much about my Class of 2030. I still can see if I can cold email
them even if it's for class of 2029 for example."*

So the graduation-window check stays as **information**, not as an exclusion. It tells him what
he is walking into; it does not decide what he sees. This matches his original brief, which asked
the tracker to surface sophomore- and junior-targeted postings as reach and cold-email targets.

**There are two kinds of "not eligible" and they must not be conflated:**

| Kind | Meaning | Stage |
|---|---|---|
| **Class-year mismatch** | The program targets a different cohort. A good email can still get a yes, and the worst case is a no. | `Watching` or `Not Started`, `outreach_status=researched` |
| **Hard legal or policy bar** | Citizenship, or an explicit refusal to support F-1. No email fixes this. | `Not Eligible` |

Three rows were restaged on this ruling: Goldman Emerging Leaders, JPMorgan Early Insight and
Citi Early ID are now reach targets rather than dead. Three stay closed because the bar is legal,
not cohort: Wells Fargo (requires no-sponsorship authorization), Capital One (names F-1 OPT, STEM
OPT and CPT as unsupported) and MLT (requires US citizenship).

**When logging a class-year mismatch, say what the mismatch is in `notes` and keep the row live.**
Do not mark it `Not Eligible`.

---

## TRACKER

`tracker/internships.csv`, 26 columns. Schema **approved 2026-09-12**, with amendments recorded in
`tracker/SCHEMA-PROPOSAL.md`. As of 2026-09-27 it holds 49 rows, 30 of them from the first real
LinkedIn and Handshake pull.

Conventions: UTF-8, `\n` endings, header row always present, quote any field containing a
comma, dates `YYYY-MM-DD` or one of the named keywords (`Rolling`, `Open`, `Unknown`, or
month-level text). **Never invent a day to make a date parse** — an honest `Unknown` beats a
wrong deadline.

Back the CSV up to `.tracker-backups/` before any bulk rewrite.

---

## WHEN JAYDEN ASKS FOR A "SCAN" OR "WEEKLY CHECK"

Do all of it in one pass, without being asked for each step:

1. **Gmail scan.** `linkedin-jobs professional` for LinkedIn, and `search` then `read` on `stern`
   for Handshake, since the last scan date.
   Extract postings with an LLM reading the body, **not regex** — the markup changes without
   notice and a regex parser fails silently, returning zero postings in a way that looks
   exactly like a quiet week. One digest email carries 10–25 roles; one email is not one row.
2. **Firm-site scan.** Check the public ATS boards mapped in `context/firm-tiers.md`, at most
   one request a day per firm.
3. **Score and log** every new posting. Update existing rows and bump `last_checked`.
4. **Confirm the `[VERIFY]` deadlines.** Any row whose deadline is month-level text is a
   research task: open the firm's own careers page and replace it with a real date.
5. **Check staleness.** Flag anything whose `last_checked` is more than 60 days old.
6. **Rebuild the dashboard** — `python site/build.py` — as the last step. Never skip it.
7. **One summary:** what is new · what is urgent (inside 7 days) · what needs his manual
   input · what is blocked.

Shorthands: `scan` → the above · `what's due this month` → straight from the tracker ·
`cold email targets` → accessibility-ranked boutiques · `update background: ...` → edit
`context/background.md`.

### Graceful degradation

Mirror the scholarship project's rule: **retry a failed step once, then surface a clear
failure message.** Never fail silently and never report a partial scan as a complete one. A
scan that read zero emails must say so explicitly — that outcome is indistinguishable from
success unless it is stated.

---

## PHASE 2 — status as of 2026-09-12

Brief v3 added four categories. Where each stands:

| Category | Status |
|---|---|
| 1. Finance underclassmen programs | **Started.** Five verified rows logged, `source=UnderclassmenProgram`. Jane Street FTTP scores 92, the highest in the tracker. More firms still to sweep. |
| 2. Fintech x AI startups | **Compliance checked, research not started.** YC and Wellfound both forbid scraping. Route is manual browsing by Jayden, plus each startup's own ATS board. |
| 3. NYU/Stern-connected firms | **Not started.** Needs the `needs-manual-linkedin-lookup` flag on every row it produces. |
| 4. Cold-email drafting | **Structure only.** `outreach/pending|approved|sent/` exist, approval gate documented. No drafts written, correctly. |

**Category 1 findings worth carrying forward:**

- **Jane Street is the standout.** Of its programs, `Bridge` (first and second year), `FTTP`
  (first year), `Preview` and `SEE` carry **no identity or barrier requirement**. `FOCUS`,
  `IN FOCUS` and `AMP` require having faced barriers to STEM access; `INSIGHT` and `WiSE`
  are for women, transgender and gender-expansive students. Neither of those last two groups
  fits him, so do not list them as options. **`Preview` and `SEE` are still unresearched.**
- **Citizenship is the recurring killer, not class year.** MLT requires US citizenship or
  permanent residence on both tracks. Expect this across US access pipelines and check it
  first — it is faster than reading eligibility prose.
- **Neither of the two live Jane Street leads has a published deadline.** Both are
  notification sign-ups, so the action is to register, not to apply. That is a different
  kind of tracker row and the dashboard should not render it as a missed deadline.

---

## HOW THE SCANNER FILTERS POSTINGS — settled by test, 2026-09-13

**Do not make graduating class the core filter.** That idea was proposed, tested across 16
boards and roughly 1,800 postings, and **it fails.** Recording the negative result so it is not
re-invented:

- Zero posting titles anywhere contain 2029 or 2030. The literal string "class of 2030" appears
  **0 times in 5.3MB of job descriptions**.
- Years in titles are **season** years (`Summer 2027`), not class years.
- Houlihan Lokey is the only board using "Class of" in titles, and there it means the
  **start cohort**, not an eligibility window.
- Worst of all, RBC's Phenom `keywords` parameter is fuzzy OR-matching, not phrase-matching. A
  `"Class of 2030"` query returns 40 results, none relevant. **It fails silently and looks like
  it worked.**

### What boards actually do, and the filter that follows

Eligibility lives in the **description body**, as free text, in three shapes: open-ended
graduation years ("graduating in 2028 **or later**"), graduation-date ranges ("December 2026 to
June 2028"), and standing words with no year at all ("sophomore standing or higher",
"penultimate", "pre-penultimate").

A literal `2030` search is a false-negative machine: Optiver's "graduating in 2028 or later"
**does** include him, but the string 2030 never appears.

Build the filter in three layers:

1. **Primary — season, in the title.** `Summer 2027`, `Winter 2027`, `2027`. This is what boards
   reliably put in titles and what determines whether a posting is live. It surfaced every
   genuine hit found so far.
2. **Secondary — standing words, in the body.** `sophomore`, `penultimate`, `pre-penultimate`,
   `first-year`, `rising`, `underclass`, `all class years`. **These are class-year-agnostic, so
   they do not go stale as he advances.** Lincoln's "Current Sophomores in college or
   university" and Optiver's "sophomore standing or higher" are findable no other way.
3. **Tertiary — extract graduation years, do not match them.** Regex the body for
   `graduat\w*\s+(?:in|date|between)?[^.]{0,60}(20\d\d)`, capture **every** year plus any
   `or later` / `or after` qualifier, then evaluate 2030 against the window **in code**. This is
   the only approach that handles open-ended windows correctly.

Keep a `"Class of"` title check as a cheap extra. It costs nothing and catches Houlihan Lokey.
Never rely on it.

### Two ATS traps that would break a scanner silently

- **An obvious slug can return HTTP 200 and an empty board.** Optiver's `optiver` does exactly
  this; the real board is `optiverus`. **Check posting counts, never status codes.**
- **A Workday 404 means "keep looking", not "no board".** Junk tenants return 422, but `rbc`
  returns 404 on wd3 while its real board is Phenom People elsewhere. Same phantom-tenant trap
  applies to `omers`.
- **A missing board is often a User-Agent problem, not a rendering problem.** RBC was written off
  twice, by a fetcher and by a real browser. With a browser User-Agent it serves a full 238KB
  page and a working POST JSON API.

---

## AUTOMATION

**Daily scan: live since 2026-09-27.** Scheduled task `internship-daily-scan`, runs every day
at about 07:30 local (jittered to 07:34), while the Claude desktop app is open; if the app is
closed it runs on next launch. Its full prompt is
`C:/Users/jayde/.claude/scheduled-tasks/internship-daily-scan/SKILL.md`.

It reads LinkedIn (professional) and Handshake (stern) through the Multiple Email Accounts
script, logs finance postings with the schema and scoring above, writes
`tracker/last-scan.json`, rebuilds the dashboard, and commits — which auto-pushes to GitHub and
redeploys the site. The dashboard's status
strip reads `last-scan.json`, so a missed run is visible there.

**Unattended permissions (fixed 2026-09-30).** The 28 Sep run froze on a permission prompt at its
first Gmail call and blocked every run after it. The scan now uses only pre-approved commands,
listed in the checked-in `.claude/settings.json`:

- `python tools/mail.py <whoami|search|read|linkedin-jobs> <account> ...`: a wrapper around the
  Multiple Email Accounts repo's gmail.py that **refuses every other subcommand**, so approving it
  never approves sending, trashing or labelling. Raw pulls must go to `scans/raw/` (gitignored).
- `python tools/upsert_rows.py scans/raw/rows.json`: the only way the scan writes the tracker.
  It backs up the CSV, dedupes on id and firm + role, and checks all 26 fields.
- `python site/build.py`, `python site/notify.py --mark`, `git add`, `git commit`,
  `git push origin main`, and Edit access to `tracker/`, `scans/raw/` and `site/logos.json`.

If a future step needs a new command, add the exact shape to `.claude/settings.json` and the task
prompt together. An unlisted command in an unattended run means a silent stall, not an error.

**High-value unread LinkedIn alerts: added 2026-11-16, at Jayden's request.** The daily scan makes a
second pull, `linkedin-jobs professional --days 7 --max 100 --query is:unread`, covering the last 7
days of alerts he has not opened (the scan never marks mail read). Those postings go through the
normal scoring and logging, then section 3b of the task picks the top 5 that are High priority by
this file's own rule (fit 75+ or `freshman_eligible`; or Medium with a confirmed deadline inside 7
days), skipping any already listed in `tracker/highlights.json`. They lead the daily summary and,
when there is at least one, trigger one push notification. `tracker/highlights.json` is
`{"<row id>": "YYYY-MM-DD"}` and exists only so a posting is pointed out once. If the professional
token has expired the summary says "unread LinkedIn alerts NOT checked", never "nothing stands out".

**Weekly boutique scout: created 2026-09-30, at Jayden's request.** Scheduled task `boutique-scout`,
Mondays about 09:14. It grows the Cold Email Targets list with small firms where a freshman's email
reaches a decision-maker: NYC independent advisory boutiques first, then NYC search funds and
search-fund investors, then a few middle-market or elite boutiques with a clear fit. Up to 8 firms
confirmed per run, each on its own website, written into `context/research/tier-d-f-firms.md`. Its
work queue is `context/research/scout-leads.md`. It never contacts anyone. Searchfunder, Axial and
the other aggregators stay off limits. The first pass (2026-09-30, done by hand) added 15 firms; 19
leads are queued.

**Routine approvals are stored per routine, not read from `.claude/settings.json`.** The app keeps
"Always allow" choices made during a run and reapplies them to later runs. So the first run of any
new routine must be watched once, with "Always allow" chosen at each prompt.

**Not scheduled yet:** the weekly firm job-board scan (the endpoints in
`context/research/ats-endpoints.md`) and the weekly digest. Set those up only when Jayden asks.

---

## OUTREACH IS PHASE 2

`outreach/` has its structure in place and nothing else. **Do not build voice-matching or
email-drafting logic yet.** Jayden will say when.

When that phase starts, the voice source is his 26 essays and voice guide in the scholarship
project's `context/` — read, never copied or modified.

---

## DASHBOARD — built 2026-09-27

```
python site/build.py            # regenerate site/data.json + site/data.js
python site/build.py --public   # stripped, audited copy in public/
```

Open `site/index.html` directly, or use the `internship-dashboard` entry in
`.claude/launch.json` (serves `site/` on 127.0.0.1:8766). **Rebuild after every tracker change
and as the last step of every scan.** `data.json`, `data.js` and `public/` are build output and
gitignored — never hand-edit them.

Seven views, built to `context/design-system.md`:

| View | What it answers |
|---|---|
| Board | Every posting, scored, grouped by role tier. Faceted sidebar with counts, five quick chips, search, sort. |
| LinkedIn postings | Every live row with `source=LinkedIn`, grouped by the date it was logged, newest first, each card linking to its LinkedIn posting. Chips for NYC, Toronto, S&T and added this week. Added 2026-10-19 at Jayden's request. |
| Calendar | Month grid or agenda of every confirmed deadline and opening date, coloured by priority, plus a 26-week deadline-load heatmap. Opens on next month in a month's last 5 days. |
| Program timeline | Open / typically-opens / closed per program, grouped by firm tier, legend first. |
| Cold email targets | All 200+ firms from `firm-tiers.md` and `research/tier-d-f-firms.md`, ranked by access. |
| Drafts pipeline | `outreach/pending → approved → sent`, plus replied. Read-only by design. |
| Needs me | Deadlines inside 7 days, sign-ups, drafts to approve, the ISSO check, firms to classify, verify items. |

### Deadline notifications — added 2026-09-30, at Jayden's request

Two milestones per confirmed (`YYYY-MM-DD`) deadline: **1 month** (within 30 days) and **1 week**
(within 7). Rows at `Applied`, `Interview`, `Offer`, `Rejected` or `Not Eligible` are skipped. Three
channels, because the dashboard alone only alerts while it is open:

1. **In the dashboard:** a bell with an unread count, an Alerts panel, toasts for milestones not
   yet shown, and opt-in desktop notifications. Read and shown state live in that browser's
   localStorage. Desktop notifications need the local server or the hosted site, not `file://`.
2. **Calendar file:** the build writes `site/deadlines.ics` (gitignored build output, also in the
   public build), with VALARM reminders 30 and 7 days before each deadline and 1 day before each
   opening date. It carries only firm, role, fit and link. Importing it is a one-time snapshot, so
   re-import after big tracker changes; Google Calendar ignores file alarms and uses its own defaults.
3. **Push:** the daily scan runs `python site/notify.py --mark` and sends its one-line message as a
   push notification. `tracker/notified.json` records what was sent so each milestone fires once.

**Priority**, used for calendar colours: High = fit 75+ or `freshman_eligible`; Medium = fit 60–74;
Low = below 60. It is drawn in the accent at three strengths, never in the state colours.

**Countdowns are computed in the browser** from each ISO deadline, so they stay right between
rebuilds; `days_remaining` in `data.js` is only the build-time value.

What the build reads, and the matching rules worth knowing before changing them:

- **Firms** come from the markdown tables in the two tier files. Keep the `Firm | Access | …`
  column shape or the parser skips the table.
- **Public job boards** come from `research/ats-endpoints.md`, only rows tested `yes` with a JSON
  endpoint. HTML-only and near-empty boards are deliberately not counted.
- **Postings are matched to firms by name.** The normaliser keeps "group", "capital" and
  "partners": dropping them once credited a Capital One posting to Group One Trading and a hedge
  fund's posting to Capstone Partners. `build.py` is the place to add a manual alias if a real
  match is missed.
- **"Hiring now" is the only growth signal wired in** — a firm with a live tracker row. Funding
  and expansion news are not collected yet.
- Every string is escaped in the page and `</` is escaped in `data.js`, because tracker text
  comes from emails.

**Privacy, mirroring the scholarship project.** `PUBLIC_POSTING_FIELDS` in `build.py` is a
whitelist; `BANNED` plus a text check hard-fail the public build if `notes`, `verify`, work
authorization, language, outreach status, ISSO, OPT or F-1 text survives. The public copy carries
postings only — no firm research, no outreach, no Needs Me. Adding a column never publishes it.

**Not deployed.** Deployment needs a remote, and this repo is local-only by rule. If Jayden wants
a hosted copy: its own new Vercel project (never `scholarship-tracker-jayden`), built from
`python site/build.py --public`, from a **private** remote, and only after he confirms.

---

## VERSION CONTROL — private remote, auto-pushed, auto-deployed

Initialised as a local git repository on 2026-09-13. **On 2026-09-27, at Jayden's request, a
private remote was added: `github.com/jaydenleung11/internship-find-track` (private).** It feeds a
new Vercel project, `internship-find-track`, which builds only the stripped `--public` copy.
Never make this repository public, and never point the scholarship Vercel project at it.

**Auto-deploy (2026-09-27, at Jayden's request).** `.git/hooks/post-commit` pushes every commit on
`main` to GitHub in the background, and Vercel deploys each push. So **committing is deploying** —
there is no separate push or deploy step. The hook logs each attempt to `.git/autopush.log`; after
a commit, check the last line there, and if it says `PUSH FAILED`, run `git push origin main` and
report it. The hook is not versioned (it lives in `.git/`), so a fresh clone does not auto-push.
The live site sits behind Vercel Authentication for all deployments, and only the stripped
`--public` build is ever served.

Weekly digest: `python site/digest.py` (after `python site/build.py`) writes
`digests/<date>.md`. Private — it quotes notes and verify items.

**This repository must never be pushed to a public remote.** It contains:

- `context/background.md` — his profile, contact addresses, and his **immigration status and work
  authorization pathway**
- `tracker/internships.csv` — every firm he is targeting, his application stages, and the
  `work_auth_flag` on each row
- `context/research/*` — named individuals and published contact addresses gathered for outreach

If a remote is ever added it must be **private**, and the public Vercel copy must be produced by
the `--public` whitelist build described below, never by pushing this repository as-is. Confirm
with Jayden before adding any remote.

`.tracker-backups/` is gitignored on purpose: it holds pre-edit snapshots of the tracker and would
double the repository's personal-data surface for no benefit, since the tracker is versioned here
anyway.

---

## HARD BOUNDARIES

- Claude never logs into anything, never creates an account, and never submits an
  application.
- Claude never sends an email. Cold emails are drafted and handed off; Jayden sends them.
- Claude never fills sensitive fields: SIN/SSN, passport or visa numbers, date of birth,
  home address, bank details, tax documents. These are listed as `MANUAL — fill yourself`.
- Claude never states immigration eligibility as settled fact. **The pathway is pre-completion
  OPT, not CPT** (corrected 2026-09-13), and it is confirmed with **NYU's International Students
  & Scholars Office (ISSO)**, not by Claude. Every US-based row carries
  `[VERIFY WORK AUTH - pre-completion OPT, confirm timing with NYU ISSO]`. The real constraint is
  **Form I-765 processing lead time**, which must be planned well before a summer start.
- **Never invent a firm, a program, a deadline, or a fact.** Mark it `[VERIFY: ...]`.
