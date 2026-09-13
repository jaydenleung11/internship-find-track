# Design & Feature Notes — Scraped from Three Competitor Sites

> Captured 2026-09-12 from `interninsider.me`, `interndock.com`, and `whali.com`.
> **Firecrawl's MCP connector here exposes only search and research tools, no scrape/crawl
> tool**, so this was done with the in-app browser (which renders their JavaScript) plus
> WebFetch. Public marketing and directory pages only; nothing behind a login, and no account
> was created.
>
> Purpose: pull concrete layout, filter and card patterns so the dashboard looks intentional
> rather than like an unstyled data table. Read this before writing any dashboard code.

---

## 1. Intern Insider — the faceted directory pattern

**What it actually is.** Not a job board with a search box. The `/internships` page is a
**directory of entry points**, and the board is what you land on after picking one.

Structure of the landing page, top to bottom:

1. A headline that is a live count: *Browse 24,971 open internships*, with a subhead naming
   the corpus size, *from 4,205 companies*.
2. **Four quick-filter chips** above everything else: New this week · Remote · Paid ·
   **Visa sponsorship**.
3. Six facet groups, each a grid of labelled links **with a count in parentheses**, and a
   *View all N* link in the group header:

| Facet group | Example entries |
|---|---|
| By role | Finance (1183), Accounting (1928), Data Science & Analytics (794) |
| By industry | Financial Services (1640), Insurance (612) |
| By location | New York, New York (885); **Toronto, Ontario (598)**; San Francisco (328) |
| By field of study | Finance (3953), Economics (2494), Computer Science (4466) |
| By term | **Summer 2027 (10249)**, Winter 2027 (3103), Summer 2028 (310) |
| Top companies hiring | per-company counts |

**The listing page** (`/internships/roles/finance`) is deliberately dense, not a card grid:

- Breadcrumb: Home / Internships / Roles / Finance
- A result line that states its own limits: *1183 open roles · showing the 60 most relevant ·
  44 companies · **202 added this week***
- Rows **grouped under an employer header** that carries its own count (*AllianceBernstein —
  11 roles*), then two-line rows per role: bold title, grey location beneath
- Right-aligned per row: a green **New** badge and an external-link icon
- Share affordances on the collection itself: Copy link · Share on X · LinkedIn

### What to take

- **Counts on every facet.** This is the cheapest thing on the page and does the most work.
  A facet reading *Sales & Trading (3)* is honest and still feels alive; an unlabelled filter
  dropdown feels dead.
- **Quick-filter chips for the two or three things that actually decide a click.** For us
  those are not theirs. Ours should be: **Freshman-eligible · Toronto · Cold-email target ·
  No sponsorship needed**.
- **Visa sponsorship as a first-class filter** is direct validation of the `work_auth_flag`
  column. They put it in the top four for a reason.
- **Term as a first-class facet** validates `target_term`.
- **Group rows by employer, not by posting.** For a tracker whose whole thesis is
  firm-accessibility tiers, the employer is the meaningful unit.
- **State the result set's own limits in one line.** *Showing the 60 most relevant* is more
  trustworthy than silently truncating.

---

## 2. Intern Dock — freshness, the kanban tracker, and the timeline

### The freshness bar, which is the best idea on any of the three sites

The board header is a single strip of trust signals:

> **32,538** active · **1020** new today · Updated **18 minutes ago** · Next wave **00:18:25**
> · How it works

A **live countdown to the next refresh** turns a static page into something visibly running.
Ours updates far less often, which makes the equivalent more useful, not less: it answers
"is this stale?" before he has to wonder.

Adapt as: *N live · N added this week · last scanned 6 hours ago · next scan in 4h 12m*.

### Left sidebar, grouped by section

`DASHBOARD` → Dashboard · `INTERNSHIPS` → Internship Board, Search · `TRACKER` → Tracker,
**Contacts**, **Calendar** · `INTERNSHIP TOOLS` → Oracle, Resume Builder, ATS Optimizer, AI
Resume Review. Section labels in small caps above each group. Cheap, and it scales past the
four views we need.

Note **Contacts** and **Calendar** sitting under Tracker rather than under the tools. That is
the right instinct for our phase-2 outreach work.

### The tracker itself

- **Kanban with drag-and-drop**: Interested → Applied → Interviewing → Offer. Cards carry
  company logo, company name, role, and a small status chip.
- **View toggle: Dashboard / Board / List.** One dataset, three densities.
- **Dashboard stat tiles** each pair a number with a delta or a qualifier: Total Applications
  26 *(8 this week)* · In Progress 12 *(active applications)* · Active Rate 38% *(in progress
  vs total)* · Offers 2 *(Great work!)*.
- **Application Pipeline** horizontal bar chart, status distribution across stages.
- **Weekly Activity**, a 7-bar chart of applications added.
- **Upcoming**, a list of scheduled next steps with relative dates: *Stripe Interview —
  Tomorrow, 2:00 PM*.
- **Recent Activity** feed: *Moved Spotify to Applied — 2h ago*.

### The application-timeline view, which the brief specifically asked for

Their `Summer 2027 Internship Timeline by Company` guide is organised **by industry sector**
(Big Tech, AI/Data, Quant/Trading, Investment Banking, Consulting, Accounting, Media,
Defense, Healthcare), and each entry is just two fields:

