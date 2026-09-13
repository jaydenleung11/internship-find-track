# Tracker Schema — Proposal for Sign-Off

> **Status: APPROVED by Jayden 2026-09-12.** The 25 columns below are settled and the dashboard
> can be built against them. Drafted 2026-09-11.
>
> **One amendment made after approval, during deadline verification.** The `stage` enum gained two
> values, because verification produced rows that the five pipeline values could not express:
>
> - `Watching` — he is the right cohort but the cycle has not opened yet. Distinct from
>   `Not Started`, which wrongly implies he could act today.
> - `Not Eligible` — a confirmed hard exclusion (wrong class year, or work authorization).
>   Kept in the tracker rather than deleted, so the reasoning stays checkable and the row can be
>   retargeted to the cycle when he does qualify.
>
> Full `stage` enum: `Not Started` · `Watching` · `Applied` · `Interview` · `Offer` ·
> `Rejected` · `Not Eligible`.
>
> **Second amendment, 2026-09-12.** Three `source` values added for Phase 2, and the `verify` column
> now also carries the `needs-manual-linkedin-lookup` workflow flag. Both are additive; no existing
> column changed shape.
>
> **Third amendment, 2026-09-13 (brief v4 + your class-year ruling).** `work_basis` added as a 26th column. `work_auth_flag` loses `cpt_required` and gains `opt_verify`. `Searchfunder` added to `source`, with a `search-fund-eta` tag that keeps it out of role-tier scoring. And **a class-year mismatch is no longer staged `Not Eligible`** — only a hard legal or policy bar is. See the ruling in `CLAUDE.md`.
>
> **A note the dashboard must respect:** some rows are sign-ups, not applications. Jane Street's FTTP
> and Bridge publish no deadline at all — the action is to register for notifications. A row with
> `stage=Watching` and `deadline=Unknown` is not an overdue application and must never render as one.
>
> `tracker/internships.csv` already exists using this schema, carrying the six urgent
> freshman programs found during kickoff research, so no deadline is lost while this is under
> review. If you change a column, those rows remap in minutes.

---

## The columns

Every field from your brief is here. Six are additions, each marked **[NEW]** with the
reason. Strike any you do not want.

