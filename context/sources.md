# Data Sources — What Is Allowed, What Is Not

> Compliance research completed 2026-09-11. **Re-check anything marked "verified
> 2026-09-11" every six months** — terms change, and a source being fine last year is not
> evidence it is fine now.
>
> The rule this file enforces: *a source is only usable if the operator either publishes a
> machine-readable feed for this purpose, or their terms do not forbid automated reading.*
> Account suspension and a cease-and-desist are both worse outcomes than a smaller tracker.

---

## Summary table

| Source | Automated access allowed? | Status |
|---|---|---|
| Gmail — personal (`jjleung8888@gmail.com`) | **Yes** — Gmail API, read-only scope | **LIVE.** Connected and verified. 428 LinkedIn job alerts already labeled. |
| Gmail — Stern (`jal9756@stern.nyu.edu`) | Yes in principle, read-only scope | **NOT CONNECTED.** See "The second account problem". `jal9756@nyu.edu` auto-forwards into this inbox, so this one connection covers both. |
| **Y Combinator** (company directory, Work at a Startup) | **No** | **RULED OUT.** Terms forbid data mining, robots and scraping outright. Verified 2026-09-12. |
| **Wellfound** | **No** | **RULED OUT.** Terms forbid scraping and cap automated load below what a human browser produces. Verified 2026-09-12. |
| LinkedIn (direct) | **No** | Ruled out at kickoff. No public job-reading API; scraping breaches terms. Reached via job-alert email instead. |
| Handshake (direct) | **No** | Ruled out at kickoff. API is issued to university career-services offices, not students. Reached via digest email instead. |
| **Wall Street Oasis** | **No** | **RULED OUT.** Terms forbid it in four separate places. Verified 2026-09-11. |
| **Simplify.jobs (the site)** | **No** | **RULED OUT.** Terms forbid automated access *and* building a derived dataset. Verified 2026-09-11. |
| Simplify's public GitHub repo | Grey area, low value here | Lead pointer only, not a scheduled source. |
| **Searchfunder** (search fund / ETA board) | **No** | **RULED OUT for automation.** ToS forbids data mining, robots and scraping. Listings are publicly readable but the apply address is redacted for non-members. Verified 2026-09-13. |
| **Firm career pages via their ATS** | **Yes, where the ATS publishes a public JSON board** | **RECOMMENDED REPLACEMENT.** This is where freshman programs actually live. |

---

## Wall Street Oasis — ruled out

WSO's Terms and Conditions (read at `wallstreetoasis.com/legal`, 2026-09-11) forbid this
directly, and not ambiguously. Four separate clauses bite:

1. **Automated access.** Users may not use "any automated means, including, without
   limitation, agents, robots, scripts, or spiders, to access, monitor, copy, or harvest
   data from any part of our sites, except those automated means that we have approved in
   advance and in writing."
2. **Aggregation.** The prohibited-uses list names "aggregating, copying or duplicating in
   any manner any of the materials or information available from the Web Site." Building a
   tracker out of WSO content is precisely that.
3. **Non-browser tools.** The same list forbids using any engine, software, tool, agent or
   other mechanism to navigate or search the site other than WSO's own search and an
   ordinary third-party web browser.
4. **The licence granted to a reader** is a single copy for personal, noncommercial use,
   with reproduction and distribution prohibited. The clause even purports to forbid
   *linking* to WSO material.

**No API. No RSS.** Neither is offered or mentioned anywhere in the terms. WSO also returns
HTTP 403 to automated fetchers at the edge, so this is enforced technically as well as
contractually.

**What is still fine:** Jayden reading WSO himself in a browser and telling Claude what he
found. A row he dictates from WSO is his own note, not a harvested dataset. Claude must not
fetch WSO pages and must not record WSO as the `source` of an automated scan.

## Simplify.jobs — the site is ruled out, the repo is a pointer at best

**The site.** Simplify's Terms of Use define "Automated Means" to cover scraping, crawling,
spiders, bots, robots, scripts and headless browsers, and prohibit using any of them to
access, query, monitor, copy, index, cache, download, extract, collect, harvest or
reproduce data. They separately forbid creating "any collection, compilation, directory,
dataset, index, candidate or talent database" from site material. Automated access is
permitted only where Simplify expressly authorizes it. No public API or RSS is offered.
Verified 2026-09-11.

**The GitHub repo** (`SimplifyJobs/Summer2027-Internships`, 47k stars, updated daily by
Simplify and Pitt CSC) is a different artifact on a different platform, and reading a public
repo is ordinary GitHub use. Two caveats keep it demoted:

