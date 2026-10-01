# Design System — Phase 3 Direction

> Created 2026-09-13 from brief v5. Screenshots captured from Intern Insider, Intern Dock and
> Whali on 2026-09-12 and 2026-09-13 using the in-app browser.
>
> This governs **how it looks**. `context/design-notes.md` governs **what it shows**. Read both
> before writing dashboard code.
>
> **Ground rule, non-negotiable:** take layout, spacing, type and interaction patterns. Take no
> logos, brand marks, illustrations, or copyrighted visual assets from any of the three. Build an
> original identity that captures the same feel.

---

## 1. The one principle that overrides the others

**This is a tool he opens daily, not a product selling itself.** All three inspirations are
consumer-facing marketing sites with hero animations, large type and generous whitespace. Ours is
a working surface.

Where the inspirations conflict with density, **density wins.** Specifically: no hero section, no
scroll-triggered animation, no oversized display type, no marketing copy. The first screen should
answer *what is open to me right now* without a scroll.

A concrete consequence, learned the hard way while capturing these screenshots: **Whali's
scroll-linked animations broke screenshot capture repeatedly and left content half-rendered.**
Do not build anything whose content depends on scroll position to appear.

---

## 2. What each source actually contributes

### Intern Dock — the structural skeleton

The most directly reusable of the three. Observed:

- **Left sidebar, sections labelled in small caps**: `DASHBOARD` / `INTERNSHIPS` / `TRACKER` /
  `INTERNSHIP TOOLS`, each with 2-4 items beneath. Persistent, narrow, dark-on-light.
- **A freshness strip across the top of the board**: `32,538 active · 1020 new today · Updated
  18 minutes ago · Next wave 00:18:25 · How it works`. Small type, horizontal, chip-separated.
- **Filter row above results, not beside them** on the board view: country dropdown, search input
  with rotating placeholder, sort dropdown, then a distinct accent-coloured action button.
- **Kanban pipeline** (seen on their sign-in art): four columns, `INTERESTED` / `APPLIED` /
  `INTERVIEW` / `OFFER`, each column header a different accent, cards carrying company, role, and
  a small status chip.
- **Right rail on long documents**: an `ON THIS PAGE` table of contents, sticky.

### Intern Dock — the timeline treatment, specifically

This is what Phase 3 asks to borrow for the Program Timeline view. Observed structure:

1. A **legend table first**, two columns `LABEL | MEANING`, explaining every date state before any
   data appears. Ours has three states and must do the same.
2. Then **sections by group**, each introduced by a plain heading.
3. Inside a section, **zebra-striped two-column rows**: firm name left, date state right-aligned.
   Nothing else. No logos, no badges, no links competing for attention.
4. Right-alignment of the date column is what makes it scannable — the eye runs down one edge.

**Our adaptation:** group by **firm tier**, not industry. Keep the legend. Keep the two-column
zebra rows and the right-aligned state. Our three states are `Open now`, `~<date>` (last cycle's
date as an estimate) and `Closed`, plus `Unknown`.

### Intern Insider — faceting and result density

- **Counts on every facet**, always, in parentheses. `Finance (1183)`, `Toronto, Ontario (598)`.
- **Quick-filter chips above everything**, only three or four, for the decisions that actually
  matter.
- **A result line that states its own limits**: *1183 open roles · showing the 60 most relevant ·
  44 companies · 202 added this week*.
- **Rows grouped under an employer header** carrying its own count, then compact two-line rows:
  title bold, location grey beneath, a small `New` badge and an external-link icon right-aligned.

### Whali — the pipeline aesthetic

- Clean white ground, **generous line height**, left-aligned.
- **Green as the single positive-state accent** — checkmark chips under the primary call to
  action, green status dots on cards.
- **Dark primary button, outlined secondary.** Only one dark button per screen.
- **A small pill above the headline** for context.
- **A match-quality badge expressed as a percentage** (*91% personalisation match*). Worth
  borrowing as a home for our `fit_score`: a small percentage badge on each card.
- The card metaphor is **an email client**, which maps directly onto our outreach queue.

---

## 3. The visual system

Original palette. Neutral-led, one accent, semantic colours used only for state.

```
--ink            #14161A   /* primary text */
--ink-2          #545B66   /* secondary text, labels */
--ink-3          #878F9B   /* tertiary, metadata */
--line           #E4E7EC   /* borders, dividers, zebra stripe */
--surface        #FFFFFF   /* cards */
--ground         #F7F8FA   /* page background */
--accent         #1E53B8   /* primary action, links, active filter */
--accent-soft    #EAF0FC   /* accent background wash */

/* state, used ONLY for state — never decoratively */
--open           #17803D   /* open now, eligible, offer */
--soon           #B45309   /* deadline inside 7 days, verify */
--closed         #B42318   /* closed, hard bar */
--neutral        #545B66   /* watching, unknown */
```

`--accent` is deliberately the same blue already used for his Gmail "LinkedIn Job Alerts"
label, so the tool feels continuous with where the data comes from.

**Dark mode is required**, since he will open this at night. Define the palette on `:root`,
redefine only the tokens under `prefers-color-scheme: dark`, and never give a colour its only
definition inside a media query.

### Type scale

**Inter**, loaded from Google Fonts at 400/500/600/700 — Jayden's call on 2026-09-27, to match
searchfunder.com, which uses Inter with the Tailwind fallback stack. This overrides the original
"no web fonts" rule. The fallback stack is system-ui, so the page reads correctly offline.
Base size is 15px/1.5 (Searchfunder uses 16/24; one step smaller keeps the board dense).
Buttons are weight 600 with 0.025em tracking, as Searchfunder's are.