| # | Column | Values | Why |
|---|---|---|---|
| 1 | `id` | slug: `firm-role-term`, e.g. `morgan-stanley-early-insights-su2027` | **[NEW]** Dedupe key. A daily Gmail scan re-reads the same posting for weeks; without a stable id the tracker fills with duplicates. Subject lines and titles both drift, so neither works as a key. |
| 2 | `firm` | free text | your list |
| 3 | `role` | free text, the posting's own title | your list |
| 4 | `program` | free text or blank | **[NEW]** Early-insight programs have names that are not job titles ("Early Insights Program", "Discovery Day"). Keeping it separate from `role` means you can see at a glance which rows are programs rather than jobs. |
| 5 | `role_tier` | `s_and_t` · `tier2` · `adjacent` · `other` | your list. `tier2` = HF, PE, ECM, DCM, equity research, debt analyst, IB. |
| 6 | `firm_tier` | `bulge_bracket` · `elite_boutique` · `middle_market` · `regional_boutique` · `canadian_big6` · `prop_trading` · `hedge_fund` · `private_equity` · `canadian_pension` · `unknown` | your list, plus the four tiers added in `context/firm-tiers.md`. `unknown` is deliberate — an unclassified firm surfaces as a `[VERIFY]`, never silently drops. |
| 7 | `eligibility_class` | `freshman_eligible` · `sophomore_target` · `junior_target` · `unclear` | your list |
| 8 | `target_term` | `Summer 2027`, `Winter 2027`, … | **[NEW]** You will be running this for four years. Without it, the 2028 cycle contaminates the 2027 view and every filter needs a date guess. |
| 9 | `location` | free text, as posted | your list |
| 10 | `location_tier` | `tier1_nyc` · `tier1_toronto` · `tier2_sf` · `tier3_apac` · `other` · `remote` | your list. NYC and Toronto both tier 1, per your brief. |
| 11 | `compensation` | `paid` · `unpaid` · `unknown` | your list. Attribute, not filter. |
| 12 | `work_mode` | `in_person` · `hybrid` · `remote` · `unknown` | your list. Attribute, not filter. |
| 13 | `language_flag` | `none` · `mandarin_verify` · `cantonese_verify` · `both_verify` | your list. Always `[VERIFY]`, never auto-excluding. |
| 14 | `work_auth_flag` | `opt_verify` · `canada_ok` · `sponsorship_needed` · `none` | **[NEW]** The constraint most likely to invalidate a perfect NYC match. **Amended 2026-09-13:** `cpt_required` is gone because you are not pursuing CPT; the pathway is pre-completion OPT, confirmed with NYU ISSO. Reasoning in `context/background.md` §2. Attribute, not filter. |
| 14b | `work_basis` | `us` · `canada` · `remote_non_us` | **[NEW 2026-09-13, brief v4]** Where the role actually sits, kept separate from the pathway. Every `us` row carries the standard marker `[VERIFY WORK AUTH - pre-completion OPT, confirm timing with NYU ISSO]` in `verify`, so the check surfaces early rather than after you accept an offer. Current split: 16 `us`, 3 `canada`. |
| 15 | `opens` | `YYYY-MM-DD` · `~YYYY-MM-DD` · `Rolling` · `Open` · month text · `Unknown` | **[NEW]** Borrowed from the scholarship tracker, where it earned its place. Most early-insight programs are not open yet; without this they look like missed deadlines. **Never invent a day to make it parse.** The `~` prefix was added 2026-09-12, adapted from Intern Dock: it means *last cycle's actual opening date, carried forward as an estimate*. It renders as "typically opens around ..." and never as a real date. Exactly the state the Goldman Possibilities Series row is in. |
| 16 | `deadline` | `YYYY-MM-DD` · `Rolling` · `Unknown` · month-level text | your list, with one amendment. Month-level text (`October 2026`, `November-December 2026`) is allowed, because early-insight programs routinely publish only a month and the six seeded rows are all in that state. **Never invent a day to make it sort** — a month-text deadline renders as *Dates unconfirmed* with the text shown, and carries a `[VERIFY]`. |
| 17 | `source` | `LinkedIn` · `Handshake` · `FirmSite` · `Research` · `Manual` · `UnderclassmenProgram` · `FintechAIStartup` · `SternConnected` · `Searchfunder` | your list, with two changes. `WSO` and `Simplify` are **removed** — both are ruled out, see `context/sources.md`. `FirmSite` replaces them as the recommended source. `Research` is Claude's own web research, which is how the six seeded rows arrived and is why they all carry `[VERIFY]` deadlines. `Manual` covers anything you hand me yourself. The last three were added 2026-09-12 for brief v3's Phase 2 categories; `Searchfunder` added 2026-09-13 for v4. **`Searchfunder` rows also carry the `search-fund-eta` tag in `verify` and are EXCLUDED from core role-tier scoring** — entrepreneurship-through-acquisition is deal sourcing and small-business acquisition, an adjacent lane to S&T/HF/PE/IB, and you asked to be able to filter it in or out on its own. |
| 18 | `link` | URL | your list |
| 19 | `stage` | `Not Started` · `Watching` · `Applied` · `Interview` · `Offer` · `Rejected` · `Not Eligible` | your five, plus `Watching` and `Not Eligible` added during verification — see the amendment note at the top. |
| 20 | `outreach_status` | `none` · `researched` · `emailed` · `replied` · `referred` · `declined` | **[NEW]** Cold-email progress is a different axis from application stage. A boutique you emailed with no posting to apply to is `stage=Not Started, outreach_status=emailed` — collapsing them into one column loses that, and the Cold Email Targets view needs it. Phase 2 hangs off this. |
| 21 | `fit_score` | 0–100, computed | your scoring framework, made explicit below |
| 22 | `verify` | `;`-separated flags, or blank | your list. Also carries the named workflow flags: `needs-manual-linkedin-lookup` marks a row where finding the right person is Jayden's job, so the Needs Me view can list it separately from postings he can simply apply to. |
| 23 | `notes` | free text | your list |
| 24 | `first_seen` | `YYYY-MM-DD` | **[NEW]** Set once. Lets the weekly digest answer "what is new since last week" without diffing files. |
| 25 | `last_checked` | `YYYY-MM-DD` | **[NEW]** Staleness. A posting last confirmed four months ago is probably dead, and the dashboard should say so rather than imply it is live. |

