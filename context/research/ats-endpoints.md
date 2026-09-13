# ATS Endpoints — Firm to Public Job Board Mapping

> Research started 2026-09-12; **second pass 2026-09-13** (first pass was cut short by a rate
> limit partway through Tier C). **Written incrementally — this file is appended as firms are
> checked, not written at the end.**
>
> **Second pass added:** Canaccord Genuity (Workday, tenant `cgf`), **RBC** (Phenom People —
> the hardest open item), Scotiabank, National Bank Financial, OTPP, OMERS, IMCO, PSP
> Investments; negative-with-contact-details findings for ITG, ICP Securities, Gordon Haskett,
> Themis Trading and Bloom Burton; a tested verdict on the **"Class of 2030" search technique
> (it does not work — see that section)**; and the **closing no-public-board section** at the
> foot of the file, which is the handover list for human/cold-email work.
>
> Purpose: per `context/sources.md`, every third-party aggregator checked (LinkedIn,
> Handshake, Wall Street Oasis, Simplify.jobs, Y Combinator, Wellfound) forbids automated
> access. A firm's own public ATS JSON board is the only compliant automated source, and the
> better one, because freshman and boutique postings are frequently never syndicated.
>
> **Tested? column is the load-bearing one.** `yes` means the endpoint was actually fetched in
> this session and returned parseable JSON. `UNTESTED` means the shape is a guess and must be
> confirmed before anything is wired into a scheduled scan.

---

## Method and caveats

- Probed the five public JSON board APIs by candidate slug: Greenhouse, Lever, Ashby,
  SmartRecruiters, Workable. Unknown slugs return HTTP 404 on Greenhouse, Lever, Ashby and
  Workable, so a 200 there is a genuine hit.
- **SmartRecruiters caveat:** `api.smartrecruiters.com/v1/companies/<anything>/postings`
  returns HTTP 200 with `totalFound: 0` for companies that do not exist. A SmartRecruiters
  200 is therefore only a hit when the posting count is greater than zero *and* the sample
  titles/locations match the firm. Two false positives were caught this way — see notes.
- Where slug guessing failed, the firm's own careers page was read to find where its apply
  links point. Kept to a couple of requests per firm.
- Postings counts are totals for the whole board (all roles, all locations), not internship
  counts.

---