| Token | Size / weight | Use |
|---|---|---|
| `display` | 22px / 600 | View title only |
| `heading` | 16px / 600 | Section and group headers |
| `body` | 14px / 400 | Default |
| `dense` | 13px / 400 | Table rows, card metadata |
| `label` | 11px / 600, uppercase, 0.06em tracking | Sidebar section labels, badge text |

Numbers in tables use `font-variant-numeric: tabular-nums` so columns align.

### Component set — build these once, reuse everywhere

1. **Chip** — label plus optional count. States: default, active, disabled.
2. **Badge** — small, semantic-coloured, for `long shot`, `freshman-eligible`, `Canada`,
   `no sponsorship`, `[VERIFY]`.
3. **Score badge** — `fit_score` as a percentage, borrowed from Whali's match badge.
4. **Result card** — firm, role, then a metadata line, then badges. Two-line minimum, four
   maximum.
5. **Stat tile** — a number with a qualifier beneath, never a bare number (Intern Dock's rule).
6. **Timeline row** — zebra two-column, right-aligned state.
7. **Pipeline card** — for the outreach board.
8. **Freshness strip** — chip-separated, top of every data view.

> When any view gains an actual chart, **load the `dataviz` skill before writing the chart code**
> and reconcile its palette with the tokens above rather than inventing a second one.

---

## 4. Per-view layout

| View | Layout |
|---|---|
| **Main board** | Left sidebar (nav). Content: freshness strip → 4 quick-filter chips → filter row → result-limit line → results grouped by firm. Facet panel collapses to a drawer under 900px. |
| **Cold Email Targets** | Same shell, but results ranked by accessibility points and grouped by tier, with the tier's accessibility number shown in the group header. Growth-signal badges inline. |
| **Program Timeline** | Legend table first, then tier sections of zebra two-column rows. No sidebar filters; this view is for reading, not querying. |
| **Needs Me** | Single column, grouped by action kind. Each row states the action and links out. Verification items and pending drafts both land here. |
| **Outreach pipeline** | Kanban: `Pending` → `Approved` → `Sent` → `Replied`. Cards carry firm, contact or *contact needed*, and subject. **The approval gate is a UI affordance, not just a folder** — a card cannot leave `Pending` without an explicit action. |

### The four quick-filter chips

Chosen to match how he actually decides, not how the inspirations chose theirs:

**Freshman-eligible · Toronto · Cold-email target · No sponsorship needed**

### What every result card must surface without a click

Because no inspiration site knows who is looking and ours does: **the graduation-window state and
the work-authorization state belong on the card face**, as badges, not buried in a filter panel.

Given his ruling of 2026-09-13, a class-year mismatch renders as an amber `reach` badge, **not**
as a disabled or greyed row. Only a hard legal bar greys a row, and it stays readable.

---

## 5. Explicitly not doing

- No logos, brand marks, illustrations or icon sets lifted from the three sources.
- No hero, no marketing copy, no scroll-triggered reveals.
- No second web font. Inter only.
- No colour used decoratively that also carries state meaning.
- No greying-out of rows he asked to keep visible.


---

## 6. Redesign, 2026-09-27 — motion, logos, and what was not adopted

**Motion (motion.dev) 13.4.4**, loaded from jsDelivr as an optional enhancement. Used for: a
short staggered entrance when a view renders, count-up on stat tiles, and the detail panel's
slide-in. It is skipped entirely when `prefers-reduced-motion` is set or the CDN is unreachable,
and nothing on the page depends on it. Typing in search never animates, because re-animating on
every keystroke reads as flicker.

**KokonutUI and bklit-ui were reviewed but not installed.** Both are React + Tailwind + shadcn
registries; this dashboard is deliberately plain HTML with no build step, so their code cannot be
dropped in. Their *patterns* were taken instead: hover lift and soft shadows on cards, pill
segmented controls, a slide-over detail panel, count-up numbers. bklit is a chart library; the
dashboard has no charts yet, so nothing from it applies today. If a chart is ever added, load the
`dataviz` skill first.

**Company logos** come from Google's favicon service, keyed by a hand-maintained
`site/logos.json` firm-to-domain map. A firm missing from the map, or a logo that fails to load,
shows a lettered tile instead. Logos sit on a light plate in both themes, because many favicons
are dark marks that vanish on a dark ground. Four domains in the map are unverified guesses and
are listed in that file's comment.

**Second pass, 2026-09-30.** Jayden asked again for KokonutUI and bklit-ui to be used. The
registry was re-read (51 components) and bklit-ui cloned for reference only; still no install,
for the same reason. Patterns taken this time: KokonutUI's **action-search-bar** became a Ctrl/⌘K
command palette (views, actions, postings, animated result height); its **smooth-tab** became a
sliding pill under every segmented control (`.seg[data-seg]`, ease `cubic-bezier(.32,.72,0,1)`);
bklit's **heatmap** became the Calendar's 26-week deadline-load grid, with its hover-dim-others
behaviour, a Less→More swatch legend and a staggered cell fade-in. Decorative components
(particles, beams, glitch and matrix text, shape heroes) were deliberately skipped under §1 and §5.
The calendar's priority colours are the accent at three strengths, because priority is not a state.

**Usability changes:** a Top picks strip (closing soonest, then best fit), a Cards / List toggle
for scanning many postings, a detail panel that opens from any card, row, timeline entry or
Needs Me item, a fit meter replacing the bare score, `/` to search and `Esc` to close, and
filters that collapse behind a toggle on narrow screens so results come first.
