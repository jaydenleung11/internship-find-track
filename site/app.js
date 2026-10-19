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

  /* ---------- live dates ---------- */
  // build.py computes days_remaining when it runs. Recompute against today so countdowns,
  // alerts and the calendar stay right on days when nothing triggers a rebuild.
  var TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  function isoDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim());
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function dayDiff(d) { return Math.round((d - TODAY) / 864e5); }
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  P.forEach(function (p) {
    var d = isoDay(p.deadline);
    if (!d) return;
    p.days_remaining = dayDiff(d);
    if (p.days_remaining < 0) { p.window = "closed"; p.window_label = "Closed"; }
  });
  M.due_7 = P.filter(function (p) { return !p.hard_bar && p.days_remaining != null && p.days_remaining >= 0 && p.days_remaining <= 7; }).length;
  // Stages where a deadline no longer needs chasing. Mirrors DONE_STAGES in build.py and notify.py.
  var DONE = { Applied: 1, Interview: 1, Offer: 1, Rejected: 1, "Not Eligible": 1 };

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
  function storeSet(k) { try { return JSON.parse(store(k) || "{}") || {}; } catch (e) { return {}; } }
  function saveSet(k, o) { store(k, JSON.stringify(o)); }
  function fmtDate(d, opts) { return d.toLocaleDateString(undefined, opts || { weekday: "short", month: "short", day: "numeric" }); }
  var BELL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  var LENS = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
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
      '<span class="seg" data-seg="layout" role="group" aria-label="Layout"><button type="button" data-layout="cards" aria-pressed="' + (state.layout === "cards") +
      '">Cards</button><button type="button" data-layout="list" aria-pressed="' + (state.layout === "list") + '">List</button></span></div>' +
      '<p class="limits">' + plural(P.length, "posting") + " tracked · showing " + rows.length + " · " +
      plural(Object.keys(firms).length, "firm") + " · " + M.new_this_week + " added this week</p>" +
      (body || '<p class="empty">Nothing matches these filters.</p>') + "</div></div>";

    countUp(main);
    segPills();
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

  /* ---------- LINKEDIN POSTINGS ---------- */
  // Every tracker row that came from a LinkedIn job alert, newest batch first, each linked to its posting.
  var lstate = { f: "all" };
  var LI_FILTERS = [
    ["all", "All", function () { return true; }],
    ["nyc", "New York", function (p) { return p.location_tier === "tier1_nyc"; }],
    ["toronto", "Toronto", function (p) { return p.location_tier === "tier1_toronto"; }],
    ["trading", "Sales & trading", function (p) { return p.role_tier === "s_and_t"; }],
    ["week", "Added this week", function (p) { return p.new_this_week; }],
  ];
  function viewLinkedIn(anim) {
    var all = P.filter(function (p) { return p.source === "LinkedIn" && !p.hard_bar; });
    var test = (LI_FILTERS.filter(function (f) { return f[0] === lstate.f; })[0] || LI_FILTERS[0])[2];
    var rows = all.filter(test);
    var byDate = {};
    rows.forEach(function (p) { (byDate[p.first_seen] = byDate[p.first_seen] || []).push(p); });
    var dates = Object.keys(byDate).sort().reverse();
    var body = dates.map(function (d) {
      var g = byDate[d].sort(function (a, b) { return b.fit_score - a.fit_score; });
      var dt = isoDay(d);
      return '<section class="group"><h2>Logged ' + esc(dt ? fmtDate(dt, { weekday: "short", month: "short", day: "numeric" }) : d) +
        '<span class="n">' + g.length + '</span></h2><div class="cards">' +
        g.map(function (p) { return card(p).replace("View posting ↗", "Open on LinkedIn ↗"); }).join("") + "</div></section>";
    }).join("");
    var linked = all.filter(function (p) { return p.link; }).length;
    main.innerHTML = '<div class="view-head"><h1>LinkedIn postings</h1><p>Roles logged from your LinkedIn job alerts, newest first. Each card links to the posting.</p></div>' +
      fresh() + '<div class="toolbar"><div class="chips">' + LI_FILTERS.map(function (f) {
        var n = all.filter(f[2]).length;
        return '<button type="button" class="chip" data-li="' + f[0] + '" aria-pressed="' + (lstate.f === f[0]) + '">' + esc(f[1]) +
          '<span class="n">' + n + "</span></button>";
      }).join("") + "</div></div>" +
      '<p class="limits">' + plural(all.length, "LinkedIn posting") + " · " + linked + " with a link · showing " + rows.length +
      ". Alerts rarely state a deadline or class year, so check each posting before applying.</p>" +
      (body || '<p class="empty">No LinkedIn postings match.</p>');
    if (anim) enter(".card", anim === "fast");
    main.querySelectorAll("[data-li]").forEach(function (el) {
      el.addEventListener("click", function () { lstate.f = el.getAttribute("data-li"); viewLinkedIn("fast"); });
    });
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

  /* ---------- priority ---------- */
  // Calendar colour coding. High: a strong match (fit 75+) or a program stated open to his
  // cohort, since those are the ones that cannot be missed. Medium: fit 60-74. Low: the rest.
  var PRI_LABEL = { high: "High", med: "Medium", low: "Low" };
  var PRI_RANK = { high: 0, med: 1, low: 2 };
  function priority(p) {
    if (p.fit_score >= 75 || p.eligibility_class === "freshman_eligible") return "high";
    return p.fit_score >= 60 ? "med" : "low";
  }
  function dueText(p) {
    var d = p.days_remaining;
    return d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : "Due in " + d + " days";
  }

  /* ---------- alerts: 1 month and 1 week out ---------- */
  function milestones() {
    return P.filter(function (p) {
      return !p.hard_bar && !DONE[p.stage] && isoDay(p.deadline) && p.days_remaining >= 0 && p.days_remaining <= 30;
    }).sort(function (a, b) { return a.days_remaining - b.days_remaining || b.fit_score - a.fit_score; })
      .map(function (p) { var k = p.days_remaining <= 7 ? "week" : "month"; return { p: p, kind: k, key: p.id + "|" + k }; });
  }
  function unread() { var seen = storeSet("ift-seen"); return milestones().filter(function (m) { return !seen[m.key]; }); }
  function markSeen(keys) {
    var s = storeSet("ift-seen"), live = {};
    keys.forEach(function (k) { s[k] = 1; });
    milestones().forEach(function (m) { live[m.key] = 1; });
    for (var k in s) if (!live[k]) delete s[k]; // forget milestones that have passed
    saveSet("ift-seen", s);
    refreshBell();
  }
  function refreshBell() {
    var n = unread().length, el = document.getElementById("bell-n"), b = document.getElementById("bell");
    if (el) { el.textContent = n; el.hidden = !n; }
    if (b) b.setAttribute("aria-label", "Alerts" + (n ? ", " + n + " unread" : ""));
  }
  function deskState() {
    if (!("Notification" in window)) return "unsupported";
    if (!window.isSecureContext) return "insecure";
    if (Notification.permission === "denied") return "denied";
    return Notification.permission === "granted" && store("ift-desk") === "on" ? "on" : "off";
  }
  function alertRow(m, seen) {
    var p = m.p;
    return '<div class="alert' + (seen[m.key] ? "" : " unread") + '" data-alert="' + esc(m.key) + '" data-open="' + esc(p.id) + '" tabindex="0">' +
      logo(p.domain, p.firm, "sm") + '<div class="t"><b>' + esc(p.firm) + "</b><span>" + esc(p.role) + "</span></div>" +
      '<div class="r">' + deadlineBadge(p) + '<span class="dim">' + esc(fmtDate(isoDay(p.deadline))) + "</span></div></div>";
  }
  function alertsDrawer() {
    var ms = milestones(), seen = storeSet("ift-seen");
    function sec(kind, title, none) {
      var g = ms.filter(function (m) { return m.kind === kind; });
      return '<div class="alert-sec"><h3>' + title + " · " + g.length + "</h3>" +
        (g.length ? g.map(function (m) { return alertRow(m, seen); }).join("") : '<p class="empty">' + none + "</p>") + "</div>";
    }
    var desk = {
      on: '<button type="button" class="btn" data-act="desk-off">Desktop alerts on · turn off</button>',
      off: '<button type="button" class="btn" data-act="desk-on">Turn on desktop alerts</button>',
      denied: '<span class="dim">Desktop alerts are blocked in this browser\'s site settings.</span>',
      insecure: '<span class="dim">Desktop alerts need the local server or the hosted site, not the file opened from disk.</span>',
      unsupported: '<span class="dim">This browser has no desktop notifications.</span>',
    }[deskState()];
    openDrawer('<div class="dh"><span class="logo lg bell-tile" aria-hidden="true">' + BELL + '</span><div><h2 id="drawer-title">Alerts</h2>' +
      "<p>Deadlines one month and one week out.</p></div>" +
      '<button type="button" class="x" aria-label="Close">×</button></div><div class="db">' +
      '<div class="alert-tools">' + (unread().length ? '<button type="button" class="btn primary" data-act="mark-read">Mark all read</button>' : "") +
      desk + '<a class="btn" href="deadlines.ics" download="internship-deadlines.ics" data-stop>Add all to my calendar (.ics)</a></div>' +
      sec("week", "Due within a week", "Nothing due in the next 7 days.") +
      sec("month", "Due within a month", "Nothing else due in the next 30 days.") +
      '<p class="note">Alerts here and on the desktop appear only while the dashboard is open. For reminders when it is closed, import the .ics ' +
      "file into your calendar: every deadline carries reminders 30 and 7 days before. The daily scan also sends a push notification " +
      "when a deadline crosses either mark.</p></div>");
  }
  function deskFire() {
    if (deskState() !== "on") return;
    var sent = storeSet("ift-desk-sent"), fresh = unread().filter(function (m) { return !sent[m.key]; });
    if (!fresh.length) return;
    var show = fresh.length > 3 ? fresh.slice(0, 2) : fresh;
    show.forEach(function (m) {
      try {
        var n = new Notification(dueText(m.p) + " · " + m.p.firm, { body: m.p.role, tag: m.key });
        n.onclick = function () { window.focus(); markSeen([m.key]); postingDrawer(m.p); n.close(); };
      } catch (e) { /* some browsers only allow notifications from a service worker */ }
    });
    if (fresh.length > show.length) {
      try {
        var more = new Notification(plural(fresh.length - show.length, "more deadline") + " coming up", { body: "Open Alerts in the dashboard to see them all.", tag: "ift-more" });
        more.onclick = function () { window.focus(); alertsDrawer(); more.close(); };
      } catch (e) { /* as above */ }
    }
    fresh.forEach(function (m) { sent[m.key] = 1; });
    saveSet("ift-desk-sent", sent);
  }

  /* ---------- toasts ---------- */
  var toastBox = document.createElement("div");
  toastBox.className = "toasts";
  toastBox.setAttribute("role", "region");
  toastBox.setAttribute("aria-label", "Deadline alerts");
  toastBox.setAttribute("aria-live", "polite");
  document.body.appendChild(toastBox);
  function toast(html, onOpen) {
    var t = document.createElement("div"), timer = null, gone = false;
    t.className = "toast";
    t.innerHTML = '<div class="tb">' + html + '</div><button type="button" class="tx" aria-label="Dismiss">×</button>';
    toastBox.appendChild(t);
    function close() {
      if (gone) return;
      gone = true; clearTimeout(timer);
      var done = function () { t.remove(); };
      if (animOK) MO.animate(t, { opacity: 0, x: 28 }, { duration: 0.2, ease: [0.4, 0, 1, 1] }).then(done); else done();
    }
    function arm() { clearTimeout(timer); timer = setTimeout(close, 9000); }
    t.addEventListener("mouseenter", function () { clearTimeout(timer); });
    t.addEventListener("mouseleave", arm);
    t.addEventListener("click", function (e) { if (!e.target.closest(".tx") && onOpen) onOpen(); close(); });
    if (animOK) MO.animate(t, { opacity: [0, 1], y: [-12, 0], scale: [0.96, 1] }, { type: "spring", bounce: 0.25, duration: 0.5 });
    arm();
  }
  function toastsOnLoad() {
    var done = storeSet("ift-toasted"), fresh = unread().filter(function (m) { return !done[m.key]; });
    if (!fresh.length) return;
    var show = fresh.slice(0, fresh.length > 3 ? 2 : 3);
    show.forEach(function (m, i) {
      setTimeout(function () {
        toast(logo(m.p.domain, m.p.firm, "sm") + '<div><b class="' + (m.kind === "week" ? "soon" : "") + '">' + esc(dueText(m.p)) + "</b> · " + esc(m.p.firm) +
          "<span>" + esc(m.p.role) + "</span></div>", function () { markSeen([m.key]); postingDrawer(m.p); });
      }, 600 + i * 200);
    });
    if (fresh.length > show.length) {
      setTimeout(function () {
        toast('<span class="logo sm bell-tile" aria-hidden="true">' + BELL + "</span><div><b>" + plural(fresh.length - show.length, "more deadline") +
          " coming up</b><span>Open Alerts to see them all</span></div>", alertsDrawer);
      }, 600 + show.length * 200);
    }
    fresh.forEach(function (m) { done[m.key] = 1; });
    saveSet("ift-toasted", done);
  }

  /* ---------- sliding segmented control (pattern from KokonutUI's smooth-tab) ---------- */
  var segPos = {};
  function segPills() {
    main.querySelectorAll(".seg[data-seg]").forEach(function (seg) {
      var on = seg.querySelector('button[aria-pressed="true"]');
      if (!on) return;
      var pill = seg.querySelector(".seg-pill");
      if (!pill) { pill = document.createElement("i"); pill.className = "seg-pill"; pill.setAttribute("aria-hidden", "true"); seg.insertBefore(pill, seg.firstChild); }
      var id = seg.getAttribute("data-seg"), to = { x: on.offsetLeft, w: on.offsetWidth }, from = segPos[id] || to;
      pill.style.transition = "none";
      pill.style.transform = "translateX(" + from.x + "px)"; pill.style.width = from.w + "px";
      void pill.offsetWidth; // commit the old position so the move below animates
      pill.style.transition = "";
      pill.style.transform = "translateX(" + to.x + "px)"; pill.style.width = to.w + "px";
      segPos[id] = to;
    });
  }

  /* ---------- CALENDAR ---------- */
  // In the last few days of a month the useful dates are mostly next month, so open there.
  var calStart = new Date(TODAY.getFullYear(), TODAY.getMonth() + (new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 0).getDate() - TODAY.getDate() < 6 ? 1 : 0), 1);
  var cal = { y: calStart.getFullYear(), m: calStart.getMonth(), mode: store("ift-cal") === "agenda" ? "agenda" : "month",
              pri: { high: true, med: true, low: true }, opens: true };
  function calEvents(all) {
    var ev = [];
    P.forEach(function (p) {
      var pr = priority(p);
      if (p.hard_bar || (!all && !cal.pri[pr])) return;
      var d = isoDay(p.deadline), o = isoDay(p.opens);
      if (d) ev.push({ d: d, key: ymd(d), type: "due", p: p, pri: pr });
      if (o && (all || cal.opens)) ev.push({ d: o, key: ymd(o), type: "opens", p: p, pri: pr });
    });
    return ev.sort(function (a, b) {
      return a.d - b.d || (a.type === b.type ? 0 : a.type === "due" ? -1 : 1) || PRI_RANK[a.pri] - PRI_RANK[b.pri] || b.p.fit_score - a.p.fit_score;
    });
  }
  function isUrgent(e) { return e.type === "due" && e.p.days_remaining != null && e.p.days_remaining >= 0 && e.p.days_remaining <= 7; }
  function pill(e) {
    return '<button type="button" class="ev pri-' + e.pri + (e.type === "opens" ? " opens" : "") + (isUrgent(e) ? " urgent" : "") +
      (dayDiff(e.d) < 0 ? " past" : "") + '" data-open="' + esc(e.p.id) + '" title="' +
      esc((e.type === "opens" ? "Opens: " : "Due: ") + e.p.firm + " — " + e.p.role + " · " + PRI_LABEL[e.pri] + " priority") + '"><i></i>' +
      (e.type === "opens" ? "Opens · " : "") + esc(e.p.firm) + "</button>";
  }
  function byDay(ev, dueOnly) {
    var o = {};
    ev.forEach(function (e) { if (!dueOnly || e.type === "due") (o[e.key] = o[e.key] || []).push(e); });
    return o;
  }

  // Deadline load over the next 26 weeks: a heatmap in the manner of bklit-ui's, built in plain HTML.
  var WEIGHT = { high: 3, med: 2, low: 1 };
  function heatmap(ev) {
    var start = new Date(TODAY); start.setDate(start.getDate() - start.getDay());
    var days = byDay(ev, true), cells = "", labels = "", today = ymd(TODAY), marks = [], lastM = -1;
    ["", "Mon", "", "Wed", "", "Fri", ""].forEach(function (t, r) {
      labels += '<span class="hl" style="grid-column:1;grid-row:' + (r + 2) + '">' + t + "</span>";
    });
    for (var c = 0; c < 26; c++) {
      var s = new Date(start); s.setDate(start.getDate() + c * 7);
      if (s.getMonth() !== lastM) { marks.push({ w: c, d: s }); lastM = s.getMonth(); }
    }
    // A month label needs three columns of room; drop one that the next label would overlap.
    marks.filter(function (m, i) { return (!marks[i + 1] || marks[i + 1].w - m.w >= 3) && m.w < 24; }).forEach(function (m) {
      labels += '<span class="hm" style="grid-column:' + (m.w + 2) + ' / span 3;grid-row:1">' + esc(fmtDate(m.d, { month: "short" })) + "</span>";
    });
    for (var w = 0; w < 26; w++) {
      for (var r = 0; r < 7; r++) {
        var d = new Date(start); d.setDate(start.getDate() + w * 7 + r);
        var k = ymd(d), list = days[k] || [], score = 0;
        list.forEach(function (e) { score += WEIGHT[e.pri]; });
        var lvl = !score ? 0 : score <= 1 ? 1 : score <= 3 ? 2 : score <= 5 ? 3 : 4;
        var tip = fmtDate(d, { weekday: "short", month: "short", day: "numeric" }) + " — " +
          (list.length ? plural(list.length, "deadline") + ": " + list.map(function (e) { return e.p.firm; }).join(", ") : "no deadlines");
        cells += '<button type="button" class="hc l' + lvl + (dayDiff(d) < 0 ? " pre" : "") + (k === today ? " now" : "") +
          '" style="grid-column:' + (w + 2) + ";grid-row:" + (r + 2) + '" data-day="' + k + '" data-tip="' + esc(tip) + '" aria-label="' + esc(tip) + '"' +
          (list.length ? "" : ' tabindex="-1"') + "></button>";
      }
    }
    return '<div class="heat-scroll"><div class="heat">' + labels + cells + "</div></div>" +
      '<div class="heat-legend"><span>Less</span><i class="hc l0"></i><i class="hc l1"></i><i class="hc l2"></i><i class="hc l3"></i><i class="hc l4"></i><span>More</span>' +
      '<span class="heat-note">Shade weighs each deadline by priority. Click a day to see it.</span></div>';
  }
  function monthGrid(ev) {
    var first = new Date(cal.y, cal.m, 1), start = new Date(first); start.setDate(1 - first.getDay());
    var dim = new Date(cal.y, cal.m + 1, 0).getDate(), weeks = Math.ceil((first.getDay() + dim) / 7);
    var days = byDay(ev), today = ymd(TODAY), html = "";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(function (w) { html += '<div class="wd">' + w + "</div>"; });
    for (var i = 0; i < weeks * 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var k = ymd(d), list = days[k] || [];
      html += '<div class="day' + (d.getMonth() !== cal.m ? " out" : "") + (k === today ? " today" : "") + (dayDiff(d) < 0 ? " past" : "") +
        (list.some(isUrgent) ? " hot" : "") + '"><button type="button" class="dn" data-day="' + k + '" aria-label="' +
        esc(fmtDate(d, { weekday: "long", month: "long", day: "numeric" }) + (list.length ? ", " + plural(list.length, "item") : "")) + '">' + d.getDate() + "</button>" +
        list.slice(0, 3).map(pill).join("") +
        (list.length > 3 ? '<button type="button" class="more-ev" data-day="' + k + '">+' + (list.length - 3) + " more</button>" : "") + "</div>";
    }
    return '<div class="mgrid" id="mgrid">' + html + "</div>";
  }
  function agendaRow(e) {
    return '<div class="arow" data-open="' + esc(e.p.id) + '" tabindex="0"><div class="dateblk"><b>' + e.d.getDate() + "</b><span>" +
      esc(fmtDate(e.d, { weekday: "short" })) + '</span></div><i class="pri-dot pri-' + e.pri + '" title="' + PRI_LABEL[e.pri] + ' priority"></i>' +
      logo(e.p.domain, e.p.firm, "sm") + '<div class="t"><b>' + esc(e.p.firm) + "</b><span>" + esc(e.p.role) + '</span></div><div class="r">' +
      (e.type === "due" ? deadlineBadge(e.p) : '<span class="badge accent">Opens</span>') + '<span class="dim">' + e.p.fit_score + " fit</span></div></div>";
  }
  function agenda(ev) {
    var up = ev.filter(function (e) { return dayDiff(e.d) >= 0; });
    if (!up.length) return '<p class="empty">Nothing dated ahead with these filters.</p>';
    var weekStart = function (d) { var s = new Date(d); s.setDate(d.getDate() - d.getDay()); return s; };
    var thisWeek = weekStart(TODAY), groups = [], last = null;
    up.forEach(function (e) {
      var ws = weekStart(e.d), wk = Math.round((ws - thisWeek) / 6048e5), key = ymd(ws);
      if (!last || last.key !== key) {
        last = { key: key, label: wk === 0 ? "This week" : wk === 1 ? "Next week" : "Week of " + fmtDate(ws, { month: "short", day: "numeric" }), items: [] };
        groups.push(last);
      }
      last.items.push(e);
    });
    return groups.map(function (g) {
      return '<section class="ag"><h2>' + esc(g.label) + '<span class="n">' + g.items.length + "</span></h2>" + g.items.map(agendaRow).join("") + "</section>";
    }).join("");
  }
  function dayDrawer(key) {
    var d = isoDay(key), list = byDay(calEvents(true))[key] || [];
    openDrawer('<div class="dh"><span class="logo lg date-tile" aria-hidden="true"><b>' + d.getDate() + "</b><small>" + esc(fmtDate(d, { month: "short" })) +
      '</small></span><div><h2 id="drawer-title">' + esc(fmtDate(d, { weekday: "long", month: "long", day: "numeric", year: "numeric" })) + "</h2><p>" +
      (list.length ? plural(list.length, "item") : "Nothing dated this day") + '</p></div><button type="button" class="x" aria-label="Close">×</button></div>' +
      '<div class="db">' + (list.length ? '<div class="agenda">' + list.map(agendaRow).join("") + "</div>" : '<p class="empty">No deadlines or opening dates.</p>') + "</div>");
  }

  function viewCalendar(anim, dir) {
    var ev = calEvents(), all = calEvents(true);
    var label = new Date(cal.y, cal.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
    var month30 = all.filter(function (e) { return e.type === "due" && e.p.days_remaining >= 0 && e.p.days_remaining <= 30; }).length;
    var undated = P.filter(function (p) { return !p.hard_bar && !isoDay(p.deadline) && !isoDay(p.opens); }).length;
    var counts = { high: 0, med: 0, low: 0 };
    all.forEach(function (e) { if (e.type === "due" && dayDiff(e.d) >= 0) counts[e.pri]++; });
    function priChip(k) {
      return '<button type="button" class="chip pri-chip pri-' + k + '" data-pri="' + k + '" aria-pressed="' + cal.pri[k] + '"><i></i>' + PRI_LABEL[k] +
        '<span class="n">' + counts[k] + "</span></button>";
    }
    main.innerHTML = '<div class="view-head"><h1>Calendar</h1><p>Every confirmed deadline and opening date, coloured by priority.</p></div>' + fresh() +
      '<section class="heat-wrap"><div class="strip-head"><h2>Deadline load</h2><span>Next 26 weeks · ' + plural(month30, "deadline") +
      " in the next 30 days</span></div>" + heatmap(all) + "</section>" +
      '<div class="toolbar cal-bar">' +
      '<span class="seg" data-seg="cal-mode" role="group" aria-label="Calendar layout"><button type="button" data-cal-mode="month" aria-pressed="' +
      (cal.mode === "month") + '">Month</button><button type="button" data-cal-mode="agenda" aria-pressed="' + (cal.mode === "agenda") + '">Agenda</button></span>' +
      (cal.mode === "month" ? '<span class="month-nav"><button type="button" class="btn icon" data-cal-step="-1" aria-label="Previous month">‹</button>' +
        '<b class="month-label">' + esc(label) + '</b><button type="button" class="btn icon" data-cal-step="1" aria-label="Next month">›</button>' +
        '<button type="button" class="btn" data-cal-step="0">Today</button></span>' : "") +
      '<span class="chips">' + priChip("high") + priChip("med") + priChip("low") +
      '<button type="button" class="chip" data-opens aria-pressed="' + cal.opens + '">Opening dates</button></span>' +
      '<a class="btn ics" href="deadlines.ics" download="internship-deadlines.ics">Add to my calendar (.ics)</a></div>' +
      '<p class="limits"><b>High</b> = fit 75+ or open to your class year · <b>Medium</b> = fit 60–74 · <b>Low</b> = below 60. ' +
      "An amber ring means due within 7 days; a dashed outline is an opening date." +
      (undated ? " " + plural(undated, "program") + ' with no confirmed dates sit in the <a href="#timeline">Program timeline</a>.' : "") + "</p>" +
      (cal.mode === "month" ? monthGrid(ev) : '<div class="agenda">' + agenda(ev) + "</div>");

    segPills();
    if (anim) { enter(".heat-wrap", false); enter(cal.mode === "month" ? ".day" : ".arow", anim === "fast"); }
    if (animOK) {
      var cellsIn = main.querySelectorAll(".heat .hc");
      if (anim === true) MO.animate(cellsIn, { opacity: [0, 1], scale: [0.6, 1] }, { duration: 0.3, delay: MO.stagger(0.003), ease: [0.2, 0.7, 0.2, 1] });
      if (dir) MO.animate("#mgrid", { opacity: [0, 1], x: [dir * 28, 0] }, { duration: 0.4, ease: [0.32, 0.72, 0, 1] });
    }

    main.querySelectorAll("[data-cal-mode]").forEach(function (b) {
      b.addEventListener("click", function () { cal.mode = b.getAttribute("data-cal-mode"); store("ift-cal", cal.mode); viewCalendar("fast"); });
    });
    main.querySelectorAll("[data-cal-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = +b.getAttribute("data-cal-step");
        if (!s) { cal.y = TODAY.getFullYear(); cal.m = TODAY.getMonth(); } else { var n = new Date(cal.y, cal.m + s, 1); cal.y = n.getFullYear(); cal.m = n.getMonth(); }
        viewCalendar(false, s || 0);
      });
    });
    main.querySelectorAll("[data-pri]").forEach(function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-pri"); cal.pri[k] = !cal.pri[k]; viewCalendar(false); });
    });
    var ob = main.querySelector("[data-opens]");
    if (ob) ob.addEventListener("click", function () { cal.opens = !cal.opens; viewCalendar(false); });
    heatTips();
  }
  // One floating tooltip for the heatmap, positioned on the hovered or focused cell.
  var tipEl = null;
  function heatTips() {
    var heat = main.querySelector(".heat");
    if (!heat) return;
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "tip"; tipEl.setAttribute("role", "tooltip"); document.body.appendChild(tipEl); }
    function show(e) {
      var c = e.target.closest(".hc"); if (!c) return;
      var r = c.getBoundingClientRect();
      tipEl.textContent = c.getAttribute("data-tip");
      tipEl.style.display = "block";
      var w = tipEl.offsetWidth;
      tipEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
      tipEl.style.top = (r.top - tipEl.offsetHeight - 8) + "px";
    }
    function hide() { tipEl.style.display = "none"; }
    heat.addEventListener("mouseover", show);
    heat.addEventListener("focusin", show);
    heat.addEventListener("mouseleave", hide);
    heat.addEventListener("focusout", hide);
  }

  /* ---------- command palette (pattern from KokonutUI's action-search-bar) ---------- */
  var pal = null, palSel = 0, palItems = [];
  function palCommands() {
    var c = [];
    [["board", "Board"], ["linkedin", "LinkedIn postings"], ["calendar", "Calendar"], ["timeline", "Program timeline"], ["targets", "Cold email targets"],
     ["outreach", "Drafts pipeline"], ["needs", "Needs me"]].forEach(function (v) {
      if (VIEWS[v[0]]) c.push({ group: "Go to", label: v[1], run: function () { location.hash = "#" + v[0]; } });
    });
    var u = unread().length;
    c.push({ group: "Actions", label: "Open alerts", hint: u ? u + " unread" : "", run: alertsDrawer });
    c.push({ group: "Actions", label: "Add all deadlines to my calendar (.ics)", run: function () {
      var a = document.createElement("a"); a.href = "deadlines.ics"; a.download = "internship-deadlines.ics"; document.body.appendChild(a); a.click(); a.remove();
    } });
    c.push({ group: "Actions", label: "Switch theme", run: function () { themeBtn.click(); } });
    return c;
  }
  function palPosting(p) {
    return { group: "", label: p.firm, sub: p.role, p: p, run: function () { postingDrawer(p); } };
  }
  function palFilter(q) {
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    var hit = function (s) { s = s.toLowerCase(); return toks.every(function (t) { return s.indexOf(t) >= 0; }); };
    var cmds = palCommands().filter(function (c) { return !toks.length || hit(c.label); });
    var posts;
    if (toks.length) {
      posts = P.filter(function (p) { return hit(p.firm + " " + p.role + " " + (p.program || "") + " " + p.location); })
        .sort(function (a, b) { return (a.hard_bar ? 1 : 0) - (b.hard_bar ? 1 : 0) || b.fit_score - a.fit_score; }).slice(0, 8)
        .map(function (p) { var it = palPosting(p); it.group = "Postings"; return it; });
    } else {
      posts = P.filter(function (p) { return !p.hard_bar && p.days_remaining != null && p.days_remaining >= 0; })
        .sort(function (a, b) { return a.days_remaining - b.days_remaining; }).slice(0, 5)
        .map(function (p) { var it = palPosting(p); it.group = "Coming up"; return it; });
    }
    return toks.length ? posts.concat(cmds) : cmds.concat(posts);
  }
  function palRender() {
    var list = pal.querySelector(".pal-list"), q = pal.querySelector("input").value;
    var before = list.offsetHeight;
    palItems = palFilter(q);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    var html = "", group = null;
    palItems.forEach(function (it, i) {
      if (it.group !== group) { group = it.group; html += '<div class="pal-g">' + esc(group) + "</div>"; }
      html += '<div class="pal-item' + (i === palSel ? " on" : "") + '" role="option" id="pal-' + i + '" aria-selected="' + (i === palSel) + '" data-i="' + i + '">' +
        (it.p ? logo(it.p.domain, it.p.firm, "sm") : '<span class="pal-ico" aria-hidden="true">' + (group === "Go to" ? "→" : "⚡") + "</span>") +
        '<span class="pl"><b>' + esc(it.label) + "</b>" + (it.sub ? "<span>" + esc(it.sub) + "</span>" : "") + "</span>" +
        (it.p ? deadlineBadge(it.p) : it.hint ? '<span class="badge accent">' + esc(it.hint) + "</span>" : "") + "</div>";
    });
    list.innerHTML = html || '<p class="empty">No matches for “' + esc(q) + '”.</p>';
    pal.querySelector("input").setAttribute("aria-activedescendant", palItems.length ? "pal-" + palSel : "");
    if (animOK) {
      var after = list.scrollHeight > 380 ? 380 : list.scrollHeight;
      if (before && before !== after) MO.animate(list, { height: [before + "px", after + "px"] }, { duration: 0.22, ease: [0.32, 0.72, 0, 1] }).then(function () { list.style.height = ""; });
    }
  }
  function palMove(n) {
    if (!palItems.length) return;
    palSel = (palSel + n + palItems.length) % palItems.length;
    pal.querySelectorAll(".pal-item").forEach(function (el) {
      var on = +el.getAttribute("data-i") === palSel;
      el.classList.toggle("on", on); el.setAttribute("aria-selected", on);
      if (on) el.scrollIntoView({ block: "nearest" });
    });
    pal.querySelector("input").setAttribute("aria-activedescendant", "pal-" + palSel);
  }
  function palRun(i) { var it = palItems[i]; palClose(); if (it) it.run(); }
  function palOpen() {
    if (!pal) {
      pal = document.createElement("div");
      pal.className = "pal-wrap";
      pal.innerHTML = '<div class="pal-scrim" data-pal-close></div><div class="pal" role="dialog" aria-modal="true" aria-label="Jump to">' +
        '<div class="pal-in">' + LENS + '<input type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" ' +
        'placeholder="Jump to a firm, program, view or action" aria-label="Jump to"><kbd>Esc</kbd></div>' +
        '<div class="pal-list" id="pal-list" role="listbox"></div><div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span></div></div>';
      document.body.appendChild(pal);
      var input = pal.querySelector("input");
      input.addEventListener("input", function () { palSel = 0; palRender(); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); palMove(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); palMove(-1); }
        else if (e.key === "Enter") { e.preventDefault(); palRun(palSel); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); palClose(); }
      });
      pal.addEventListener("click", function (e) {
        if (e.target.closest("[data-pal-close]")) { palClose(); return; }
        var it = e.target.closest(".pal-item"); if (it) palRun(+it.getAttribute("data-i"));
      });
      pal.addEventListener("mousemove", function (e) {
        var it = e.target.closest(".pal-item");
        if (it && +it.getAttribute("data-i") !== palSel) palMove(+it.getAttribute("data-i") - palSel);
      });
    }
    if (!pal.hidden && pal.classList.contains("open")) return;
    palLast = document.activeElement;
    pal.hidden = false; pal.classList.add("open");
    var inp = pal.querySelector("input"); inp.value = ""; palSel = 0; palRender(); inp.focus();
    if (animOK) {
      MO.animate(pal.querySelector(".pal"), { opacity: [0, 1], scale: [0.97, 1], y: [-8, 0] }, { type: "spring", bounce: 0.2, duration: 0.35 });
      MO.animate(pal.querySelector(".pal-scrim"), { opacity: [0, 1] }, { duration: 0.15 });
    }
  }
  var palLast = null;
  function palIsOpen() { return !!(pal && !pal.hidden); }
  function palClose() {
    if (!palIsOpen()) return;
    pal.hidden = true; pal.classList.remove("open");
    if (palLast && palLast.focus && document.body.contains(palLast)) palLast.focus();
  }

  /* ---------- drawer ---------- */
  var drawer = document.getElementById("drawer"), scrim = document.getElementById("scrim"), lastFocus = null;
  function kv(rows) {
    return '<dl class="kv">' + rows.filter(function (r) { return r[1]; }).map(function (r) {
      return "<dt>" + esc(r[0]) + "</dt><dd>" + (r[2] ? r[1] : esc(r[1])) + "</dd>";
    }).join("") + "</dl>";
  }
  function openDrawer(html) {
    var already = !drawer.hidden; // swapping content inside an open drawer: no second slide-in
    if (!already) lastFocus = document.activeElement;
    drawer.innerHTML = html;
    drawer.scrollTop = 0;
    drawer.hidden = false; scrim.hidden = false;
    if (animOK && !already) {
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
    var act = e.target.closest("[data-act]");
    if (act) { onAct(act.getAttribute("data-act")); return; }
    var al = e.target.closest("[data-alert]");
    if (al) markSeen([al.getAttribute("data-alert")]);
    var day = e.target.closest("[data-day]");
    if (day) { dayDrawer(day.getAttribute("data-day")); return; }
    var o = e.target.closest("[data-open]");
    if (o && byId[o.getAttribute("data-open")]) { postingDrawer(byId[o.getAttribute("data-open")]); return; }
    var f = e.target.closest("[data-firm]");
    if (f && firmByKey[f.getAttribute("data-firm")]) firmDrawer(firmByKey[f.getAttribute("data-firm")]);
  });
  function onAct(a) {
    if (a === "alerts") alertsDrawer();
    else if (a === "palette") palOpen();
    else if (a === "mark-read") { markSeen(milestones().map(function (m) { return m.key; })); alertsDrawer(); }
    else if (a === "desk-off") { store("ift-desk", "off"); alertsDrawer(); }
    else if (a === "desk-on") {
      Notification.requestPermission().then(function (r) {
        if (r === "granted") { store("ift-desk", "on"); saveSet("ift-desk-sent", {}); deskFire(); }
        alertsDrawer();
      });
    }
  }
  document.addEventListener("keydown", function (e) {
    if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); palIsOpen() ? palClose() : palOpen(); return; }
    if (palIsOpen()) { if (e.key === "Escape") palClose(); return; } // otherwise the palette's input handles its keys
    if (e.key === "Escape") { closeDrawer(); return; }
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag)) {
      e.preventDefault();
      if ((location.hash || "#board") !== "#board") location.hash = "#board";
      setTimeout(function () { var q = document.getElementById("q"); if (q) q.focus(); }, 0);
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && /ARTICLE|DIV|TR/.test(tag) && document.activeElement.matches("[data-open],[data-firm],[data-day]")) {
      e.preventDefault(); document.activeElement.click();
    }
  });

  /* ---------- router ---------- */
  var VIEWS = { board: viewBoard, linkedin: viewLinkedIn, calendar: viewCalendar, timeline: viewTimeline, targets: viewTargets, needs: viewNeeds, outreach: viewOutreach };
  if (PUB) {
    document.querySelectorAll("[data-private]").forEach(function (el) { el.hidden = true; });
    delete VIEWS.targets; delete VIEWS.needs; delete VIEWS.outreach;
  }
  function counts() {
    var set = function (k, v, hot) { var el = document.querySelector('[data-count="' + k + '"]'); if (el) { el.textContent = v; if (hot) el.classList.add("hot"); } };
    set("board", P.length);
    set("timeline", P.filter(function (p) { return p.window === "open"; }).length + " open");
    set("linkedin", P.filter(function (p) { return p.source === "LinkedIn" && !p.hard_bar; }).length);
    set("calendar", P.filter(function (p) { return !p.hard_bar && p.days_remaining != null && p.days_remaining >= 0 && p.days_remaining <= 30; }).length + " in 30d");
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

  var palHint = document.getElementById("pal-key");
  if (palHint && /Mac|iPhone|iPad/.test(navigator.platform || "")) palHint.textContent = "⌘K";

  counts();
  window.addEventListener("hashchange", route);
  route();
  refreshBell();
  toastsOnLoad();
  deskFire();
})();