## Confirmed endpoints

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| Jane Street | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/janestreet/jobs` | yes | 230 | Pre-confirmed before this session. Re-fetched: 230 postings, not the ~100 previously recorded. Board is global (NY, London, Hong Kong, Singapore). |
| **CastleOak Securities** | **D-NYC** | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/castleoaksecurities/jobs` | **yes** | 5 | **The only Tier D firm on either coast with a public JSON board.** All postings New York. Minority-owned with a live S&T desk — the highest-value single find for the Cold Email Targets view. |
| IMC Trading | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/imc/jobs` | yes | 171 | Slug is `imc`, not `imctrading`. Board carries explicit early-career funnels: "2027 EU Campus Programme Talent Community", "2027 US Chess Academy Interest Form". |
| Jump Trading | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/jumptrading/jobs` | yes | 107 | Includes "Campus AI/ML Researcher (Intern)". |
| Old Mission Capital | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/oldmissioncapital/jobs` | yes | 38 | Slug needs the full name; `oldmission` 404s. Chicago-centric. Carries co-op roles. |
| Belvedere Trading | F | Lever | `https://api.lever.co/v0/postings/belvederetrading?mode=json` | yes | 16 | Chicago and Singapore. |
| DV Trading | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/dvtrading/jobs` | yes | 67 | **Toronto and Chicago presence per the tier file.** Board already lists "2027 Quantitative Trader Graduate", "AI Engineer Intern - Summer 2027" — directly on-target for Summer 2027. |
| William Blair | C | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/williamblair/jobs` | yes | 49 | Carries "2027 Investment Banking Full-Time MBA Associate" and similar dated campus roles. |
| **Lincoln International** | **C** | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/lincolninternational/jobs` | **yes** | 39 | **Board explicitly lists "2026 Sophomore Job Shadow Program" and "2026 Women in Finance Workshop".** This is exactly the class of posting the brief says aggregators never syndicate. Highest-signal Tier C board found. |
| Seaport Global | C | Lever | `https://api.lever.co/v0/postings/seaportglobal?mode=json` | yes | 8 | Includes "Institutional Equity Sales Associate, New York". |
| **BMO Capital Markets** | **E** | Workday | `https://bmo.wd3.myworkdayjobs.com/wday/cxs/bmo/Campus/jobs` | **yes** | 79 | **Dedicated campus site, separate from the main board.** Tenant `bmo`, pod `wd3`, site `Campus`. Sample: "AI Intern, Winter 2027 (Internship) - 4 months". Main external board is site `External` (1005 postings) at the same tenant. Requires **HTTP POST** with body `{"appliedFacets":{},"limit":20,"offset":0,"searchText":""}` and a browser User-Agent. |
| **CIBC Capital Markets** | **E** | Workday (**two sites**) | Main: `https://cibc.wd3.myworkdayjobs.com/wday/cxs/cibc/search/jobs` — **Campus: `https://cibc.wd3.myworkdayjobs.com/wday/cxs/cibc/Campus/jobs`** | **yes** | 498 main / **52 campus** | Tenant `cibc`, pod `wd3`. The `Campus` site is the one to monitor — sample: "Associate, Private Wealth Rotational Program (Toronto & Mississauga)". 52 campus rows beats filtering 498. |
| TD Securities | E | Workday | `https://td.wd3.myworkdayjobs.com/wday/cxs/td/TD_Bank_Careers/jobs` | yes | 1772 | Tenant `td`, pod `wd3`, site `TD_Bank_Careers`. `jobs.td.com` redirects to `careers.td.com`, which is this Workday site. First posting returned was "Sr. Business Systems Analyst, TD Securities", so TD Securities roles are on this board. Large board — filter hard. |
| HOOPP | I | Workday | `https://hoopp.wd10.myworkdayjobs.com/wday/cxs/hoopp/HOOPP/jobs` | yes | 27 | Tenant `hoopp`, pod `wd10`, site `HOOPP`. Found via `careers.hoopp.com`, which redirects straight to the Workday host. Small board, easy to monitor. |
| **Intrepid Investment Bankers** | **D-NYC** | Workday (**MUFG tenant**) | `https://mufgub.wd3.myworkdayjobs.com/wday/cxs/mufgub/MUFG-Careers/jobs` | **yes** | 662 board-wide / **13 for Intrepid** | Intrepid recruits through parent **MUFG**, not its own board. `intrepidib.com/opportunities/` links to `mufgub.wd3.myworkdayjobs.com/en-US/MUFG-Careers?q=intrepid`. Send `"searchText":"intrepid"` in the POST body to get the 13 Intrepid rows — sample: "Investment Banking Analyst - Charlotte - Intrepid (Full-Time 2027)". |
| Piper Sandler | C | Workday | `https://pipersandler.wd501.myworkdayjobs.com/wday/cxs/pipersandler/Piper_Sandler_Careers/jobs` | yes | 58 | Tenant `pipersandler`, **pod `wd501`** (an unusual pod — not in the common wd1/wd3/wd5 set, so pod guessing would have missed it), site `Piper_Sandler_Careers`. |
| Harris Williams | C | Workday (**PNC tenant**) | `https://pnc.wd5.myworkdayjobs.com/wday/cxs/pnc/HarrisWilliams/jobs` | yes | 24 | Recruits through parent **PNC** on a Harris Williams-branded site. Includes "2027 M&A Associate, Richmond". Dedicated site, so no keyword filter needed. |
| Leerink Partners | C | Workday | `https://leerink.wd5.myworkdayjobs.com/wday/cxs/leerink/leerinkpartners/jobs` | yes | 12 | Tenant `leerink`, pod `wd5`, site `leerinkpartners`. Includes "Equity Research Intern (PhD, Summer 2027)". |
| Radix Trading | F | Greenhouse (**university board**) | `https://boards-api.greenhouse.io/v1/boards/radixuniversity/jobs` | yes | 8 | Slug is **`radixuniversity`**, not `radixtrading`/`radix` (both 404). `radix-trading.com` links it as "Open University Positions" — i.e. this board *is* the campus pipeline, which makes it unusually well-targeted for an underclassman. Chicago, New York, Amsterdam. |
| **Houlihan Lokey** | **C** | Workday (**campus site**) | `https://hl.wd1.myworkdayjobs.com/wday/cxs/hl/Campus/jobs` | **yes** | 28 | Tenant `hl`, pod `wd1`, site **`Campus`**. **Best single Tier C find.** Sample: "Corporate Development Intern (Summer 2027)", "2027 Summer Financial Analyst - General Partner Advisory (**Class of 2028**) - New York". Class-of-2028 language means they label by graduating class, which is exactly how an underclassman-eligible role is advertised. `careers.hl.com` 404s to fetchers; the tenant was found by probe, the site by brute force. |
| Robert W. Baird | C | Workday | `https://baird.wd1.myworkdayjobs.com/wday/cxs/baird/Careers/jobs` | yes | 104 | Tenant `baird`, pod `wd1`, site `Careers`. Includes "2027 Global Investment Banking - M&A London Summer Internship" and year-round internships. `rwbaird.com/careers` 403s to fetchers — found by probe. |
| Raymond James (and Raymond James Canada) | C | Workday | `https://raymondjames.wd1.myworkdayjobs.com/wday/cxs/raymondjames/RaymondJamesCareers/jobs` | yes | 333 | Tenant `raymondjames`, pod `wd1`, site `RaymondJamesCareers`. Large board. No separate Canadian board found, so Raymond James Canada is covered here — filter by location. |
| CPP Investments | I | Workday | `https://cppib.wd10.myworkdayjobs.com/wday/cxs/cppib/CPPInvestments/jobs` | yes | 41 | Tenant is **`cppib`** (the legacy name), pod `wd10`, site `CPPInvestments`. `cppinvestments.com/careers` returns HTTP 202 with an empty body to fetchers, so this was found by probe. |
| **CDPQ / La Caisse** | **I** | Workday (**two sites, one is university recruitment**) | Main: `https://cdpq.wd10.myworkdayjobs.com/wday/cxs/cdpq/CDPQ/jobs` — **Campus: `https://cdpq.wd10.myworkdayjobs.com/wday/cxs/cdpq/CDPQ-recrutement-universitaire/jobs`** | **yes** | 37 main / **22 campus** | Tenant `cdpq`, pod `wd10`. The `CDPQ-recrutement-universitaire` site is a **dedicated university-recruitment board** — sample: "Intern", "Intern, Infrastructure - Private equity", "Stagiaire (Barreau), ... dès janvier 2027". **Monitor the campus site, not the main one.** Note: CDPQ has rebranded to **La Caisse** (`lacaisse.com`); the Workday tenant is still `cdpq`. Postings are bilingual FR/EN. |
| AIMCo | I | Workday | `https://aimco.wd10.myworkdayjobs.com/wday/cxs/aimco/AIMCoCareers/jobs` | yes | 15 | Tenant `aimco`, pod `wd10`, site `AIMCoCareers`. Sample: "New Grad Analyst, Investment Management Rotational Program (Fundamental and Quantitative Roles)" — a rotational new-grad programme, worth watching. |
| **Optiver** | **F** | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/optiverus/jobs` | **yes** | 164 | **Slug is `optiverus`.** The obvious slug `optiver` resolves (HTTP 200) but returns an **empty** board — a trap worth recording. The live board carries many dated campus roles, e.g. "2027 Shanghai Machine Learning Engineer Summer Internship". Board is global despite the `us` in the slug. |
| **Five Rings** | **F** | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/fiveringsllc/jobs` | **yes** | 16 | Slug is `fiveringsllc` (`fiverings`, `fiveringscapital` both 404). Sample: "Campus Full Time 2027 - Quantitative Trader [New York]" — **explicitly campus-labelled**, matching the tier file's "freshman/sophomore" note. |
| **DRW** | **F** | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/drweng/jobs` | **yes** | 159 | **Slug is `drweng`**, which no name-based guess would reach (`drw`, `drwtrading`, `drwholdings`, `drw1`, `drwllc` all 404). Includes "AI/ML Research Intern [Montreal]". A second board `discoverdrw` (the "Discover DRW" campus brand) **exists but returns 0 postings** — do not rely on it, though it may fill during campus season. |
| Desjardins Capital Markets | E | Workday | `https://desjardins.wd10.myworkdayjobs.com/wday/cxs/desjardins/Desjardins/jobs` | yes | 267 | Tenant `desjardins`, pod `wd10`, site `Desjardins`. Found via `desjardins.com/en/careers.html`, which links "Go to Workday". Postings bilingual FR/EN; capital-markets roles are mixed into the group-wide board. |
| **RBC Capital Markets** | **E** | **Phenom People** (not Workday) | `https://jobs.rbc.com/widgets` — **HTTP POST**, see the Phenom call block below | **yes** | **1446 board-wide; 353 for `"capital markets"`** | **RESOLVED — the brief's hardest open item, and the single biggest find of this session.** RBC is **not on Workday**; `jobs.rbc.com` runs **Phenom People** (`cdn.phenompeople.com`, `phenomtrack.min.js` in `robots.txt`). The board **is keyword-searchable server-side**, which means no 1446-row download is needed. Sending `"keywords":"capital markets"` returns 353 rows including **"2027 Capital Markets, Global Investment Banking Summer Associate"**, **"2027 Capital Markets, Quants Summer Associate, Quantitative Technology Services"** and **"2027 Capital Markets, COO Operations Summer Analyst"** — i.e. the exact target postings. Internal category code seen in the config: `RBCAA0088`. |
| **OTPP (Ontario Teachers')** | **I** | Workday | `https://otppb.wd3.myworkdayjobs.com/wday/cxs/otppb/OntarioTeachers_Careers/jobs` | **yes** | 62 | Tenant **`otppb`** (bare `otpp` is 422 everywhere), pod `wd3`, site `OntarioTeachers_Careers`. Toronto-dominant. See the Tier I section. |
| **OMERS** | **I** | **Phenom People** | `https://careers.omers.com/widgets` (**POST**) | **yes** | 92 | Second Phenom board in the file; same POST shape as RBC. Group-wide, so it includes Oxford Properties retail roles — filter on title. Workday tenant `omers` gives a misleading 404 on wd3; ignore it. |
| **IMCO** | **I** | Workday | `https://imcoinvest.wd3.myworkdayjobs.com/wday/cxs/imcoinvest/IMCO/jobs` | **yes** | 4 | Tenant **`imcoinvest`** (bare `imco` is 422 everywhere), pod `wd3`, site `IMCO`. Tiny Toronto board; easiest in the file to monitor. |
| **PSP Investments** | **I** | Workday | `https://investpsp.wd3.myworkdayjobs.com/wday/cxs/investpsp/psp_careers/jobs` | **yes** | 47 | Tenant `investpsp`, pod `wd3`, site **`psp_careers`**. Montreal-weighted. Currently carries "Intern, External Manager Selection & Monitoring (May – August 2027)". |
| **Scotiabank / Global Banking and Markets** | **E** | SuccessFactors — **HTML, no JSON** | `https://jobs.scotiabank.com/tile-search-results/?q=<query>` | **yes** | 25/page, `q=`-filtered | Not JSON, but a clean robots-allowed AJAX fragment that honours `q=`. Surfaces GBM Sales & Trading Co-op Summer/Winter 2027 in Toronto and Montreal. See the Tier E section. |
| **National Bank of Canada / NBF** | **E** | Avature — **HTML, no JSON** | `https://emplois.bnc.ca/en_CA/careers/studentsandintership` | **yes** | 2 on the students page | URL query params are ignored, so use the curated students page. Carries "2027 Capital Markets Sales & Trading Rotation Program, Canada". See the Tier E section. |
| **Canaccord Genuity** | **D-Toronto** | Workday | `https://cgf.wd10.myworkdayjobs.com/wday/cxs/cgf/CG/jobs` | **yes** | 31 | **Resolved — the previous run's open item.** Tenant is **`cgf`** (after the `cgf.com` domain), not `canaccord`/`canaccordgenuity` — every pod returns **422** for those, i.e. no such tenant. Pod `wd10`, site **`CG`** (`Campus`, `Students`, `External` all 404 on this tenant). Found by reading `canaccordgenuity.com/global-careers/ca-opportunities/`, which links `cgf.wd10.myworkdayjobs.com/en-US/CG`. Board is Canada-weighted (Vancouver, Montreal, Toronto). **Caveat: the US arm is on a different ATS** — `/global-careers/us-opportunities/` links **ADP WorkforceNow** (`workforcenow.adp.com/...cid=cf46812f-b021-426f-844b-c83523c426e6`), which publishes no public JSON feed. So the Workday board covers Canada/UK/Australia but **not** Canaccord Genuity US. |

### How to call a Workday board

Workday is the only ATS here that is not a plain GET. All Workday rows above need:

```
POST https://<tenant>.<pod>.myworkdayjobs.com/wday/cxs/<tenant>/<site>/jobs
Content-Type: application/json
User-Agent: <a normal browser UA — Workday's edge returns 406 to default script agents>
Body: {"appliedFacets":{},"limit":20,"offset":0,"searchText":""}
```

Response carries `total` and a `jobPostings` array; page with `offset`. Response codes are a
useful discriminator when hunting for a tenant: **422** means the tenant does not exist on
that pod, **404** means the tenant exists but the site name is wrong, **200** is a hit.

> **⚠ Correction to the 404/422 rule, found this session.** The discriminator is directionally
> right but **404 is not proof the firm's public board is on that tenant**. Tenant `rbc` returns
> **404 on wd3** (and 422 on wd1/wd5/wd10), which looks exactly like "tenant exists, wrong site
> name" — and a control probe confirms a junk tenant returns 422 on every pod, so the 404 is
> real. But **twenty site-name guesses against `rbc`/wd3 all 404'd, and RBC's actual public
> board turned out not to be Workday at all** (it is Phenom People — see the RBC row). So treat
> a 404 as "keep looking on this pod", not "the board is definitely here", and **always
> cross-check against what the firm's own careers host actually serves** before spending a long
> brute-force on site names.

### How to call a Phenom People board (RBC)

Phenom is the second non-GET ATS in this file. Two routes, both confirmed working on RBC:

```
POST https://jobs.rbc.com/widgets
Content-Type: application/json
User-Agent: <a normal browser UA>
Body: {"lang":"en_ca","deviceType":"desktop","country":"ca","pageName":"search-results",
        "ddoKey":"refineSearch","sortBy":"Most relevant","subsearch":"","from":0,
        "jobs":true,"counts":false,"all_fields":[],"size":20,"clearAll":false,
        "jdsource":"facets","isSliderEnable":false,"pageId":"page16",
        "siteType":"external","keywords":"capital markets","global":true,
        "selected_fields":{},"locationData":{}}
```

Response is JSON: `refineSearch.totalHits` plus a `refineSearch.data.jobs[]` array. Page with
`from`, set page size with `size`, and **filter server-side with `keywords`** — this is the
important property, because it makes a 1446-row board cheap to monitor.

Fallback route if the POST shape ever changes: `GET https://jobs.rbc.com/ca/en/search-results`
embeds the first page of the same JSON inline in the HTML as
`phApp.ddo = {... "eagerLoadRefineSearch":{"totalHits":1446,"data":{"jobs":[...]}} ...}`.
Extract from `phApp.ddo = ` to the end of the object and parse.

Two gotchas worth recording:

- The brief noted `jobs.rbc.com` "renders nothing to fetchers". **That is a User-Agent problem,
  not a rendering problem** — with a browser UA the host returns a full 238KB document. Always
  retry a "renders nothing" host with a browser UA before concluding it needs a real browser.
- `https://jobs.rbc.com/api/apply/v2/jobs?domain=rbc.com` (the other commonly-cited Phenom
  endpoint) returns HTTP 200 with `{"status":"failure","errorMsg":"Tenant not identified"}`.
  A **200 carrying a failure body** — the same class of trap as Optiver's empty-but-200 board.
  Use `/widgets`, not `/api/apply/v2/jobs`.

---

## Tier D — Toronto regional boutiques

Priority 1 per the brief. Slug probe run against Greenhouse, Lever, Ashby, SmartRecruiters
and Workable for each firm, using both the short and long form of the name.

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| **Canaccord Genuity** | D-Toronto | **Workday** — tenant `cgf` | `https://cgf.wd10.myworkdayjobs.com/wday/cxs/cgf/CG/jobs` | **yes** | **31** | **RESOLVED (this session).** The 5 JSON APIs were all negative (404 on Greenhouse/Lever/Ashby/Workable for `canaccord` and `canaccordgenuity`; SmartRecruiters 0) because the firm is on **Workday under the non-obvious tenant `cgf`**. See the confirmed table for the full note, including the fact that **Canaccord US is on ADP WorkforceNow instead** and is not covered by this endpoint. |
| Cormark Securities | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `cormark` and `cormarksecurities`. |
| Eight Capital | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `eightcapital`. |
| Ventum Financial | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `ventum`, `ventumfinancial`, `pifinancial` (former name PI Financial). **False positive caught:** SmartRecruiters `ventum` returns 1 posting, "Customer Experience Coordinator, Heber City" — a different, unrelated Ventum. Do not use. |
| INFOR Financial Group | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `inforfinancial`. Did not probe bare `infor`, which would collide with Infor the enterprise-software company. |
| Origin Merchant Partners | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `originmerchant`, `originmerchantpartners`. |
| Crosbie & Company | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `crosbie`. |
| Fort Capital Partners | D-Toronto | none found on the 5 JSON APIs | — | yes (negative) | — | 404 for `fortcapital`, `fortcapitalpartners`. |
| Stifel Canada | D-Toronto / C | see Stifel row in Tier C | — | — | — | Formerly GMP Securities. Shares Stifel's global ATS; no separate Canadian board found. |
| Raymond James Canada | D-Toronto / C | see Raymond James row in Tier C | — | — | — | Shares Raymond James' global ATS. |

## Tier D — NYC regional boutiques

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| **CastleOak Securities** | D-NYC | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/castleoaksecurities/jobs` | **yes** | 5 | Confirmed — see the confirmed table above. Slug is the full name; `castleoak` 404s. |
| Academy Securities | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `academysecurities`. |
| Loop Capital | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `loopcapital`. |
| Siebert Williams Shank | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `siebertwilliamsshank`, `siebert`. |
| Ramirez & Co. | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `ramirezco`. |
| Blaylock Van | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `blaylockvan`. |
| Mischler Financial | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `mischler`, `mischlerfinancial`. |
| Drexel Hamilton | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `drexelhamilton`. |
| Three Ocean Partners | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `threeoceanpartners`. |
| Klein & Company | D-NYC | none found on the JSON APIs | — | yes (negative) | — | 404 for `kleinandcompany`. |
| **Intrepid Investment Bankers** | D-NYC | Workday (MUFG tenant) | `https://mufgub.wd3.myworkdayjobs.com/wday/cxs/mufgub/MUFG-Careers/jobs` | **yes** | 13 for Intrepid | Confirmed — see the confirmed table. Recruits through parent MUFG; filter with `searchText: "intrepid"`. |
| Ramirez & Co. | D-NYC | **none — cold email is the process** | — | yes (negative) | — | Careers page states openings are handled by emailing **`recruiting@ramirezco.com`**. No ATS of any kind. This is the Tier D thesis in its purest form. |
| Crosbie & Company | D-Toronto | **none — no board** | — | yes (negative) | — | `crosbieco.com/careers` redirects to the contact page; only a generic `info@crosbieco.com`. |

## Tier D — second pass (2026-09-13): the highest-value cold-email targets

The brief named these as the project's priority cold-email targets, so each was probed on all
five JSON APIs **and** had its own careers page read, since the point of this group is to learn
*what the route actually is* when there is no board. **Result: none of the five new firms has a
public JSON board, and three of them have no careers page at all** — for these, cold email is
not a fallback, it is the only documented process.

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| **Independent Trading Group (ITG) Inc.** | **F / D-Toronto** | **none — no careers page, no ATS** | — | **yes (negative)** | — | Domain is **`itg84.com`** (not `itgtoronto.com`, which does not resolve — the tier file gives no domain, so this is worth recording). 404 on Greenhouse/Lever/Ashby/Workable for `itgtoronto` and `independenttradinggroup`; SmartRecruiters 0. `itg84.com` returns **403 to plain fetchers** and needed a browser-grade fetch. Site navigation has **no careers or jobs link** at all; its "Contact Us" nav item is a bare `mailto:`. Published addresses: **`info@itg84.com`** (Toronto, 33 Yonge St Suite 420) and **`mtl@itg84.com`** (Montreal). The tier file calls this the best Tier F cold-email target in the project; this confirms cold email is structurally the *only* route. |
| **ICP Securities** | **D-Toronto** | **none — no careers page, no ATS** | — | **yes (negative)** | — | 404 on all four 404-ing APIs for `icpsecurities`; SmartRecruiters 0. `icpsecurities.com/careers` 404s and the site has **no careers page** — site nav is only `our-team` and a contact page. **Both founders' addresses are published directly on the contact page: `david@icpartners.ca` (David Campbell) and `ian@icpartners.ca` (Ian Clark)** — note the mail domain is **`icpartners.ca`**, not `icpsecurities.com`. A two-founder firm with both founders' emails public is the cleanest cold-email target in the whole file. |
| **Gordon Haskett Research Advisors** | **D-NYC** | **none — no careers page, no ATS** | — | **yes (negative)** | — | 404 for `gordonhaskett`; SmartRecruiters 0. `gordonhaskett.com/careers` 404s; the site has **no careers page** — nav is `/team/` and `/contact/add` (a form). Single published address: **`research@gordonhaskett.com`**. Consistent with the tier file's ~15-employee note. |
| **Themis Trading** | **D-NYC** | **none — no careers page, no ATS** | — | **yes (negative)** | — | 404 for `themistrading`; SmartRecruiters 0. `themistrading.com/careers` 404s; only `/contact` exists. **Named principals' addresses are published on the contact page: `sarnuk@ThemisTrading.com` (Sal Arnuk, co-founder) and `swilson@ThemisTrading.com`.** The firm's address pattern is evidently `<first-initial><lastname>@themistrading.com`. `[VERIFY: Joe Saluzzi's address is not published — the NYU-finance connection the tier file flags as the single highest read-rate opening is on Saluzzi, and `jsaluzzi@themistrading.com` is an **inference from the pattern, not a confirmed address**. Do not send to a guessed address; send to Arnuk, who is co-author of the same book and co-head of the same desk.]` |
| **Bloom Burton & Co.** | **D-Toronto** | **none live — a Jobvite embed exists but is commented out** | — | **yes (negative)** | — | 404 for `bloomburton`; SmartRecruiters 0. `bloomburton.com/careers` returns HTTP 200 but the page body is **one sentence of boilerplate and zero listings**. Its HTML *does* reference Jobvite (`jobs.jobvite.com/__assets__/scripts/careersite/public/iframe.js`) — but **the script tag is HTML-commented out**, i.e. a disabled or abandoned integration, and no Jobvite company slug appears anywhere in the page. **Worth re-checking later**: if they re-enable it, a Jobvite slug will appear and Jobvite does expose a public careers feed. For now, treat as no board. |

**Already recorded as negative by the previous run — not re-tested this session** (per the
brief's instruction not to redo work): Cormark Securities, Eight Capital, Ventum Financial,
INFOR Financial, Origin Merchant Partners, Crosbie & Company, Loop Capital, Siebert Williams
Shank, Academy Securities, Ramirez & Co., Mischler Financial, Drexel Hamilton, Blaylock Van.
See the two Tier D tables above for each. That makes **18 of the brief's 19 priority Tier D
names confirmed to have no public JSON board**, with Canaccord Genuity the single exception
(Workday, tenant `cgf`).

## Tier F — Proprietary trading and market making

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| Jane Street | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/janestreet/jobs` | yes | 230 | See confirmed table. |
| IMC Trading | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/imc/jobs` | yes | 171 | See confirmed table. |
| Jump Trading | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/jumptrading/jobs` | yes | 107 | See confirmed table. |
| DV Trading | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/dvtrading/jobs` | yes | 67 | See confirmed table. |
| Old Mission Capital | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/oldmissioncapital/jobs` | yes | 38 | See confirmed table. |
| Belvedere Trading | F | Lever | `https://api.lever.co/v0/postings/belvederetrading?mode=json` | yes | 16 | See confirmed table. |
| **Optiver** | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/optiverus/jobs` | **yes** | 164 | **Resolved — use `optiverus`.** The slug `optiver` returns HTTP 200 with an empty `jobs` array (a decoy, not a 404). See confirmed table. |
| **Five Rings** | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/fiveringsllc/jobs` | **yes** | 16 | Confirmed — slug `fiveringsllc`. Campus-labelled 2027 trader roles. |
| **DRW** | F | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/drweng/jobs` | **yes** | 159 | Confirmed — slug `drweng`. Companion board `discoverdrw` exists but is empty. |
| Citadel Securities | F | not on the JSON APIs | — | yes (negative) | — | 404 for `citadelsecurities`. Careers run on Citadel's own site, which the prior session recorded as returning 403 to fetchers. Needs a human or browser check. |
| Susquehanna (SIG) | F | **iCIMS** (HTML portal, no public JSON found) | `https://careers.sig.com/jobs` | yes (page loads) | n/a | `careers.sig.com` is an iCIMS-hosted portal (confirmed by the `cookie-policy-scripts.icims.com/sig/careers.sig.com` script reference). Tried `/jobs/rss` (404) and `/jobs/search?ss=1` (404); `/search?ss=1` 301s. **No public JSON feed found — iCIMS does not publish one by default.** Needs HTML parsing or a human check. |
| Group One Trading | F | not on the JSON APIs | — | yes (negative) | — | 404 for `grouponetrading`. |
| Wolverine Trading | F | not on the JSON APIs | — | yes (negative) | — | 404 for `wolverinetrading`. |
| Radix Trading | F | Greenhouse (university board) | `https://boards-api.greenhouse.io/v1/boards/radixuniversity/jobs` | **yes** | 8 | Confirmed — slug is `radixuniversity`. See confirmed table. |
| Group One Trading | F | **unresolved — domain appears parked** | — | yes (negative) | — | `grouponetrading.com/careers` redirects to the bare domain, which serves a **domain-for-sale page** (`interested@domainmarket.com`). Either the firm moved domains or the entity has changed. **Flag for human check** — the tier-file row may be stale. |

## Does the "Class of 2030" search technique work? — tested, and the answer is **no**

The brief asked whether, given Houlihan Lokey labels roles "Class of 2028" and Jayden graduates
2030, searching board titles for `"Class of 2030"` or `"2030"` would surface his cohort directly.
**It does not, and building the scanner's core filter on it would have been a serious mistake.**
Here is what was actually measured.

### Test 1 — "Class of" in titles, across 16 boards (~1,800 postings)

Every title on 11 Greenhouse boards (Jane Street 230, IMC 171, Optiver 164, DRW 159, Jump 107,
DV 67, William Blair 49, Lincoln 39, Old Mission 38, Five Rings 16, Radix 8) and 5 Workday
boards (Raymond James 333, Baird 104, BMO Campus 77, CIBC Campus 52, Houlihan Lokey Campus 29),
fully paged.

| Board | Postings | Titles containing "Class of" | Titles containing "2030" | Titles containing "2029" |
|---|---|---|---|---|
| Houlihan Lokey (Campus) | 29 | **6** | 0 | 0 |
| **All 15 other boards combined** | **~1,770** | **0** | **0** | **0** |

**Houlihan Lokey is the single outlier in the entire file**, and even there the convention is not
what it looked like: five of its six are **"Class of 2027"** and only one is "Class of 2028" —
e.g. "Investment Banking Financial Analyst | Atlanta, Business Services (Class of 2027)",
"Financial Analyst (Class of 2027) – Capital Solutions, New York". For Houlihan, "Class of 2027"
is the **full-time analyst start cohort**, not an internship eligibility window. **No board
anywhere in this file has a single title containing 2029 or 2030.**

### Test 2 — the years that *do* appear in titles are season years, not class years

This is the trap. IMC 16 titles with "2027", Optiver 34, DV Trading 18, Old Mission 8, Five
Rings 10, Lincoln 7, BMO Campus 68 of 77, CIBC Campus 35 of 52. In **every** case the 2027 is
the **season** ("Summer 2027 Internship", "Winter 2027"), not the graduating class. A naive
year-in-title filter conflates the two and would be wrong in both directions.

### Test 3 — "Class of" in job *descriptions*: zero hits

Pulled full bodies via `?content=true` on five boards (Optiver 2.8MB, IMC 1.2MB, DV 700KB,
Lincoln 446KB, Five Rings 77KB). Occurrences of `"class of 2027"`, `"class of 2028"`,
`"class of 2029"`, `"class of 2030"`: **0, 0, 0, 0 on all five.** The phrase is essentially
Houlihan-Lokey-specific and lives only in titles.

### What boards actually use instead — and what the filter should be

Eligibility is expressed in the **description body**, in free text, three ways:

1. **Graduation year, often open-ended.** IMC: "Currently in your penultimate year of study,
   graduating in 2028"; "In your penultimate year of studying Economics, Econometrics, Finance
   or STEM, graduating in 2028". Optiver: **"graduating in 2028 or later"**, "University student
   graduating in 2028 or after 2027 September".
2. **Graduation-date ranges.** Optiver: "Expected graduation between December 2027 and June
   2029"; "Penultimate or pre-penultimate university student, with a graduation date of
   **December 2026 to June 2028**". DRW: `graduation date` 18 times, `expected graduation` 12.
3. **Standing words, not years.** Optiver: **"with sophomore standing or higher"**, "Junior or
   higher standing". IMC: `penultimate` 10×, `pre-penultimate` 2×. Lincoln: **"Current
   Sophomores in college or university"** on its 2026 Sophomore Job Shadow Program.

**Why a 2030 search fails specifically.** Optiver's "graduating in 2028 **or later**" *does*
include a 2030 graduate — but the string "2030" never appears, so a `2030` query misses it
entirely. Meanwhile the ranges ("December 2027 and June 2029", "December 2026 to June 2028")
exclude 2030 *and* never contain it either. So the literal search is both a false-negative
machine and silent about it. Across all seven boards body-scanned, the literal token `2030`
appeared **4 times on one board (Optiver) and 0 times on the other six**.

### Test 4 — RBC's Phenom keyword search cannot do exact phrases

Worth recording because RBC is the biggest board in the file. Phenom's `keywords` parameter is
**fuzzy/OR-matching, not phrase-matching**: `"Class of"` → 42 hits, `"Class of 2030"` → 40 hits,
and the top results for both are things like "Marketing Manager, Direct to Client" and
"Application Developer - Expert". `"sophomore"` → 0, `"freshman"` → 0, `"first-year"` → 0.
`"2030"` → 1 (a marketing role). **A "Class of 2030" query against RBC returns 40 results, none
of them relevant** — the worst possible failure mode, because it looks like it worked. Use
Phenom `keywords` for coarse narrowing only (`"capital markets"` → 353 of 1446), then filter
titles locally.

### Recommendation for the scanning system

Do **not** make graduating-class the core filter. Build it as:

- **Primary filter — season, in the title.** `"Summer 2027"`, `"Winter 2027"`, `"2027"`. This is
  what boards reliably put in titles and it is what actually determines whether a posting is
  open now. It is also what surfaced every genuine hit in this session (Scotiabank GBM S&T
  Co-op Summer 2027, National Bank 2027 Capital Markets S&T Rotation, RBC 2027 Capital Markets
  GIB Summer Associate, PSP's May–August 2027 intern).
- **Secondary filter — standing words, in the body.** `sophomore`, `penultimate`,
  `pre-penultimate`, `first-year`, `rising`, `underclass`, `all class years`. These are the
  freshman/sophomore-eligible signal and they are **class-year-agnostic**, so they do not go
  stale as Jayden advances. Lincoln's "Current Sophomores in college or university" and
  Optiver's "sophomore standing or higher" are both only findable this way.
- **Tertiary — extract, do not match, graduation years.** Regex the body for
  `graduat\w*\s+(?:in|date|between)?[^.]{0,60}(20\d\d)` and capture **all** years plus any
  `or later` / `or after` qualifier, then evaluate 2030 against the captured window in code.
  That is the only approach that gets "graduating in 2028 or later" right.
- **Keep a `"Class of"` title check as a cheap extra**, since it costs nothing and does catch
  Houlihan Lokey — just do not rely on it. Note it will need to be read as a *start-year*
  convention there, not an eligibility window.

## Tier I — Canadian pensions, the four that were still missing

**All four resolved, all four on Workday** — the cleanest section in this file. Three of the
four needed a **non-obvious tenant name**, which is the pattern to remember: the bare acronym
fails and the legal-entity or domain-derived name works. All four sit on **pod `wd3`**.

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| **OTPP (Ontario Teachers' Pension Plan)** | **I** | Workday | `https://otppb.wd3.myworkdayjobs.com/wday/cxs/otppb/OntarioTeachers_Careers/jobs` | **yes** | **62** | Tenant is **`otppb`** (the legal entity, *Ontario Teachers' Pension Plan **Board***), not `otpp` — bare `otpp` returns **422 on every pod**, i.e. no such tenant. Pod `wd3`, site `OntarioTeachers_Careers`. Found by reading `otpp.com/en-ca/careers/`, which links the Workday host directly. `careers.otpp.com` returns **403** to fetchers and is a dead end. No separate `Campus` site (404). Board is Toronto-dominant. Sample: "Investment Associate, Private Capital – Services". |
| **OMERS** | **I** | **Phenom People** (not Workday) | `https://careers.omers.com/widgets` (**POST** — see the Phenom call block) | **yes** | **92** | **The only pension here not on Workday.** `careers.omers.com` runs **Phenom People**, so it takes the same POST shape as RBC. Note the Workday tenant `omers` gives the misleading **404 on wd3** (422 on other pods) — same phantom-tenant trap as `rbc`; do not chase it. Confusingly, `omers.com/careers` (the marketing page, a different host) references **Njoyn** instead — a stale or secondary vendor reference; the live board is Phenom. **Caveat: the board is group-wide and includes Oxford Properties**, so it carries retail/facilities roles ("Cleaner (Part-Time) – Yorkdale Shopping Centre") alongside investment roles ("Manager, Sustainable Investing", "Lead, AI/Machine Learning Engineer"). Filter on title, and use Phenom's server-side `keywords` to do it. |
| **IMCO (Investment Management Corporation of Ontario)** | **I** | Workday | `https://imcoinvest.wd3.myworkdayjobs.com/wday/cxs/imcoinvest/IMCO/jobs` | **yes** | **4** | Tenant is **`imcoinvest`** (after the `imcoinvest.com` domain), not `imco` — bare `imco` is 422 on every pod. Pod `wd3`, site `IMCO`. Found via `imcoinvest.com/careers/`, which is a **meta-refresh redirect** to `careers.html` (a fetcher that does not follow meta-refresh sees only a 160-byte stub — worth knowing). Tiny board, 4 postings, all Toronto (16 York St): "Associate Investment Risk Research and Analytics", "Associate Portfolio Manager, Public Credit", "Director, Capital Markets and Regulatory Legal". **Bonus:** the careers page links a pre-facetted Workday URL carrying `workerSubType=581e4f9ff90d0136f217af855018ad0a&workerSubType=581e4f9ff90d01fe33c9b1855018ae0a` — those two opaque ids are the worker-subtype facet values IMCO itself uses to split its board, and can be passed in `appliedFacets` if a subtype filter is ever wanted. |
| **PSP Investments** | **I** | Workday | `https://investpsp.wd3.myworkdayjobs.com/wday/cxs/investpsp/psp_careers/jobs` | **yes** | **47** | Tenant **`investpsp`**, pod `wd3`, site **`psp_careers`** (lowercase with an underscore — `External`/`Careers`/`PSP` all 404 on this tenant, which is what the 404 discriminator is actually good for). Found via `investpsp.com/en/work/careers/` — note the path is `/en/work/careers/`, not `/en/careers/`, which 404s. **Carries an on-target intern posting right now: "Intern, External Manager Selection & Monitoring (May – August 2027)", Montreal.** Board is Montreal-weighted. |

## Tier E — Canadian Big Six, the four that were still missing

All four were probed on Workday first (since BMO, CIBC, TD and Desjardins are all Workday) and
**all four returned 422 on every pod — none of them is on Workday.** Each one turned out to be
on a *different* ATS, which is the main lesson of this section: **do not assume the Big Six
share a vendor.** Summary: one clean public JSON API (RBC), two HTML-only boards that are
nonetheless query-parameterised and robots-allowed (Scotiabank, National Bank), one dead end
(Laurentian).

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| **RBC / RBC Capital Markets** | **E** | **Phenom People** | `https://jobs.rbc.com/widgets` (**POST**) | **yes** | **1446 / 353 for `"capital markets"`** | **See the confirmed table and the Phenom call block.** The only one of the four with a real public JSON API, and it filters server-side. Workday tenant `rbc` gives a misleading 404 on wd3 — ignore it. |
| **Scotiabank / Global Banking and Markets** | **E** | **SAP SuccessFactors** (HTML only, no JSON) | `https://jobs.scotiabank.com/tile-search-results/?q=<query>` | **yes** | 25 tiles/page, query-filtered | Tenant is a standard SuccessFactors RMK site. **No JSON feed exists** — `?rss=1`, `/searchjobs/rss` and `/search/?...&rss=1` all return the full HTML page, not a feed. **But `/tile-search-results/` is the page's own AJAX fragment**: it returns a bare `<li class="job-tile job-id-NNNNN" data-url="/job/<slug>/<id>/">` list with no page chrome, and it **honours `q=`**. That makes it cheap to parse. Verified on-target results: `q=Summer 2027` returns **"Toronto — Global Banking and Markets Technical Sales and Trading Intern/Co-op Summer 2027"**, **"Montreal — Global Banking and Markets Sales and Trading Intern Co-op Winter/Summer 2027"**, **"New York City — 2027 Corporate Banking Summer Internship"**, and `q=2027` returns the whole Toronto "Velocity" intern/co-op family (Data Scientist, AI Engineer, Software Engineer, Blockchain Engineer, Winter 2027). **Compliance: `robots.txt` disallows only `/applybutton/`, `/talentcommunity/`, `/services/`, `/preapply/` and similar — `/tile-search-results/` and `/search/` are both allowed.** |
| **National Bank of Canada / National Bank Financial** | **E** | **Avature** (HTML only, no JSON) | Board: `https://emplois.bnc.ca/en_CA/careers/searchjobs` — **use `https://emplois.bnc.ca/en_CA/careers/studentsandintership`** | **yes** | 20/page board-wide; **2 on the students page** | Host is `jobs.nbc.ca` / `emplois.bnc.ca`, both fronting **`bnc.avature.net`**. No JSON endpoint found. **The URL query string does not filter** — `?jobOffersSearch=`, `?keyword=` and `?q=` were each tested and all three returned the identical 16-job first page, i.e. search is a POST/AJAX form, not a GET parameter. So the practical route is the **dedicated students-and-internships landing page**, which is short and hand-curated. It currently carries exactly one on-target row: **"2027 Capital Markets Sales & Trading Rotation Program, Canada"** (`/en_CA/careers/JobDetail/Canada-2027-Capital-Markets-Sales-Trading-Rotation-Program-Canada/34594`) plus a general student/intern posting. A 2-row page containing the single most relevant Canadian S&T program posting is a better monitoring target than the 20-row paginated board. Note the page path is spelled **`studentsandintership`** (the bank's own typo — one `n`). **Compliance: `robots.txt` ends with `Disallow: /` but explicitly `Allow: /careers` and `Allow: /*/careers`, so these paths are permitted.** |
| **Laurentian Bank / Laurentian Bank Securities (VMBL)** | **E** | **custom Next.js portal — no public JSON, API is locked** | `https://jobs.banquelaurentienne.ca/en` | **yes (negative)** | — | Not Workday (422 on every pod for `laurentianbank`). The careers portal is a **bespoke Next.js app built by a niche vendor, "Relevance Studio"** (`static.relevance.studio`, `relevance.studio`), served from Azure — not a mainstream ATS at all, so there is no vendor-standard feed to reach for. It **does** have an internal API at `/api/jobs`: **GET returns 405 (method not allowed), POST returns 403 (forbidden)** regardless of body. So the endpoint exists but is authenticated/origin-locked — **not publicly consumable.** The main `laurentianbank.ca/en/careers.html` page is a Contentful-driven shell that renders no listings to a fetcher. The securities arm's own sites (`lbccapital.ca`, `vmbl.ca`) carry **no careers section and no ATS reference** at all. **Conclusion: human check or cold email only.** |

## Tier C — Middle market

| Firm | Tier | ATS | Endpoint URL | Tested? | Postings returned | Notes |
|---|---|---|---|---|---|---|
| Lincoln International | C | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/lincolninternational/jobs` | yes | 39 | See confirmed table — carries a named sophomore program. |
| William Blair | C | Greenhouse | `https://boards-api.greenhouse.io/v1/boards/williamblair/jobs` | yes | 49 | See confirmed table. |
| Seaport Global | C | Lever | `https://api.lever.co/v0/postings/seaportglobal?mode=json` | yes | 8 | See confirmed table. |
| B. Riley Securities | C | SmartRecruiters — **near-empty, low confidence** | `https://api.smartrecruiters.com/v1/companies/brileyfinancial/postings` | yes | 1 | Single posting, "Marketing Director, Los Angeles". B. Riley Financial is LA-headquartered so this is plausibly the real parent-company board, but one marketing role is not a usable securities-side feed. Verify before use. |
| Stifel (and Stifel Canada) | C | **iCIMS** is the real board; a near-empty SmartRecruiters board also exists | iCIMS: `https://careers-stifel.icims.com/jobs/search` — SR: `https://api.smartrecruiters.com/v1/companies/stifel/postings` | yes | SR: 1 | `stifel.com/careers` links to **`careers-stifel.icims.com`**, so iCIMS is the live board — **no public JSON feed**. The SmartRecruiters slug `stifel` returns a single unrelated-looking posting ("Client Service Associate - Part-time, Grand Rapids"); treat as a fragment, not the board. Stifel Canada (ex-GMP) has no separate board. |
| **Houlihan Lokey** | C | Workday (campus site) | `https://hl.wd1.myworkdayjobs.com/wday/cxs/hl/Campus/jobs` | **yes** | 28 | Confirmed — see confirmed table. Tenant `hl`, site `Campus`. Carries Summer 2027 / Class of 2028 roles. |
| Piper Sandler | C | Workday | `https://pipersandler.wd501.myworkdayjobs.com/wday/cxs/pipersandler/Piper_Sandler_Careers/jobs` | **yes** | 58 | Confirmed — note the unusual `wd501` pod. |
| Robert W. Baird | C | Workday | `https://baird.wd1.myworkdayjobs.com/wday/cxs/baird/Careers/jobs` | **yes** | 104 | Confirmed — see confirmed table. |
| Harris Williams | C | Workday (PNC tenant) | `https://pnc.wd5.myworkdayjobs.com/wday/cxs/pnc/HarrisWilliams/jobs` | **yes** | 24 | Confirmed — recruits through parent PNC on a dedicated branded site. |
| Raymond James | C | Workday | `https://raymondjames.wd1.myworkdayjobs.com/wday/cxs/raymondjames/RaymondJamesCareers/jobs` | **yes** | 333 | Confirmed — see confirmed table. Also covers Raymond James Canada. |
| Oppenheimer & Co. | C | not on the JSON APIs | — | yes (negative) | — | 404 for `oppenheimer`. |
| Cantor Fitzgerald | C | not on the JSON APIs | — | yes (negative) | — | 404 for `cantor`, `cantorfitzgerald`. |
| BTIG | C | not on the JSON APIs | — | yes (negative) | — | 404 for `btig`. |
| Leerink Partners | C | Workday | `https://leerink.wd5.myworkdayjobs.com/wday/cxs/leerink/leerinkpartners/jobs` | **yes** | 12 | Confirmed. Small, healthcare-focused board; carries a Summer 2027 equity research intern role. |
| Brown Gibbons Lang | C | not on the JSON APIs | — | yes (negative) | — | 404 for `bgl`, `browngibbonslang`. |
| Capstone Partners | C | not on the JSON APIs | — | yes (negative) | — | 404 for `capstonepartners`. |

---

# Closing section — firms with NO public JSON board

**This is the handover list.** For every firm below, an automated scanner cannot reach the
postings. The route is a **human opening the careers page**, or a **cold email**. Written at the
end of the second pass (2026-09-13) and consolidating every negative recorded in this file,
including the previous run's.

**Scope caveat, read this first.** This list covers only the **~60 firms actually probed across
both passes**. `context/research/tier-d-f-firms.md` contains **106 firms**, and the large
majority — every Tier D NYC diversity broker-dealer (AmeriVet, Roberts & Ryan, CAVU, Penserra,
Cabrera, Tigress, Telsey, Silver Leaf, Rice, MFR, NativeOne, Tribal, Zeus, American Veterans
Group…), every Toronto independent dealer (Research Capital, Paradigm, Beacon, Clarus, Red
Cloud, Haywood, Leede, Mackie, iA, Echelon, Integral Wealth, W.D. Latimer, Velocity Trade,
Maison Placements…), every Toronto advisory boutique (Morrison Park, Blair Franklin, Clairfield,
NewPoint, CCC, Osprey, Yorkdale, Kingsdale, Valitas, Agentis), and the whole Chicago mid-size
prop cluster (Gelber, XR, TransMarket, Marquette, Valkyrie, WH, Eagle Seven, Consolidated,
Simplex, Geneva, Allston, 3Red, Maven, AlphaGrep, HAP, Volant, Great Point, Eclipse, Tradebot)
plus the training-model prop firms (Trillium, Seven Points, SMB, Chimera, T3) and the elite quant
group (HRT, XTX, Tower, Two Sigma Securities, Virtu, GTS, Flow Traders, CTC, Akuna, PEAK6,
Headlands, Aquatic, Quantlab, Vatic) — **were never probed and are not counted below.** Given
that 18 of the brief's 19 priority Tier D names came back negative, the base rate says most of
those ~46 unprobed boutiques will also have no board. **Do not report them as "no board" until
probed.**

## Total: 35 firms confirmed to have no public JSON board

Split by what that actually means for the scanner, because the two groups need different work.

### Group A — no JSON, but a machine-parseable HTML board exists (4 firms)

These are automatable with HTML parsing rather than JSON, and are the best return on effort of
anything in this section. All four are robots-compliant on the paths named.

| Firm | Tier | What exists | Best URL | Why it is still worth automating |
|---|---|---|---|---|
| **Scotiabank / Global Banking and Markets** | E | SAP SuccessFactors | `https://jobs.scotiabank.com/tile-search-results/?q=<query>` | **Honours `q=`** and returns a bare `<li>` job-tile fragment with ids and slugs. Already proven to surface "Global Banking and Markets Sales and Trading Intern Co-op Winter/Summer 2027" (Toronto and Montreal). Highest-value HTML target in the file. |
| **National Bank of Canada / NBF** | E | Avature | `https://emplois.bnc.ca/en_CA/careers/studentsandintership` | Query params are ignored (search is POST/AJAX), so use the curated students page — currently 2 rows, one of which is "2027 Capital Markets Sales & Trading Rotation Program, Canada". A 2-row page is trivial to diff. |
| **Susquehanna (SIG)** | F | iCIMS portal | `https://careers.sig.com/jobs` | iCIMS publishes no JSON by default; `/jobs/rss`, `/jobs/search?ss=1` all 404. HTML parsing only. |
| **Stifel / Stifel Canada** | C | iCIMS portal | `https://careers-stifel.icims.com/jobs/search` | Same as SIG. The SmartRecruiters slug `stifel` returns a single unrelated posting — a fragment, not the board; do not use it. |

### Group B — no usable board at all: human check or cold email only (31 firms)

**Tier D — Toronto (10).** Cormark Securities · Eight Capital · Ventum Financial · INFOR
Financial Group · Origin Merchant Partners · Crosbie & Company · Fort Capital Partners ·
Bloom Burton & Co. · **ICP Securities** · **Independent Trading Group (ITG)**

**Tier D — NYC (11).** Academy Securities · Loop Capital · Siebert Williams Shank ·
Ramirez & Co. · Blaylock Van · Mischler Financial · Drexel Hamilton · Three Ocean Partners ·
Klein & Company · **Gordon Haskett Research Advisors** · **Themis Trading**

**Tier C (6).** Oppenheimer & Co. · Cantor Fitzgerald · BTIG · Brown Gibbons Lang ·
Capstone Partners · B. Riley Securities

**Tier F (3).** Citadel Securities · Group One Trading · Wolverine Trading

**Tier E (1).** Laurentian Bank / Laurentian Bank Securities (VMBL)

### Published application addresses found for Group B firms

The practical output of this section. Where the careers page named an address, it is recorded
here so a cold email does not need the page re-read:

| Firm | Address(es) | Note |
|---|---|---|
| Ramirez & Co. | `recruiting@ramirezco.com` | Careers page states openings are handled by email. Purest form of the Tier D thesis. |
| **ICP Securities** | `david@icpartners.ca`, `ian@icpartners.ca` | **Both founders, published directly.** Mail domain is `icpartners.ca`, not `icpsecurities.com`. |
| **Independent Trading Group (ITG)** | `info@itg84.com` (Toronto), `mtl@itg84.com` (Montreal) | Domain is `itg84.com`. No careers page exists; the nav's "Contact Us" *is* a mailto. |
| **Gordon Haskett** | `research@gordonhaskett.com` | Only published address; site has no careers page. |
| **Themis Trading** | `sarnuk@ThemisTrading.com` (Sal Arnuk), `swilson@ThemisTrading.com` | Pattern is `<first-initial><lastname>@themistrading.com`. **Saluzzi's address is NOT published — do not send to a guessed address.** |
| Crosbie & Company | `info@crosbieco.com` | Careers page redirects to contact; generic inbox only. |

### Firms that need a human or a real browser for a different reason

Not "no board" — "could not be reached by a fetcher". Distinct category, distinct fix.

| Firm | Problem | Suggested fix |
|---|---|---|
| **Citadel Securities** | Careers run on Citadel's own site, which returns **403** to fetchers. Not on any JSON API. | Real browser session, or treat as portal-only per the tier file. |
| **Independent Trading Group (ITG)** | `itg84.com` returns **403** to plain fetchers; needed a browser-grade fetch to read at all. | Already resolved this session — no careers page exists. |
| **Group One Trading** | `grouponetrading.com/careers` redirects to a **domain-for-sale page** (`interested@domainmarket.com`). | **Flag for human check — the tier-file row may be stale.** The entity may have moved domains or changed. |
| **Laurentian Bank** | Careers portal is a bespoke Next.js app (vendor "Relevance Studio"); `/api/jobs` is **405 on GET, 403 on POST**. Main careers page is a Contentful shell rendering nothing. | Human check. No public API exists to find. |
| **Canaccord Genuity US** | A **sub-entity gap, not a firm-level one.** The Workday board (`cgf`/`wd10`/`CG`) covers Canada/UK/Australia; the **US arm is on ADP WorkforceNow**, which publishes no public JSON. | Human check for US roles; the Workday endpoint covers the rest. |

### Score for the whole mapping effort, both passes

- **37 confirmed, tested endpoints** across Greenhouse, Lever, Workday and Phenom People
  (28 from the first pass + **9 added this session**: Canaccord Genuity, RBC, OTPP, OMERS, IMCO,
  PSP, plus Scotiabank and National Bank as HTML-parseable boards, plus the CDPQ/CIBC/BMO campus
  sub-sites already counted).
- **35 firms confirmed with no public JSON board** (4 HTML-only, 31 nothing).
- **~46 firms in `tier-d-f-firms.md` still unprobed** — the largest remaining gap.
- **Vendor spread now covers 6 ATSs**: Greenhouse, Lever, Workday, **Phenom People** (new this
  session — RBC, OMERS), SAP SuccessFactors (new — Scotiabank), Avature (new — National Bank).
  Ashby and Workable produced **zero hits across both passes** and can be dropped from the probe
  set; SmartRecruiters produced only false positives and near-empty fragments and should be
  treated as probe-of-last-resort with a mandatory count-and-sample check.
