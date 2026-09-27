/* Internship Find & Track — dashboard. Reads window.__IFT_DATA__ from data.js.
   Every string from the tracker is escaped before rendering: much of it came out of
   emails, which are untrusted. Motion (motion.dev) is optional — without it, or with
   prefers-reduced-motion, everything renders instantly. */
(function () {
  "use strict";
  var D = window.__IFT_DATA__;
  var main = document.getElementById("main");
  if (!D) { main.innerHTML = '<p class="note">No data.js found. Run <code>python site/build.py</code>.</p>'; return; }
  var PUB = !!D.public;
  var M = D.meta || {};
  var P = D.postings || [];
  var FIRMS = D.firms || [];
  var byId = {}, firmByKey = {};
  P.forEach(function (p) { byId[p.id] = p; });
  FIRMS.forEach(function (f) { firmByKey[f.key] = f; });

  var MO = window.Motion || null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var animOK = !!(MO && MO.animate && !reduce);

  /* ---------- utilities ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function initials(name) {
    var w = String(name || "?").replace(/\(.*?\)/g, "").split(/[\s&.\-]+/).filter(function (x) { return /^[A-Za-z0-9]/.test(x); });
    if (!w.length) return "?";
    if (w[0].length <= 4 && w[0] === w[0].toUpperCase()) return w[0].slice(0, 3);
    return (w[0][0] + (w[1] ? w[1][0] : "")).toUpperCase();
  }
  function logo(domain, name, size) {
    var cls = "logo" + (size ? " " + size : "");
    var mono = '<span class="mono">' + esc(initials(name)) + "</span>";
    if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return '<span class="' + cls + '" aria-hidden="true">' + mono + "</span>";
    return '<span class="' + cls + '" aria-hidden="true"><img alt="" loading="lazy" referrerpolicy="no-referrer" data-mono="' +
      esc(initials(name)) + '" src="https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain) + '&amp;sz=64"></span>';
  }
  // A logo that fails to load falls back to its lettered tile.
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && t.getAttribute("data-mono") != null) {
      var s = document.createElement("span"); s.className = "mono"; s.textContent = t.getAttribute("data-mono");
      t.replaceWith(s);
    }
  }, true);

  var LABEL = {
    role_tier: { s_and_t: "Sales & Trading", tier2: "HF · PE · IB · ECM · DCM · Research", adjacent: "Adjacent finance", other: "Other" },
    firm_tier: { bulge_bracket: "Bulge bracket", elite_boutique: "Elite boutique", middle_market: "Middle market",
      regional_boutique: "Regional boutique", canadian_big6: "Canadian Big Six", prop_trading: "Prop trading",
      hedge_fund: "Hedge fund", private_equity: "Private equity", canadian_pension: "Canadian pension", unknown: "Unclassified" },
    eligibility_class: { freshman_eligible: "Freshman-eligible", sophomore_target: "Sophomore-targeted",
      junior_target: "Junior-targeted", unclear: "Unstated" },
    location_tier: { tier1_nyc: "New York", tier1_toronto: "Toronto", tier2_sf: "San Francisco",
      tier3_apac: "APAC", other: "Other", remote: "Remote" },
    work_basis: { us: "US-based", canada: "Canada", remote_non_us: "Remote, non-US", other: "Elsewhere" },
    compensation: { paid: "Paid", unpaid: "Unpaid", unknown: "Pay unstated" },
    work_mode: { in_person: "In person", hybrid: "Hybrid", remote: "Remote", unknown: "Unstated" },
  };
  function lab(field, v) { return (LABEL[field] && LABEL[field][v]) || v || "—"; }

  /* ---------- motion ---------- */
  function enter(selector, fast) {
    if (!animOK) return;
    var els = Array.prototype.slice.call(main.querySelectorAll(selector), 0, 40);
    if (!els.length) return;
    MO.animate(els, { opacity: [0, 1], y: [fast ? 4 : 10, 0] },
      { duration: fast ? 0.18 : 0.32, delay: MO.stagger(fast ? 0.01 : 0.022), ease: [0.2, 0.7, 0.2, 1] });
  }
  function countUp(root) {
    root.querySelectorAll("[data-count-to]").forEach(function (el) {
      var n = +el.getAttribute("data-count-to");
      if (!animOK || !n) { el.textContent = n; return; }
      MO.animate(0, n, { duration: 0.7, ease: [0.2, 0.7, 0.2, 1], onUpdate: function (v) { el.textContent = Math.round(v); } });
    });
  }

  /* ---------- badges ---------- */
  function deadlineBadge(p) {
    var d = p.days_remaining;
    if (d == null) {
      if (p.window === "estimate" || p.window === "upcoming") return '<span class="badge">' + esc(p.window_label) + "</span>";
      if (p.window === "open") return '<span class="badge open">Open</span>';
      return "";
    }
    if (d < 0) return '<span class="badge closed">Closed</span>';
    if (d === 0) return '<span class="badge closed">Due today</span>';
    if (d === 1) return '<span class="badge closed">Due tomorrow</span>';
    if (d <= 3) return '<span class="badge soon">' + d + " days left</span>";
    if (d <= 7) return '<span class="badge soon">Due in ' + d + " days</span>";
    var dt = new Date(p.deadline + "T12:00:00");
    return '<span class="badge">Due ' + esc(dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })) + "</span>";
  }
  function badges(p) {
    var b = [];
    if (p.new_this_week) b.push('<span class="badge accent">New</span>');
    if (p.is_signup) b.push('<span class="badge accent">Sign up · no deadline</span>');
    if (p.long_shot) b.push('<span class="badge">Long shot</span>');
    if (p.hard_bar) b.push('<span class="badge closed">Closed to you</span>');
    else if (p.reach) b.push('<span class="badge soon">Reach</span>');
    if (!PUB) {
      if (p.work_auth_flag === "canada_ok") b.push('<span class="badge open">No visa needed</span>');
      else if (p.us_based) b.push('<span class="badge">OPT check</span>');
      if (p.language_flag && p.language_flag !== "none") b.push('<span class="badge soon">Language check</span>');
    }
    return b.join("");
  }
  function facts(p) {
    return [p.location, p.target_term !== "Unknown" ? p.target_term : "", p.compensation === "paid" ? "Paid" :
      p.compensation === "unpaid" ? "Unpaid" : "", p.work_mode === "hybrid" ? "Hybrid" : p.work_mode === "remote" ? "Remote" : ""]
      .filter(Boolean).map(esc).join(" · ");
  }
  function fitMeter(p) {
    return '<span class="fit" title="Fit score out of 100"><span class="bar"><i style="width:' + Math.max(0, Math.min(100, p.fit_score)) +
      '%"></i></span><b>' + p.fit_score + "</b> fit</span>";
  }
  function isColdTarget(p) {
    var f = p.firm_key && firmByKey[p.firm_key];
    if (f) return f.cold_email === "yes" || f.cold_email === "maybe";
    return p.firm_tier === "regional_boutique" || p.firm_tier === "middle_market";
  }
  function isLiveSoon(p, days) { return p.days_remaining != null && p.days_remaining >= 0 && p.days_remaining <= days; }

  /* ---------- freshness ---------- */
  function ago(iso) {
    var h = Math.round((Date.now() - new Date(iso).getTime()) / 36e5);
    if (h < 1) return "under an hour ago";
    if (h < 48) return plural(h, "hour") + " ago";
    return plural(Math.round(h / 24), "day") + " ago";
  }
  function fresh() {
    var scan = M.last_scan;
    return '<div class="fresh" role="status">' +
      "<span><b>" + M.live + "</b> live</span><span class=sep></span>" +
      "<span><b>" + M.new_this_week + "</b> added this week</span><span class=sep></span>" +
      "<span><b>" + M.due_7 + "</b> due within 7 days</span><span class=sep></span>" +
      "<span>Tracker changed " + esc(ago(M.tracker_updated)) + "</span><span class=sep></span>" +
      (scan ? '<span><i class="dot"></i>Daily scan · last run ' + esc(ago(scan)) + "</span>"
            : '<span><i class="dot off"></i>Daily scan · no run yet</span>') + "</div>";
  }

  /* ---------- BOARD ---------- */
  var FACETS = ["role_tier", "firm_tier", "eligibility_class", "location_tier", "work_basis", "stage",
                "source", "compensation", "work_mode", "target_term"];
  if (PUB) FACETS = FACETS.filter(function (f) { return f !== "work_basis"; });
  var CHIPS = [
    { id: "fresh", label: "Freshman-eligible", test: function (p) { return p.eligibility_class === "freshman_eligible"; } },
    { id: "toronto", label: "Toronto", test: function (p) { return p.location_tier === "tier1_toronto"; } },
    { id: "cold", label: "Cold-email target", test: isColdTarget },
    { id: "novisa", label: "No visa needed", test: function (p) { return p.work_auth_flag === "canada_ok"; }, priv: true },
    { id: "due7", label: "Due within 7 days", test: function (p) { return isLiveSoon(p, 7); } },
  ].filter(function (c) { return !(PUB && c.priv); });

  var state = { f: {}, chips: {}, q: "", sort: store("ift-sort") || "fit", layout: store("ift-layout") || "cards" };

  function passes(p, skipFacet) {
    for (var k in state.f) {
      if (k === skipFacet) continue;
      var set = state.f[k];
      if (set && set.size && !set.has(String(p[k] || ""))) return false;
    }
    for (var c = 0; c < CHIPS.length; c++) if (state.chips[CHIPS[c].id] && !CHIPS[c].test(p)) return false;
    if (state.q) {
      var hay = (p.firm + " " + p.role + " " + (p.program || "") + " " + p.location).toLowerCase();
      if (hay.indexOf(state.q) < 0) return false;
    }
    return true;
  }
  function sorter(a, b) {
    if (a.hard_bar !== b.hard_bar) return a.hard_bar ? 1 : -1;
    if (state.sort === "deadline") {
      var da = a.days_remaining == null || a.days_remaining < 0 ? 1e9 : a.days_remaining;
      var db = b.days_remaining == null || b.days_remaining < 0 ? 1e9 : b.days_remaining;
      if (da !== db) return da - db;
    } else if (state.sort === "firm") {
      return a.firm.localeCompare(b.firm);
    } else if (state.sort === "new") {
      if (a.first_seen !== b.first_seen) return a.first_seen < b.first_seen ? 1 : -1;
    }
    return b.fit_score - a.fit_score;
  }

  function card(p) {
    var url = safeUrl(p.link);
    return '<article class="card' + (p.hard_bar ? " hard" : "") + '" data-open="' + esc(p.id) + '" tabindex="0">' +
      '<div class="head">' + logo(p.domain, p.firm) +
      '<div class="who"><div class="firm">' + esc(p.firm) + '</div><div class="role">' + esc(p.role) + "</div></div>" +
      '<div class="when">' + deadlineBadge(p) + "</div></div>" +
      '<div class="facts">' + facts(p) + "</div>" +
      (badges(p) ? '<div class="badges">' + badges(p) + "</div>" : "") +
      '<div class="foot">' + fitMeter(p) +
      (url ? '<a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-stop>View posting ↗</a>'
           : '<span class="fit">' + esc(p.source) + "</span>") + "</div></article>";
  }
  function listRow(p) {
    var url = safeUrl(p.link);
    return '<div class="lrow' + (p.hard_bar ? " hard" : "") + '" data-open="' + esc(p.id) + '" tabindex="0">' +
      logo(p.domain, p.firm, "sm") +
      '<div class="t"><b>' + esc(p.firm) + "</b><span>" + esc(p.role) + "</span></div>" +
      '<div class="c hide-sm">' + esc(p.location) + "</div>" +
      '<div class="c hide-sm">' + esc(p.target_term) + "</div>" +
      "<div>" + (deadlineBadge(p) || '<span class="c">—</span>') + "</div>" +
      '<div class="s">' + p.fit_score + "</div>" +
      '<div class="go">' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-stop aria-label="Open posting">↗</a>' : "") + "</div></div>";
  }

  function facetHtml(field) {
    var counts = {}, values = {};
    P.forEach(function (p) {
      var v = String(p[field] || "");
      values[v] = true;
      if (passes(p, field)) counts[v] = (counts[v] || 0) + 1;
    });
    var keys = Object.keys(values).sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0) || a.localeCompare(b); });
    if (keys.length < 2) return "";
    var sel = state.f[field] || new Set();
    var title = { role_tier: "Role", firm_tier: "Firm tier", eligibility_class: "Eligibility", location_tier: "Location",
      work_basis: "Work basis", stage: "Stage", source: "Source", compensation: "Pay", work_mode: "Mode", target_term: "Term" }[field];
    return '<div class="facet"><h3>' + title + "</h3>" + keys.map(function (v) {
      var n = counts[v] || 0;
      return '<label class="' + (n ? "" : "zero") + '"><input type="checkbox" data-facet="' + field + '" value="' + esc(v) + '"' +
        (sel.has(v) ? " checked" : "") + "> " + esc(lab(field, v)) + '<span class="n">' + n + "</span></label>";
    }).join("") + "</div>";
  }

  function topPicks() {
    var live = P.filter(function (p) { return !p.hard_bar && p.window !== "closed"; });
    live.sort(function (a, b) {
      var sa = isLiveSoon(a, 14) ? a.days_remaining : 99, sb = isLiveSoon(b, 14) ? b.days_remaining : 99;
      return sa - sb || b.fit_score - a.fit_score;
    });
    return live.slice(0, 8);
  }

  function viewBoard(anim) {
    var rows = P.filter(function (p) { return passes(p); }).sort(sorter);
    var firms = {};
    rows.forEach(function (p) { firms[p.firm] = 1; });
    var body;
    if (state.layout === "list") {
      body = rows.length ? '<div class="list"><div class="lrow lhead"><span></span><span>Firm · role</span><span class="c hide-sm">Location</span>' +
        '<span class="c hide-sm">Term</span><span>Deadline</span><span class="s">Fit</span><span></span></div>' +
        rows.map(listRow).join("") + "</div>" : "";
    } else {
      body = (M.role_order || ["s_and_t", "tier2", "adjacent", "other"]).map(function (rt) {
        var g = rows.filter(function (p) { return p.role_tier === rt; });
        if (!g.length) return "";
        return '<section class="group"><h2>' + esc(lab("role_tier", rt)) + '<span class="n">' + g.length + "</span></h2>" +
          '<div class="cards">' + g.map(card).join("") + "</div></section>";
      }).join("");
    }
    var live = P.filter(function (p) { return !p.hard_bar; });
    var tiles = PUB ? "" : '<div class="tiles">' +
      tile(live.length, "Live postings", plural(P.length - live.length, "closed row") + " kept visible") +
      tile(live.filter(function (p) { return p.role_tier === "s_and_t"; }).length, "Sales & trading", "your top role tier") +
      tile(live.filter(function (p) { return p.work_auth_flag === "canada_ok"; }).length, "No visa needed", "Canadian roles") +
      tile(live.filter(function (p) { return p.eligibility_class === "freshman_eligible"; }).length, "Freshman-eligible", "your cohort, stated") +
      tile(M.due_7, "Due within 7 days", "see Needs me") + "</div>";
    var picks = topPicks();
    var filtered = Object.keys(state.chips).some(function (k) { return state.chips[k]; }) || state.q ||
      Object.keys(state.f).some(function (k) { return state.f[k] && state.f[k].size; });
    var strip = (!filtered && picks.length) ? '<div class="strip-head"><h2>Top picks</h2><span>Closing soonest, then best fit</span></div>' +
      '<div class="strip">' + picks.map(function (p) {
        return '<button type="button" class="pick" data-open="' + esc(p.id) + '">' + logo(p.domain, p.firm) +
          '<span class="firm">' + esc(p.firm) + '</span><span class="role">' + esc(p.role) + '</span><span class="badges">' +
          deadlineBadge(p) + '<span class="badge accent">' + p.fit_score + " fit</span></span></button>";
      }).join("") + "</div>" : "";

    main.innerHTML =
      '<div class="view-head"><h1>Board</h1><p>Every posting, scored and grouped by role tier.</p></div>' + fresh() + tiles + strip +
      '<div class="board"><details class="facets" aria-label="Filters"' + (facetsOpen() ? " open" : "") +
      '><summary>Filters' + (activeFilters() ? " · " + activeFilters() + " on" : "") + '</summary>' +
      '<button class="reset" type="button" id="reset">Clear all filters</button>' +
      FACETS.map(facetHtml).join("") + "</details><div>" +
      '<div class="toolbar"><div class="chips">' + CHIPS.map(function (c) {
        var n = P.filter(function (p) { return c.test(p) && passes(p); }).length;
        return '<button type="button" class="chip" data-chip="' + c.id + '" aria-pressed="' + !!state.chips[c.id] + '">' +
          esc(c.label) + '<span class="n">' + n + "</span></button>";
      }).join("") + "</div></div>" +
      '<div class="toolbar"><label class="searchbox"><input class="search" type="search" id="q" placeholder="Search firm, role, location" value="' +
      esc(state.q) + '" aria-label="Search"><kbd>/</kbd></label>' +
      '<select class="select" id="sort" aria-label="Sort">' +
      [["fit", "Best fit"], ["deadline", "Deadline"], ["new", "Newest"], ["firm", "Firm A–Z"]].map(function (o) {
        return '<option value="' + o[0] + '"' + (state.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select>" +
      '<span class="seg" role="group" aria-label="Layout"><button type="button" data-layout="cards" aria-pressed="' + (state.layout === "cards") +
      '">Cards</button><button type="button" data-layout="list" aria-pressed="' + (state.layout === "list") + '">List</button></span></div>' +
      '<p class="limits">' + plural(P.length, "posting") + " tracked · showing " + rows.length + " · " +
      plural(Object.keys(firms).length, "firm") + " · " + M.new_this_week + " added this week</p>" +
      (body || '<p class="empty">Nothing matches these filters.</p>') + "</div></div>";

    countUp(main);
    if (anim) { enter(".tile, .pick", false); enter(".card, .lrow", anim === "fast"); }

    var fd = main.querySelector("details.facets");
    fd.addEventListener("toggle", function () { state.facetsOpen = fd.open; });
    main.querySelectorAll("input[data-facet]").forEach(function (el) {
      el.addEventListener("change", function () {
        var f = el.getAttribute("data-facet");
        var s = state.f[f] || (state.f[f] = new Set());
        el.checked ? s.add(el.value) : s.delete(el.value);
        viewBoard("fast");
      });
    });
    main.querySelectorAll("[data-chip]").forEach(function (el) {
      el.addEventListener("click", function () { var id = el.getAttribute("data-chip"); state.chips[id] = !state.chips[id]; viewBoard("fast"); });
    });
    main.querySelectorAll("[data-layout]").forEach(function (el) {
      el.addEventListener("click", function () { state.layout = el.getAttribute("data-layout"); store("ift-layout", state.layout); viewBoard("fast"); });
    });
    var q = document.getElementById("q");
    q.addEventListener("input", function () {
      state.q = q.value.trim().toLowerCase(); var pos = q.selectionStart; viewBoard(false);
      var nq = document.getElementById("q"); nq.focus(); nq.setSelectionRange(pos, pos);
    });
    document.getElementById("sort").addEventListener("change", function (e) { state.sort = e.target.value; store("ift-sort", state.sort); viewBoard("fast"); });
    document.getElementById("reset").addEventListener("click", function () { state.f = {}; state.chips = {}; state.q = ""; viewBoard("fast"); });
  }
  // Wide screens always show the filter sidebar; narrow ones collapse it so results come first.
  function facetsOpen() { return window.innerWidth > 960 || !!state.facetsOpen; }
  function activeFilters() {
    var n = 0;
    for (var k in state.f) n += state.f[k] ? state.f[k].size : 0;
    return n;
  }
  function tile(n, lbl, sub) {
    return '<div class="tile"><div class="num" data-count-to="' + (+n || 0) + '">' + esc(n) + '</div><div class="lbl">' + esc(lbl) +
      '</div><div class="sub">' + esc(sub) + "</div></div>";
  }

  /* ---------- TIMELINE ---------- */
  var WIN_ORDER = { open: 0, upcoming: 1, estimate: 2, unknown: 3, closed: 4 };
  var WIN_CLASS = { open: "open", upcoming: "", estimate: "", unknown: "", closed: "closed" };
  function viewTimeline(anim) {
    var letter = M.firm_tier_letter || {}, tiers = M.tier_names || {}, groups = {};
    P.forEach(function (p) { var L = letter[p.firm_tier] || "?"; (groups[L] = groups[L] || []).push(p); });
    var body = ["D", "C", "F", "E", "I", "B", "G", "H", "A", "?"].filter(function (L) { return groups[L]; }).map(function (L) {
      var rows = groups[L].sort(function (a, b) {
        var w = WIN_ORDER[a.window] - WIN_ORDER[b.window];
        if (w) return w;
        var da = a.days_remaining == null ? 1e9 : a.days_remaining, db = b.days_remaining == null ? 1e9 : b.days_remaining;
        return da - db || a.firm.localeCompare(b.firm);
      });
      return '<section class="group"><h2>' + esc(L === "?" ? "Unclassified firms" : "Tier " + L + " — " + tiers[L]) +
        '<span class="n">' + rows.length + '</span></h2><div class="table-wrap"><table class="rows"><tbody>' +
        rows.map(function (p) {
          var st = isLiveSoon(p, 7) ? deadlineBadge(p) : '<span class="badge ' + WIN_CLASS[p.window] + '">' + esc(p.window_label) + "</span>";
          return '<tr class="click" data-open="' + esc(p.id) + '" tabindex="0"><td><div class="who">' + logo(p.domain, p.firm, "sm") +
            "<div><strong>" + esc(p.firm) + '</strong><div class="dim">' + esc(p.program || p.role) + " · " + esc(p.target_term) +
            '</div></div></div></td><td class="state">' + st + "</td></tr>";
        }).join("") + "</tbody></table></div></section>";
    }).join("");
    main.innerHTML = '<div class="view-head"><h1>Program timeline</h1><p>When each program opens and closes, grouped by firm tier, best odds first.</p></div>' +
      fresh() +
      '<table class="legend"><thead><tr><th>Label</th><th>Meaning</th></tr></thead><tbody>' +
      '<tr><td><span class="badge open">Open now</span></td><td>Accepting applications today.</td></tr>' +
      '<tr><td><span class="badge">Typically opens ~date</span></td><td>Not open yet. Last cycle\'s actual opening date, carried forward as an estimate.</td></tr>' +
      '<tr><td><span class="badge">Opens …</span></td><td>A published or month-level opening date. No day is invented.</td></tr>' +
      '<tr><td><span class="badge soon">Due in N days</span></td><td>Deadline inside 7 days — the 7 / 3 / 1-day countdown.</td></tr>' +
      '<tr><td><span class="badge">Dates unconfirmed</span></td><td>The source publishes no dates. Check the firm\'s own page.</td></tr>' +
      '<tr><td><span class="badge closed">Closed</span></td><td>Deadline has passed.</td></tr></tbody></table>' + body;
    if (anim) enter(".rows tr", false);
  }

  /* ---------- COLD EMAIL TARGETS ---------- */
  var tstate = { yesOnly: false, canada: false, hiring: false };
  function viewTargets(anim) {
    var list = FIRMS.filter(function (f) {
      if (!(f.cold_email === "yes" || f.cold_email === "maybe" || f.tier === "D")) return false;
      if (tstate.yesOnly && f.cold_email !== "yes") return false;
      if (tstate.canada && !/toronto|canada|calgary|vancouver|montreal/i.test(f.group + " " + f.note + " " + f.name)) return false;
      if (tstate.hiring && !f.postings.length) return false;
      return true;
    });
    var byTier = {};
    list.forEach(function (f) { (byTier[f.tier] = byTier[f.tier] || []).push(f); });
    var tiers = Object.keys(byTier).sort(function (a, b) {
      var ma = Math.max.apply(null, byTier[a].map(function (f) { return f.access || 0; }));
      var mb = Math.max.apply(null, byTier[b].map(function (f) { return f.access || 0; }));
      return mb - ma || a.localeCompare(b);
    });
    var body = tiers.map(function (T) {
      var rows = byTier[T].sort(function (a, b) { return b.postings.length - a.postings.length || (b.access || 0) - (a.access || 0) || a.name.localeCompare(b.name); });
      return '<section class="group"><h2>' + esc("Tier " + T + " — " + (M.tier_names || {})[T]) + '<span class="n">' + rows.length +
        '</span></h2><div class="table-wrap"><table class="rows"><tbody>' + rows.map(function (f) {
          var sig = [];
          if (f.postings.length) sig.push('<span class="badge open">Hiring now · ' + f.postings.length + "</span>");
          if (f.board) sig.push('<span class="badge accent">Board · ' + esc(f.board) + "</span>");
          if (f.cold_email === "yes") sig.push('<span class="badge">Cold email: yes</span>');
          else if (f.cold_email === "maybe") sig.push('<span class="badge">Cold email: maybe</span>');
          if (f.verify) sig.push('<span class="badge soon">Verify</span>');
          return '<tr class="click" data-firm="' + esc(f.key) + '" tabindex="0"><td><div class="who">' + logo(f.domain, f.name, "sm") +
            "<div><strong>" + esc(f.name) + '</strong><div class="dim">' + esc(f.group || f.tier_name) + "</div></div></div>" +
            '</td><td class="state"><div class="badges" style="justify-content:flex-end">' + sig.join("") +
            '</div><div class="dim">Access ' + esc(f.access == null ? "?" : f.access) + " / 5</div></td></tr>";
        }).join("") + "</tbody></table></div></section>";
    }).join("");
    function chip(id, label) { return '<button type="button" class="chip" data-t="' + id + '" aria-pressed="' + tstate[id] + '">' + label + "</button>"; }
    main.innerHTML = '<div class="view-head"><h1>Cold email targets</h1><p>Firms ranked by freshman accessibility. A good email is the process here.</p></div>' +
      '<p class="note"><b>Hiring now</b> is the only growth signal wired in so far: a firm with a live posting in the tracker is visibly adding people. ' +
      "Contacts are not in this view by design — finding the right person is a manual LinkedIn or alumni step, and no contact database is used.</p>" +
      '<div class="toolbar"><div class="chips">' + chip("yesOnly", "Cold email: yes only") + chip("canada", "Canada") + chip("hiring", "Hiring now") +
      '</div></div><p class="limits">' + plural(list.length, "firm") + " · " + list.filter(function (f) { return f.postings.length; }).length +
      " hiring now · " + list.filter(function (f) { return f.board; }).length + " with a public job board</p>" + (body || '<p class="empty">No firms match.</p>');
    if (anim) enter(".rows tr", anim === "fast");
    main.querySelectorAll("[data-t]").forEach(function (el) {
      el.addEventListener("click", function () { var k = el.getAttribute("data-t"); tstate[k] = !tstate[k]; viewTargets("fast"); });
    });
  }

  /* ---------- NEEDS ME ---------- */
  var KINDS = [
    ["deadline", "Deadlines in the next 7 days"], ["draft", "Drafts waiting for your approval"], ["signup", "Register interest"],
    ["workauth", "Work authorization"], ["lookup", "Contacts to find yourself"], ["classify", "Firms to classify"], ["verify", "Things to verify"],
  ];
  function viewNeeds(anim) {
    var A = D.actions || [], byKind = {};
    A.forEach(function (a) { (byKind[a.kind] = byKind[a.kind] || []).push(a); });
    var body = KINDS.filter(function (k) { return byKind[k[0]]; }).map(function (k) {
      var items = byKind[k[0]];
      if (k[0] === "verify") {
        var per = {};
        items.forEach(function (a) { (per[a.posting_id || a.title] = per[a.posting_id || a.title] || []).push(a); });
        var ids = Object.keys(per);
        return '<section class="act-group"><h2>' + k[1] + '<span class="n">' + plural(items.length, "item") + " across " + plural(ids.length, "posting") +
          "</span></h2>" + ids.map(function (id) {
            var p = byId[id];
            return '<details class="act more" style="display:block"><summary><span class="t">' + esc(p ? p.firm + " — " + p.role : per[id][0].title) +
              "</span> · " + per[id].length + "</summary><ul>" + per[id].map(function (a) { return "<li>" + esc(a.detail) + "</li>"; }).join("") + "</ul></details>";
          }).join("") + "</section>";
      }
      return '<section class="act-group"><h2>' + k[1] + '<span class="n">' + items.length + "</span></h2>" + items.map(function (a) {
        var p = a.posting_id && byId[a.posting_id];
        var badge = p ? deadlineBadge(p) : (a.urgency === "high" ? '<span class="badge closed">Urgent</span>' : "");
        var url = safeUrl(a.link);
        return '<div class="act' + (p ? " click" : " plain") + '"' + (p ? ' data-open="' + esc(p.id) + '" tabindex="0"' : "") + ">" +
          (p ? logo(p.domain, p.firm, "sm") : "") + "<div>" + (badge || '<span class="badge">To do</span>') + '</div><div><div class="t">' + esc(a.title) +
          '</div><div class="d">' + esc(a.detail) + (a.file ? " · " + esc(a.file) : "") + "</div></div><div>" +
          (url ? '<a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-stop>Open ↗</a>' : "") + "</div></div>";
      }).join("") + "</section>";
    }).join("");
    main.innerHTML = '<div class="view-head"><h1>Needs me</h1><p>Only things you can clear. Most urgent first.</p></div>' + fresh() +
      '<div class="actions">' + (body || '<p class="empty">Nothing waiting on you.</p>') + "</div>";
    if (anim) enter(".act", false);
  }

  /* ---------- OUTREACH PIPELINE ---------- */
  function viewOutreach(anim) {
    var O = D.outreach || [];
    var replied = P.filter(function (p) { return p.outreach_status === "replied"; });
    var cols = [["pending", "Pending approval"], ["approved", "Approved"], ["sent", "Sent"], ["replied", "Replied"]];
    main.innerHTML = '<div class="view-head"><h1>Drafts pipeline</h1><p>Pending → approved → sent. Nothing moves without you.</p></div>' +
      '<p class="note">This board is read-only on purpose. A draft leaves <b>Pending</b> only when you approve that exact email, by name, in Claude Code. ' +
      "Claude drafts; you send. Follow-ups are new drafts and start back in Pending.</p>" +
      '<div class="kanban">' + cols.map(function (c) {
        var items = c[0] === "replied" ? replied.map(function (p) { return { firm: p.firm, to: "", subject: p.role, domain: p.domain }; })
          : O.filter(function (o) { return o.stage === c[0]; });
        return '<section class="col"><h2><span class="stage"><i></i>' + c[1] + "</span><span>" + items.length + "</span></h2>" +
          (items.length ? items.map(function (o) {
            return '<article class="card"><div class="head">' + logo(o.domain, o.firm, "sm") + '<div class="who"><div class="firm">' + esc(o.firm) +
              '</div><div class="role">' + esc(o.to) + "</div></div></div>" + (o.subject ? '<div class="facts"><span>' + esc(o.subject) + "</span></div>" : "") + "</article>";
          }).join("") : '<p class="empty">' + (c[0] === "pending" ? "No drafts yet. Drafting is Phase 2." : "Empty") + "</p>") + "</section>";
      }).join("") + "</div>";
    if (anim) enter(".col", false);
  }

  /* ---------- drawer ---------- */
  var drawer = document.getElementById("drawer"), scrim = document.getElementById("scrim"), lastFocus = null;
  function kv(rows) {
    return '<dl class="kv">' + rows.filter(function (r) { return r[1]; }).map(function (r) {
      return "<dt>" + esc(r[0]) + "</dt><dd>" + (r[2] ? r[1] : esc(r[1])) + "</dd>";
    }).join("") + "</dl>";
  }
  function openDrawer(html) {
    lastFocus = document.activeElement;
    drawer.innerHTML = html;
    drawer.hidden = false; scrim.hidden = false;
    if (animOK) {
      MO.animate(drawer, { x: ["100%", "0%"] }, { type: "spring", bounce: 0, duration: 0.38 });
      MO.animate(scrim, { opacity: [0, 1] }, { duration: 0.2 });
    }
    var x = drawer.querySelector(".x"); if (x) x.focus();
  }
  function closeDrawer() {
    if (drawer.hidden) return;
    var done = function () { drawer.hidden = true; scrim.hidden = true; drawer.innerHTML = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); };
    if (animOK) {
      MO.animate(scrim, { opacity: 0 }, { duration: 0.18 });
      MO.animate(drawer, { x: "100%" }, { duration: 0.22, ease: [0.4, 0, 1, 1] }).then(done);
    } else done();
  }
  function postingDrawer(p) {
    var url = safeUrl(p.link);
    var rows = [
      ["Deadline", p.deadline && p.deadline !== "Unknown" ? p.deadline : "Unconfirmed"], ["Window", p.window_label],
      ["Location", p.location], ["Term", p.target_term], ["Pay", lab("compensation", p.compensation)], ["Mode", lab("work_mode", p.work_mode)],
      ["Role tier", lab("role_tier", p.role_tier)], ["Firm tier", lab("firm_tier", p.firm_tier)],
      ["Eligibility", lab("eligibility_class", p.eligibility_class)], ["Source", p.source], ["Stage", p.stage],
      ["Fit", fitMeter(p), true], ["First seen", p.first_seen],
    ];
    if (!PUB) rows.push(["Work basis", lab("work_basis", p.work_basis)]);
    openDrawer('<div class="dh">' + logo(p.domain, p.firm, "lg") + '<div><h2 id="drawer-title">' + esc(p.firm) + "</h2><p>" + esc(p.role) +
      '</p></div><button type="button" class="x" aria-label="Close">×</button></div><div class="db">' +
      '<div class="badges">' + deadlineBadge(p) + badges(p) + "</div>" +
      (url ? '<div><a class="btn primary" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">View posting ↗</a></div>' : "") +
      kv(rows) +
      (!PUB && p.notes ? "<div><h3>Notes</h3><p class=\"prose\">" + esc(p.notes) + "</p></div>" : "") +
      (!PUB && p.checks && p.checks.length ? "<div><h3>To verify</h3><ul>" + p.checks.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></div>" : "") +
      "</div>");
  }
  function firmDrawer(f) {
    var posts = f.postings.map(function (id) { return byId[id]; }).filter(Boolean);
    openDrawer('<div class="dh">' + logo(f.domain, f.name, "lg") + '<div><h2 id="drawer-title">' + esc(f.name) + "</h2><p>" +
      esc("Tier " + f.tier + " — " + f.tier_name + (f.group ? " · " + f.group : "")) +
      '</p></div><button type="button" class="x" aria-label="Close">×</button></div><div class="db">' +
      kv([["Access", (f.access == null ? "?" : f.access) + " / 5"], ["Cold email", f.cold_email || "—"], ["Public board", f.board || "None found"],
          ["Early program", f.early_program]]) +
      (f.note ? '<div><h3>Research</h3><p class="prose">' + esc(f.note) + "</p></div>" : "") +
      (posts.length ? "<div><h3>Live postings</h3>" + posts.map(function (p) {
        return '<div class="act click" data-open="' + esc(p.id) + '" tabindex="0" style="grid-template-columns:auto 1fr auto">' +
          "<div>" + (deadlineBadge(p) || '<span class="badge">Open</span>') + '</div><div><div class="t">' + esc(p.role) +
          '</div><div class="d">' + esc(p.location) + '</div></div><div class="fit"><b>' + p.fit_score + "</b></div></div>";
      }).join("") + "</div>" : "") + "</div>");
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-stop]")) return;
    if (e.target === scrim || e.target.closest(".x")) { closeDrawer(); return; }
    var o = e.target.closest("[data-open]");
    if (o && byId[o.getAttribute("data-open")]) { postingDrawer(byId[o.getAttribute("data-open")]); return; }
    var f = e.target.closest("[data-firm]");
    if (f && firmByKey[f.getAttribute("data-firm")]) firmDrawer(firmByKey[f.getAttribute("data-firm")]);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeDrawer(); return; }
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag)) {
      e.preventDefault();
      if ((location.hash || "#board") !== "#board") location.hash = "#board";
      setTimeout(function () { var q = document.getElementById("q"); if (q) q.focus(); }, 0);
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && /ARTICLE|DIV|TR/.test(tag) && document.activeElement.matches("[data-open],[data-firm]")) {
      e.preventDefault(); document.activeElement.click();
    }
  });

  /* ---------- router ---------- */
  var VIEWS = { board: viewBoard, timeline: viewTimeline, targets: viewTargets, needs: viewNeeds, outreach: viewOutreach };
  if (PUB) {
    document.querySelectorAll("[data-private]").forEach(function (el) { el.hidden = true; });
    delete VIEWS.targets; delete VIEWS.needs; delete VIEWS.outreach;
  }
  function counts() {
    var set = function (k, v, hot) { var el = document.querySelector('[data-count="' + k + '"]'); if (el) { el.textContent = v; if (hot) el.classList.add("hot"); } };
    set("board", P.length);
    set("timeline", P.filter(function (p) { return p.window === "open"; }).length + " open");
    set("targets", FIRMS.filter(function (f) { return f.cold_email === "yes" || f.cold_email === "maybe" || f.tier === "D"; }).length);
    set("outreach", (D.outreach || []).filter(function (o) { return o.stage === "pending"; }).length);
    var urgent = P.some(function (p) { return !p.hard_bar && isLiveSoon(p, 3); });
    set("needs", (D.actions || []).filter(function (a) { return a.kind !== "verify"; }).length, urgent);
  }
  function route() {
    closeDrawer();
    var v = (location.hash || "#board").slice(1);
    if (!VIEWS[v]) v = "board";
    document.querySelectorAll(".nav a[data-view]").forEach(function (a) {
      a.getAttribute("data-view") === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    VIEWS[v](true);
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById("theme");
  function applyTheme(t) {
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
    themeBtn.textContent = "Theme: " + (t || "auto");
  }
  applyTheme(store("ift-theme"));
  themeBtn.addEventListener("click", function () {
    var next = { "": "light", light: "dark", dark: "" }[store("ift-theme") || ""];
    store("ift-theme", next); applyTheme(next);
  });

  counts();
  window.addEventListener("hashchange", route);
  route();
})();