Conventions: UTF-8, `\n` line endings, header row always present, any field containing a
comma is quoted, dates are `YYYY-MM-DD` or one of the named keywords. No blank rows.

---

## How `fit_score` is computed

Your brief says to score, not keyword-filter, and to weight role tier most heavily. Four
components, 100 points. **Deadline proximity is deliberately not in here** — it is a separate
sort and the 7/3/1-day countdown, so that an excellent match does not silently sink as its
deadline nears and then look low-priority the week it matters most.

**Role tier — 35 points, the heaviest weight.**

| Value | Points |
|---|---|
| `s_and_t` | 35 |
| `tier2` | 26 |
| `adjacent` (asset management, PWM, corporate banking, corp dev, risk, fintech) | 12 |
| `other` | 3 |

**Freshman accessibility — 30 points, from `firm_tier`.**

| Value | Points |
|---|---|
| `regional_boutique` | 30 |
| `middle_market` | 24 |
| `prop_trading` | 22 |
| `canadian_big6` | 20 |
| `canadian_pension` | 18 |
| `elite_boutique` | 15 |
| `private_equity` | 10 |
| `bulge_bracket` | 9 |
| `hedge_fund` | 8 |
| `unknown` | 12 (neutral, and flagged) |

**Location — 20 points.** `tier1_nyc` 20 · `tier1_toronto` 20 · `tier2_sf` 13 · `other` 8 ·
`tier3_apac` 8, **reduced to 4** when `language_flag` is not `none` · `remote` 6.

**Eligibility class — 15 points.** `freshman_eligible` 15 · `sophomore_target` 8 ·
`unclear` 5 · `junior_target` 3.

### The one tension you should rule on

You said bulge brackets should be flagged as long shots but **not deprioritized**. Honest
accessibility scoring gives them 9 of 30, which pushes them down a `fit_score` sort. I have
resolved it by keeping the score honest and adding two rules instead:

- a persistent **long shot** badge on every `bulge_bracket` row, and
- a hard **never-filter** rule: bulge-bracket rows are never hidden by any filter or
  collapsed group, so they stay visible regardless of sort.

If you would rather they sort higher, say so and I will add a flat accessibility floor for
them instead.

---

## What the dashboard will do with this, once signed off

The four views from your brief:

1. **Main view** — cards grouped by `role_tier`, sortable and filterable on every column
   above.
2. **Cold Email Targets** — ranked by accessibility points descending, so Tier D regional
   boutiques surface first. Filtered to rows where `context/firm-tiers.md` marks cold email
   as realistic. This is the near-term action list.
3. **Needs Me** — open actions aggregated: applications not started with a live deadline,
   deadlines inside 7 days, every `[VERIFY]` flag, and unclassified firms.
4. **Deadline countdown** — the same 7/3/1-day logic as the scholarship dashboard, reading
   `opens` and `deadline` together to produce Open now / Not open yet / Closed / Dates
   unconfirmed.

Privacy mirrors the scholarship project exactly: a `PUBLIC_INTERNSHIP_FIELDS` whitelist, an
`audit_public()` that hard-fails the build if a banned field survives, and the hosted Vercel
copy carrying only firm, role, tiers, dates, link and stage. Held back: `notes`,
`verify`, `work_auth_flag`, `outreach_status` and anything derived from your profile. The
work-authorization flag in particular states your immigration status and must never reach a
public URL.

---

## Questions answered at sign-off

1. Columns approved as drafted.
2. Bulge brackets keep honest scoring plus the long-shot badge and never-filter rule.
3. Scans log future terms as they appear; `target_term` keeps the cycles apart.

## Original questions (kept for the record)

1. **Approve the 25 columns, or strike the six additions you do not want?**
2. **The bulge-bracket sorting tension above — keep honest scoring with a badge, or add a
   floor?**
3. **Is `Summer 2027` the only `target_term` you want scanned now**, or should the scans also
   log Summer 2028 postings as they appear?