- **It carries no licence file.** GitHub's licence API returns 404 for the repo. It is
  public and forkable under GitHub's own terms, with no further grant of reuse rights. Fine
  to read for leads; do not mirror it wholesale into the tracker.
- **It is the wrong market.** Its categories are software engineering, product management,
  data science/AI, hardware, and quantitative finance — 96 quant roles against roughly 1,400
  engineering-flavoured ones. Essentially no investment banking, no sales and trading, no
  equity research, no private equity. For Jayden's targeting it is close to noise.

**Verdict:** not a scheduled source. If consulted at all, it is a lead pointer — follow the
link to the firm's own posting and record the firm's page as the source.

---

## Y Combinator and Wellfound — ruled out (2026-09-12)

Checked because the Phase 2 brief asks for fintech-AI startup targets from both, and applies
the same verify-before-assuming rule used for WSO and Simplify.

**Y Combinator.** The Terms of Use state that "you will not engage in or use any data mining,
robots, scraping or similar data gathering or extraction methods". They also require users
not to circumvent an IP block. No public API or RSS is offered for the company directory or
for Work at a Startup.

**Wellfound.** The terms forbid using "any automated system (including a spider, robot, or
offline reader)" that produces more load than a human with a conventional browser, and
separately forbid copying or distributing content "through the use of automated or
non-automated harvesting, collection or 'scraping'". An exception exists for search engines
under revocable permission. No public API is mentioned.

**Verdict for both:** Jayden may browse them himself and hand over what he finds
(`source=Manual`). Claude does not fetch either for bulk listing data. Where a startup found
that way runs its own public ATS board, that board is the compliant place to monitor it.

### The pattern, now that four of four have been checked

**Every third-party aggregator checked so far forbids automated access:** Wall Street Oasis,
Simplify.jobs, Y Combinator, Wellfound — plus LinkedIn and Handshake, ruled out at kickoff.
That is not bad luck, it is the business model: listings are the product, so the terms
protect them.

Stop treating "find an aggregator we are allowed to scan" as an open question. **The firms'
own ATS boards are the compliant automated source, and they are also the better one**, for
the reason below.

---

## Searchfunder — ruled out for automation, usable by hand (2026-09-13)

Checked because brief v4 adds it as a source for search-fund / entrepreneurship-through-acquisition
internships.

**The binding clause**, from the Terms of Service at `searchfunder.com/legal`:

> "You understand and agree that you are not permitted to: (i) remove or alter any copyright or
> other proprietary rights notices; (ii) **use any data mining, robots, scraping or similar data
> gathering or extraction methods**; (iii) use any means to discover the trade secrets in the
> Service; or (iv) otherwise circumvent any functionality or security measures that control
> access to or otherwise protect the Service."

**A trap worth recording.** Searchfunder's `robots.txt` is fully permissive — `User-agent: *`
with an **empty** `Disallow:`, plus a sitemap. A permissive robots.txt is **not** permission when
the terms forbid scraping. robots.txt is a crawler convention; the ToS is the agreement. Where
they conflict, the ToS governs. Do not cite a permissive robots.txt as a green light on any site.

**What is actually true about the content.** Job posts are publicly readable without an account —
full description, firm, location, hours, start date. What the paywall withholds is the **apply
address**, which renders as "redacted" to non-members, and the comments. So the membership buys
the contact detail, not the listing.

**The route, therefore:** Jayden browses and applies himself with an account; the tracker logs
what he finds as `source=Searchfunder`. Claude does not fetch the board on a schedule.

**Scoring note:** ETA is deal sourcing and small-business acquisition, not capital markets or
trading. Per brief v4 it is tagged `search-fund-eta` and **kept out of the core role-tier
scoring** built for S&T, hedge funds, PE and IB, so it can be filtered in or out on its own.
Also note the competition is real despite the niche: one undergraduate posting inspected carried
**181 applicants and 5,370 views**.

### Seven for seven

Every third-party listing platform checked now forbids automated access: LinkedIn, Handshake,
Wall Street Oasis, Simplify.jobs, Y Combinator, Wellfound, and Searchfunder. Treat this as
settled. **Do not spend another session looking for a scannable aggregator.** The firms' own ATS
boards are the compliant automated source and the better one.

---

## The recommended replacement: firm career pages via public ATS boards

This is the better source anyway, for a reason unrelated to compliance: **the freshman and
sophomore early-insight programs Jayden actually qualifies for are usually not posted to
LinkedIn or Handshake at all.** They live on the firm's own campus recruiting page. An
aggregator cannot surface what was never syndicated.

Most boutiques and mid-market firms run recruiting on a hosted applicant-tracking system
that publishes a documented public JSON board, built to be read by machines so that job
boards and company websites can embed listings:

| ATS | Public endpoint shape |
|---|---|
| Greenhouse | `boards-api.greenhouse.io/v1/boards/<company>/jobs` |
| Lever | `api.lever.co/v0/postings/<company>?mode=json` |
| Ashby | `api.ashbyhq.com/posting-api/job-board/<company>` |
| SmartRecruiters | `api.smartrecruiters.com/v1/companies/<company>/postings` |
| Workday | per-tenant JSON under the firm's own `myworkdayjobs.com` host |

Reading them is the intended use. **Still check the individual firm's site terms before
adding it to a scheduled scan**, and keep volume to at most one request a day per firm.

Bulge brackets and the large Canadian banks mostly run Workday tenants, which vary. Treat
each as its own small research task rather than assuming a shape.

**Open task:** map each firm in `context/firm-tiers.md` to its ATS and endpoint, starting
with the Toronto and NYC regional boutiques — both the best odds and the least covered by
any aggregator. Record the endpoint in that file next to the firm.

---

## The second account problem — Handshake mail is not reachable yet

Confirmed by inspection on 2026-09-11:

- The Gmail connector is authorized for **`jjleung8888@gmail.com`**. Not
  `jayden.leung.jl@gmail.com`, which is the address the kickoff brief named. **Ask Jayden
  whether that address exists at all** — LinkedIn's alerts are arriving at `jjleung8888`,
  which is also his Claude account address.
- **Address correction (brief v3, 2026-09-12).** The Handshake mailbox is
  `jal9756@stern.nyu.edu`, and `jal9756@nyu.edu` auto-forwards into it. So **one connection
  to the Stern address covers both** and there is no need to authorize two NYU accounts.
  Neither is connected today.
- LinkedIn job alerts are **present and working** in that account: 428 messages under a user
  label "LinkedIn Job Alerts", currently fed by a single saved search on the phrase
  *student intern*.
- **Handshake mail is absent.** A search for Handshake senders across the whole mailbox
  returns two false positives and no digests. Handshake mail is going to `jal9756@nyu.edu`
  only.
- A great deal of NYU mail *is* in the personal account, because NYU offices habitually
  address both. That is incidental CC behaviour, not a forwarding rule, and it does not
  cover Handshake.

**One Gmail connector authorizes one account.** Reaching the NYU mailbox needs a second,
separate authorization, and Jayden has to perform it — Claude cannot add a connector or
complete an OAuth consent screen.

### Path A (try first): connect the Stern account directly

Jayden adds a second Gmail connector for `jal9756@stern.nyu.edu` in Claude's connector settings.
NYU is Google Workspace, so an admin policy may refuse third-party OAuth apps outright. If
the consent screen shows an admin block, Path A is closed — that is a tenant policy, and
there is no student-side workaround.

### Path B (documented fallback): forward Handshake mail to the personal account

Jayden does this himself in Gmail settings on the Stern account: a filter on Handshake's
sender domain with a forward action to `jjleung8888@gmail.com`, plus the one-time
forwarding-address confirmation Google requires. **Claude must not create mail rules or
forwarding on his behalf** — a standing rule that redirects mail is his to set.

If Path B is the route taken, record it here with the date, because it changes how scan
results read: a Handshake posting then arrives with a forwarded header, and the `source`
column must still say `Handshake`, not `LinkedIn`.

**Current state: neither path taken. Handshake coverage is zero.**

---

## Tooling note (2026-09-12)

The Firecrawl MCP connector in this environment exposes **search and research tools only** —
`firecrawl_search`, `firecrawl_developer_search` and the `firecrawl_research_*` family. There is
**no scrape or crawl tool**. Page reading is done with WebFetch, or with the in-app browser when a
site renders through JavaScript or blocks plain fetchers. Several firm career sites 403 WebFetch
and need the browser: Goldman Sachs and Wall Street Oasis both did.

---

## Parsing rule for all email sources

Extract with an LLM reading the message body, not with regex. LinkedIn and Handshake both
change their digest markup without notice, and a regex parser fails silently — it returns
zero postings, which looks identical to a quiet week. Pull firm, role title, location,
deadline if stated, application link, and enough description to score role tier and
eligibility class.

Three failure modes to guard against explicitly:

- **Digest emails bundle many postings.** One email is not one row; a LinkedIn alert
  routinely carries 10-25 roles.
- **The alert query is the real filter.** The current saved search, *student intern*, will
  never surface a sales and trading early-insight program. Fixing the LinkedIn alerts is
  higher leverage than improving the parser.
- **Alert mail is mostly duplicates.** The same posting recurs across days. Dedupe on the
  `id` column in the tracker, never on subject line.