```
Company              Opening date indicator
Google               ~August 26, 2026
D. E. Shaw           Open now
```

**The whole idea is in the date convention**, which has exactly three states:

| State | Meaning |
|---|---|
| `Open now` | live today |
| `~<date>` | **approximate**, carried over from last cycle's actual opening date |
| `Deadline passed` | window closed |

That `~` is the good bit. Rather than leaving an unopened program blank, it publishes **last
cycle's date as an explicit estimate**. For freshman programs, whose windows are narrow and
easy to miss, that is exactly the affordance needed — and it is precisely the state the
Goldman Possibilities Series row is in right now.

**Adopt the convention, reject their data.** Their finance dates (Goldman 15 Aug 2026;
JPMorgan, Morgan Stanley, BofA, Citi, Wells Fargo all ~1 Jul 2026) are the **summer analyst
cycle for rising seniors**. Copying them would reproduce the exact error the deadline
verification just corrected. Our timeline is built from the firms' own pages, per cohort.

### What to take

- The freshness strip with a next-scan countdown.
- The three-state date convention, mapped onto the existing `opens` column: `Open` ·
  `~YYYY-MM-DD` (new, meaning last cycle's date as an estimate) · `Closed` · `Unknown`.
- A timeline view grouped by **firm tier** rather than by industry, since tier is our
  organising idea.
- Stat tiles that pair a number with a qualifier, never a bare number.
- The Dashboard / Board / List toggle.

---

## 3. Whali — concept only, and one hard constraint

A cold-email platform for students. Features, as stated on their own pages:

1. **AI personalisation** reading the recipient's LinkedIn, recent posts, podcast
   appearances and company news, to open with a line that proves research was done. Their
   own sample opens by citing a specific September podcast episode on AI in healthcare M&A.
2. **Contact database and search** — filter by role, seniority, industry and hiring activity.
3. **CV parsing** to match the sender's strongest credentials, projects and wins to each
   recipient automatically.
4. **Auto follow-ups** on a fixed cadence: initial Day 0, follow-up 1 Day 3, follow-up 2
   Day 7.
5. **Send from your own inbox** via Gmail or Outlook OAuth, so replies land normally.
6. **Draft approval control** — "you approve every send", with two-click editing and
   batch approval.
7. **Open, click and reply tracking.**

### The hard constraint, flagged as instructed

**Their contact-finding runs on a paid database of 275M+ profiles across 70M+ companies.**
We do not have that, are not buying it, and must not quietly design as though we do.

Contact finding for our phase 2 works off free and manual sources only:

- the firm's own website and team pages
- **LinkedIn browsed manually by Jayden**, never automated
- the NYU and Stern alumni network
- conference, deal and league-table mentions that name individuals

**This is an open constraint, not a solved problem.** It is the single largest gap between
what Whali does and what we can build, and it means outreach volume will be low and
hand-curated. That is not necessarily worse for a freshman — ten researched emails to
Toronto boutiques will outperform two hundred generated ones — but it must be planned for
rather than discovered later.

### What to take, when phase 2 starts

- **The personalisation bar**: cite one specific, checkable artifact. Generic praise for a
  firm is worse than no email.
- **CV-aware selection**: he has the hedge-fund internship, the published paper, and the
  Canadian-citizen angle. Which one leads should change per recipient, not per template.
- **The Day 0 / Day 3 / Day 7 cadence** as a manual reminder schedule in the tracker.
- **Draft approval as an enforced rule**, which we already have: Claude drafts, Jayden sends.
  Whali treats this as a feature; for us it is a boundary.
- **Reply tracking** degrades to the `outreach_status` column, updated by hand.

---

## 4. The four adaptations, as decided

| # | Adaptation | Source | Decision |
|---|---|---|---|
| 1 | Filter sidebar plus result grid on the main view | Intern Insider + Intern Dock | Build it. Sidebar carries every tracker column as a facet **with counts**; four quick-filter chips on top: Freshman-eligible, Toronto, Cold-email target, No sponsorship needed. Group results by firm. |
| 2 | Application-timeline view | Intern Dock | Build it, grouped by **firm tier** not industry. Adopt the three-state date convention including `~` for last-cycle estimates. Build the data from firm pages, never from their guide. |
| 3 | Targeted career-page monitoring | Intern Insider, scoped down | Monitor only the firms in `context/firm-tiers.md` via their public ATS boards. Their 200,000-page crawl is the wrong shape for us; the Tier D boutiques are the postings no aggregator carries. |
| 4 | Growth-signal flags on Cold Email Targets | Whali concept | Build the **flag**, not the engine. Surface recent funding, visible expansion, or adjacent-role postings as a soft receptivity signal. Sources are public news and the firm's own ATS board. No contact database. |

### One thing none of the three do, which we should

All three are built for a student with no constraints, browsing a national corpus. Jayden has
two hard filters that reorder everything: **he graduates June 2030**, and **he is on an F-1
visa while being a Canadian citizen**. Those two facts disqualified five of six programs in a
single afternoon of checking.

So the dashboard's first job is not search. It is to answer, on load: *what is open to me,
specifically, right now?* That means a graduation-window check and a work-authorization
check surfaced on every card, not buried in a filter panel. None of the three sites does
this, because none of them knows who is looking.
