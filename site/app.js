/* Internship Find & Track — dashboard. Reads window.__IFT_DATA__ from data.js.
   Every string from the tracker is escaped before rendering: much of it came out
   of emails, which are untrusted. */
(function () {
  "use strict";
  var D = window.__IFT_DATA__;
  var main = document.getElementById("main");
  if (!D) { main.innerHTML = '<p class="note">No data.js found. Run <code>python site/build.py</code>.</p>'; return; }
  var PUB = !!D.public;
  var M = D.meta || {};
  var P = D.postings || [];
  var FIRMS = D.firms || [];
  var firmByKey = {};
  FIRMS.forEach(function (f) { firmByKey[f.key] = f; });

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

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

  /* ---------- deadline chip: the 7 / 3 / 1-day countdown ---------- */
  function deadlineBadge(p) {
    var d = p.days_remaining;
    if (d == null) {
      if (p.window === "estimate") return '<span class="badge">' + esc(p.window_label) + "</span>";
      if (p.window === "upcoming") return '<span class="badge">' + esc(p.window_label) + "</span>";
      return "";
    }
    if (d < 0) return '<span class="badge closed">Closed</span>';
    if (d === 0) return '<span class="badge closed">Due today</span>';
    if (d === 1) return '<span class="badge closed">Due tomorrow</span>';
    if (d <= 3) return '<span class="badge soon">' + d + " days left</span>";
    if (d <= 7) return '<span class="badge soon">Due in ' + d + " days</span>";
    return '<span class="badge">Due ' + esc(p.deadline) + "</span>";
  }

  function isColdTarget(p) {
    var f = p.firm_key && firmByKey[p.firm_key];
    if (f) return f.cold_email === "yes" || f.cold_email === "maybe";
    return p.firm_tier === "regional_boutique" || p.firm_tier === "middle_market";
  }

  /* ---------- nav + freshness ---------- */
  function ago(iso) {
    var ms = Date.now() - new Date(iso).getTime();
    var h = Math.round(ms / 36e5);
    if (h < 1) return "under an hour ago";
    if (h < 48) return plural(h, "hour") + " ago";
    return plural(Math.round(h / 24), "day") + " ago";
  }
  function fresh() {
    return '<div class="fresh" role="status">' +
      "<span><b>" + M.live + "</b> live</span><span class=sep></span>" +
      "<span><b>" + M.new_this_week + "</b> added this week</span><span class=sep></span>" +
      "<span><b>" + M.due_7 + "</b> due within 7 days</span><span class=sep></span>" +
      "<span>Tracker changed " + esc(ago(M.tracker_updated)) + "</span><span class=sep></span>" +
      "<span>Built " + esc(ago(D.generated_at)) + "</span><span class=sep></span>" +
      "<span>Scans: not scheduled yet</span></div>";
  }

  /* ---------- BOARD ---------- */
  var FACETS = ["role_tier", "firm_tier", "eligibility_class", "location_tier", "work_basis", "stage",
                "source", "compensation", "work_mode", "target_term"];
  if (PUB) FACETS = FACETS.filter(function (f) { return f !== "work_basis"; });
  var CHIPS = [
    { id: "fresh", label: "Freshman-eligible", test: function (p) { return p.eligibility_class === "freshman_eligible"; } },
    { id: "toronto", label: "Toronto", test: function (p) { return p.location_tier === "tier1_toronto"; } },
    { id: "cold", label: "Cold-email target", test: isColdTarget },
    { id: "novisa", label: "No sponsorship needed", test: function (p) { return p.work_auth_flag === "canada_ok"; }, priv: true },
    { id: "due7", label: "Due within 7 days", test: function (p) { return p.days_remaining != null && p.days_remaining >= 0 && p.days_remaining <= 7; } },
  ].filter(function (c) { return !(PUB && c.priv); });

  var state = { f: {}, chips: {}, q: "", sort: store("ift-sort") || "fit" };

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
    var b = [deadlineBadge(p)];
    if (p.new_this_week) b.push('<span class="badge accent">New</span>');
    if (p.is_signup) b.push('<span class="badge accent">Sign up, no deadline</span>');
    if (p.long_shot) b.push('<span class="badge">Long shot</span>');
    if (p.hard_bar) b.push('<span class="badge closed">Closed to him</span>');
    else if (p.reach) b.push('<span class="badge soon">Reach</span>');
    if (!PUB) {
      if (p.work_auth_flag === "canada_ok") b.push('<span class="badge open">No visa needed</span>');
      else if (p.us_based) b.push('<span class="badge">OPT check</span>');
      if (p.language_flag && p.language_flag !== "none") b.push('<span class="badge soon">Language check</span>');
    }
    var meta = [p.location, p.target_term, lab("compensation", p.compensation), lab("work_mode", p.work_mode)]
      .filter(function (x) { return x && x !== "Unknown" && x !== "Pay unstated" && x !== "Unstated"; });
    var more = "";
    if (!PUB && ((p.checks && p.checks.length) || p.notes)) {
      more = '<details class="more"><summary>' +
        (p.checks && p.checks.length ? plural(p.checks.length, "check") + " · " : "") + "notes</summary>" +
        (p.notes ? "<p>" + esc(p.notes) + "</p>" : "") +
        (p.checks && p.checks.length ? "<ul>" + p.checks.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : "") +
        "</details>";
    }
    var url = safeUrl(p.link);
    return '<article class="card' + (p.hard_bar ? " hard" : "") + '">' +
      '<div class="top"><div><div class="firm">' + esc(p.firm) + '</div><div class="role">' + esc(p.role) + "</div></div>" +
      '<span class="score" title="Fit score out of 100">' + p.fit_score + "</span></div>" +
      '<div class="meta">' + esc(meta.join(" · ")) + "</div>" +
      '<div class="badges">' + b.join("") + "</div>" + more +
      '<div class="foot"><span>' + esc(p.source) + " · " + esc(p.stage) + " · " + esc(lab("firm_tier", p.firm_tier)) + "</span>" +
      (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open posting ↗</a>' : "") + "</div></article>";
  }

  function facetHtml(field, rows) {
    var counts = {};
    P.forEach(function (p) { if (passes(p, field)) { var v = String(p[field] || ""); counts[v] = (counts[v] || 0) + 1; } });
    var values = {};
    P.forEach(function (p) { values[String(p[field] || "")] = true; });
    var sel = state.f[field] || new Set();
    var keys = Object.keys(values).sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0) || a.localeCompare(b); });
    if (keys.length < 2) return "";
    var title = { role_tier: "Role", firm_tier: "Firm tier", eligibility_class: "Eligibility", location_tier: "Location",
      work_basis: "Work basis", stage: "Stage", source: "Source", compensation: "Pay", work_mode: "Mode", target_term: "Term" }[field];
    return '<div class="facet"><h3>' + title + "</h3>" + keys.map(function (v) {
      var n = counts[v] || 0;
      return '<label class="' + (n ? "" : "zero") + '"><input type="checkbox" data-facet="' + field + '" value="' + esc(v) + '"' +
        (sel.has(v) ? " checked" : "") + "> " + esc(lab(field, v)) + '<span class="n">' + n + "</span></label>";
    }).join("") + "</div>";
  }

  function viewBoard() {
    var rows = P.filter(function (p) { return passes(p); }).sort(sorter);
    var firms = {};
    rows.forEach(function (p) { firms[p.firm] = 1; });
    var groups = (M.role_order || ["s_and_t", "tier2", "adjacent", "other"]).map(function (rt) {
      var g = rows.filter(function (p) { return p.role_tier === rt; });
      if (!g.length) return "";
      return '<section class="group"><h2>' + esc(lab("role_tier", rt)) + '<span class="n">' + g.length + "</span></h2>" +
        '<div class="cards">' + g.map(card).join("") + "</div></section>";
    }).join("");
    var live = P.filter(function (p) { return !p.hard_bar; });
    var tiles = PUB ? "" : '<div class="tiles">' +
      tile(live.length, "live postings", plural(P.length - live.length, "hard-barred row") + " kept visible") +
      tile(live.filter(function (p) { return p.role_tier === "s_and_t"; }).length, "sales & trading", "his top role tier") +
      tile(live.filter(function (p) { return p.work_auth_flag === "canada_ok"; }).length, "no visa needed", "Canadian roles") +
      tile(live.filter(function (p) { return p.eligibility_class === "freshman_eligible"; }).length, "freshman-eligible", "his cohort, stated") +
      tile(M.due_7, "due within 7 days", "see Needs me") + "</div>";
    main.innerHTML =
      '<div class="view-head"><h1>Board</h1><p>Every posting, scored. Grouped by role tier.</p></div>' + fresh() + tiles +
      '<div class="board"><aside class="facets" aria-label="Filters"><button class="reset" type="button" id="reset">Clear all filters</button>' +
      FACETS.map(function (f) { return facetHtml(f, rows); }).join("") + "</aside><div>" +
      '<div class="toolbar"><div class="chips">' + CHIPS.map(function (c) {
        var n = P.filter(function (p) { return c.test(p) && passes(p); }).length;
        return '<button type="button" class="chip" data-chip="' + c.id + '" aria-pressed="' + !!state.chips[c.id] + '">' +
          esc(c.label) + '<span class="n">' + n + "</span></button>";
      }).join("") + "</div>" +
      '<input class="search" type="search" id="q" placeholder="Search firm, role, location" value="' + esc(state.q) + '">' +
      '<select class="select" id="sort" aria-label="Sort">' +
      [["fit", "Best fit"], ["deadline", "Deadline"], ["new", "Newest"], ["firm", "Firm A–Z"]].map(function (o) {
        return '<option value="' + o[0] + '"' + (state.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select></div>" +
      '<p class="limits">' + plural(P.length, "posting") + " tracked · showing " + rows.length + " · " +
      plural(Object.keys(firms).length, "firm") + " · " + M.new_this_week + " added this week</p>" +
      (groups || '<p class="empty">Nothing matches these filters.</p>') + "</div></div>";

    main.querySelectorAll("input[data-facet]").forEach(function (el) {
      el.addEventListener("change", function () {
        var f = el.getAttribute("data-facet");
        var s = state.f[f] || (state.f[f] = new Set());
        el.checked ? s.add(el.value) : s.delete(el.value);
        viewBoard();
      });
    });
    main.querySelectorAll("[data-chip]").forEach(function (el) {
      el.addEventListener("click", function () { var id = el.getAttribute("data-chip"); state.chips[id] = !state.chips[id]; viewBoard(); });
    });
    var q = document.getElementById("q");
    q.addEventListener("input", function () {
      state.q = q.value.trim().toLowerCase(); var pos = q.selectionStart; viewBoard();
      var nq = document.getElementById("q"); nq.focus(); nq.setSelectionRange(pos, pos);
    });
    document.getElementById("sort").addEventListener("change", function (e) { state.sort = e.target.value; store("ift-sort", state.sort); viewBoard(); });
    document.getElementById("reset").addEventListener("click", function () { state.f = {}; state.chips = {}; state.q = ""; viewBoard(); });
  }
  function tile(n, lbl, sub) {
    return '<div class="tile"><div class="num">' + esc(n) + '</div><div class="lbl">' + esc(lbl) + '</div><div class="sub">' + esc(sub) + "</div></div>";
  }

  /* ---------- TIMELINE ---------- */
  var WIN_ORDER = { open: 0, upcoming: 1, estimate: 2, unknown: 3, closed: 4 };
  var WIN_CLASS = { open: "open", upcoming: "", estimate: "", unknown: "", closed: "closed" };
  function viewTimeline() {
    var letter = M.firm_tier_letter || {};
    var tiers = M.tier_names || {};
    var groups = {};
    P.forEach(function (p) {
      var L = letter[p.firm_tier] || "?";
      (groups[L] = groups[L] || []).push(p);
    });
    var order = ["D", "C", "F", "E", "I", "B", "G", "H", "A", "?"];
    var body = order.filter(function (L) { return groups[L]; }).map(function (L) {
      var rows = groups[L].sort(function (a, b) {
        var w = WIN_ORDER[a.window] - WIN_ORDER[b.window];
        if (w) return w;
        var da = a.days_remaining == null ? 1e9 : a.days_remaining, db = b.days_remaining == null ? 1e9 : b.days_remaining;
        return da - db || a.firm.localeCompare(b.firm);
      });
      return '<section class="group"><h2>' + esc(L === "?" ? "Unclassified firms" : "Tier " + L + " — " + tiers[L]) +
        '<span class="n">' + rows.length + '</span></h2><div class="table-wrap"><table class="rows"><tbody>' +
        rows.map(function (p) {
          var st = p.days_remaining != null && p.days_remaining >= 0 && p.days_remaining <= 7
            ? deadlineBadge(p)
            : '<span class="badge ' + WIN_CLASS[p.window] + '">' + esc(p.window_label) + "</span>";
          return "<tr><td><strong>" + esc(p.firm) + '</strong><div class="dim">' + esc(p.program || p.role) +
            " · " + esc(p.target_term) + '</div></td><td class="state">' + st + "</td></tr>";
        }).join("") + "</tbody></table></div></section>";
    }).join("");
    main.innerHTML = '<div class="view-head"><h1>Program timeline</h1><p>When each program opens and closes, grouped by firm tier, best odds first.</p></div>' +
      fresh() +
      '<table class="legend"><thead><tr><th>Label</th><th>Meaning</th></tr></thead><tbody>' +
      '<tr><td><span class="badge open">Open now</span></td><td>Accepting applications today.</td></tr>' +
      '<tr><td><span class="badge">Typically opens ~date</span></td><td>Not open yet. The date is last cycle\'s actual opening, carried forward as an estimate.</td></tr>' +
      '<tr><td><span class="badge">Opens …</span></td><td>A published or month-level opening date. No day is invented.</td></tr>' +
      '<tr><td><span class="badge soon">Due in N days</span></td><td>Deadline inside 7 days — the 7 / 3 / 1-day countdown.</td></tr>' +
      '<tr><td><span class="badge">Dates unconfirmed</span></td><td>The source publishes no dates. Check the firm\'s own page.</td></tr>' +
      '<tr><td><span class="badge closed">Closed</span></td><td>Deadline has passed.</td></tr></tbody></table>' + body;
  }

  /* ---------- COLD EMAIL TARGETS ---------- */
  var tstate = { yesOnly: false, toronto: false, hiring: false };
  function viewTargets() {
    var postById = {};
    P.forEach(function (p) { postById[p.id] = p; });
    var list = FIRMS.filter(function (f) {
      if (!(f.cold_email === "yes" || f.cold_email === "maybe" || f.tier === "D")) return false;
      if (tstate.yesOnly && f.cold_email !== "yes") return false;
      if (tstate.toronto && !/toronto|canada|calgary|vancouver|montreal/i.test(f.group + " " + f.note + " " + f.name)) return false;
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
      var rows = byTier[T].sort(function (a, b) { return (b.access || 0) - (a.access || 0) || b.postings.length - a.postings.length || a.name.localeCompare(b.name); });
      return '<section class="group"><h2>' + esc("Tier " + T + " — " + (M.tier_names || {})[T]) + '<span class="n">' + rows.length +
        '</span></h2><div class="table-wrap"><table class="rows"><tbody>' + rows.map(function (f) {
          var sig = [];
          if (f.postings.length) sig.push('<span class="badge open">Hiring now · ' + f.postings.length + "</span>");
          if (f.board) sig.push('<span class="badge accent">Public board · ' + esc(f.board) + "</span>");
          if (f.cold_email === "yes") sig.push('<span class="badge">Cold email: yes</span>');
          else if (f.cold_email === "maybe") sig.push('<span class="badge">Cold email: maybe</span>');
          if (f.verify) sig.push('<span class="badge soon">Verify</span>');
          var posts = f.postings.map(function (id) { var p = postById[id]; return p ? "<li>" + esc(p.role) + " — fit " + p.fit_score + "</li>" : ""; }).join("");
          return "<tr><td><strong>" + esc(f.name) + '</strong><div class="dim">' + esc(f.group || f.tier_name) + "</div>" +
            (f.note || posts ? '<details class="more"><summary>details</summary>' + (f.note ? "<p>" + esc(f.note) + "</p>" : "") +
              (posts ? "<ul>" + posts + "</ul>" : "") + "</details>" : "") +
            '</td><td class="state"><div class="badges" style="justify-content:flex-end">' + sig.join("") +
            '</div><div class="dim">Access ' + esc(f.access == null ? "?" : f.access) + " / 5</div></td></tr>";
        }).join("") + "</tbody></table></div></section>";
    }).join("");
    function chip(id, label) { return '<button type="button" class="chip" data-t="' + id + '" aria-pressed="' + tstate[id] + '">' + label + "</button>"; }
    main.innerHTML = '<div class="view-head"><h1>Cold email targets</h1><p>Firms ranked by freshman accessibility. A good email is the process here.</p></div>' +
      '<p class="note"><b>Hiring now</b> is the only growth signal wired in so far: a firm with a live posting in the tracker is visibly adding people. ' +
      "Contacts are not in this view by design — finding the right person is a manual LinkedIn or alumni step, and no contact database is used.</p>" +
      '<div class="toolbar"><div class="chips">' + chip("yesOnly", "Cold email: yes only") + chip("toronto", "Canada") + chip("hiring", "Hiring now") +
      '</div></div><p class="limits">' + plural(list.length, "firm") + " · " + list.filter(function (f) { return f.postings.length; }).length +
      " hiring now · " + list.filter(function (f) { return f.board; }).length + " with a public job board</p>" + (body || '<p class="empty">No firms match.</p>');
    main.querySelectorAll("[data-t]").forEach(function (el) {
      el.addEventListener("click", function () { var k = el.getAttribute("data-t"); tstate[k] = !tstate[k]; viewTargets(); });
    });
  }

  /* ---------- NEEDS ME ---------- */
  var KINDS = [
    ["deadline", "Deadlines in the next 7 days"],
    ["draft", "Drafts waiting for your approval"],
    ["signup", "Register interest"],
    ["workauth", "Work authorization"],
    ["lookup", "Contacts to find yourself"],
    ["classify", "Firms to classify"],
    ["verify", "Things to verify"],
  ];
  function viewNeeds() {
    var A = D.actions || [];
    var byKind = {};
    A.forEach(function (a) { (byKind[a.kind] = byKind[a.kind] || []).push(a); });
    var body = KINDS.filter(function (k) { return byKind[k[0]]; }).map(function (k) {
      var items = byKind[k[0]];
      if (k[0] === "verify") {
        var per = {};
        items.forEach(function (a) { (per[a.title] = per[a.title] || []).push(a); });
        var names = Object.keys(per);
        return '<section class="act-group"><h2>' + k[1] + '<span class="n">' + plural(items.length, "item") + " across " + plural(names.length, "posting") +
          "</span></h2>" + names.map(function (t) {
            return '<details class="act more" style="display:block"><summary><span class="t">' + esc(t) + "</span> · " + per[t].length +
              "</summary><ul>" + per[t].map(function (a) { return "<li>" + esc(a.detail) + "</li>"; }).join("") + "</ul></details>";
          }).join("") + "</section>";
      }
      return '<section class="act-group"><h2>' + k[1] + '<span class="n">' + items.length + "</span></h2>" + items.map(function (a) {
        var p = a.posting_id && P.filter(function (x) { return x.id === a.posting_id; })[0];
        var badge = p ? deadlineBadge(p) : (a.urgency === "high" ? '<span class="badge closed">Urgent</span>' : "");
        var url = safeUrl(a.link);
        return '<div class="act"><div>' + (badge || '<span class="badge">To do</span>') + '</div><div><div class="t">' + esc(a.title) +
          '</div><div class="d">' + esc(a.detail) + (a.file ? " · " + esc(a.file) : "") + "</div></div><div>" +
          (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open ↗</a>' : "") + "</div></div>";
      }).join("") + "</section>";
    }).join("");
    main.innerHTML = '<div class="view-head"><h1>Needs me</h1><p>Only things you can clear. Most urgent first.</p></div>' + fresh() +
      '<div class="actions">' + (body || '<p class="empty">Nothing waiting on you.</p>') + "</div>";
  }

  /* ---------- OUTREACH PIPELINE ---------- */
  function viewOutreach() {
    var O = D.outreach || [];
    var replied = P.filter(function (p) { return p.outreach_status === "replied"; });
    var cols = [["pending", "Pending approval"], ["approved", "Approved"], ["sent", "Sent"], ["replied", "Replied"]];
    main.innerHTML = '<div class="view-head"><h1>Drafts pipeline</h1><p>Pending → approved → sent. Nothing moves without you.</p></div>' +
      '<p class="note">This board is read-only on purpose. A draft leaves <b>Pending</b> only when you approve that exact email, by name, in Claude Code. ' +
      "Claude drafts; you send. Follow-ups are new drafts and start back in Pending.</p>" +
      '<div class="kanban">' + cols.map(function (c) {
        var items = c[0] === "replied"
          ? replied.map(function (p) { return { firm: p.firm, to: "", subject: p.role }; })
          : O.filter(function (o) { return o.stage === c[0]; });
        return '<section class="col"><h2>' + c[1] + "<span>" + items.length + "</span></h2>" +
          (items.length ? items.map(function (o) {
            return '<article class="card"><div class="firm">' + esc(o.firm) + '</div><div class="meta">' + esc(o.to) + "</div>" +
              (o.subject ? '<div class="role">' + esc(o.subject) + "</div>" : "") + "</article>";
          }).join("") : '<p class="empty">' + (c[0] === "pending" ? "No drafts yet. Drafting is Phase 2." : "Empty") + "</p>") + "</section>";
      }).join("") + "</div>";
  }

  /* ---------- router ---------- */
  var VIEWS = { board: viewBoard, timeline: viewTimeline, targets: viewTargets, needs: viewNeeds, outreach: viewOutreach };
  if (PUB) {
    document.querySelectorAll("[data-private]").forEach(function (el) { el.hidden = true; });
    delete VIEWS.targets; delete VIEWS.needs; delete VIEWS.outreach;
  }
  function counts() {
    var set = function (k, v) { var el = document.querySelector('[data-count="' + k + '"]'); if (el) el.textContent = v; };
    set("board", P.length);
    set("timeline", P.filter(function (p) { return p.window === "open"; }).length + " open");
    set("targets", FIRMS.filter(function (f) { return f.cold_email === "yes" || f.cold_email === "maybe" || f.tier === "D"; }).length);
    set("outreach", (D.outreach || []).filter(function (o) { return o.stage === "pending"; }).length);
    set("needs", (D.actions || []).filter(function (a) { return a.kind !== "verify"; }).length);
  }
  function route() {
    var v = (location.hash || "#board").slice(1);
    if (!VIEWS[v]) v = "board";
    document.querySelectorAll(".nav a[data-view]").forEach(function (a) {
      a.getAttribute("data-view") === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    VIEWS[v]();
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
    var next = { "": "light", auto: "light", light: "dark", dark: "" }[store("ift-theme") || ""];
    store("ift-theme", next); applyTheme(next);
  });

  counts();
  window.addEventListener("hashchange", route);
  route();
})();
