/* AWS Study HQ — static SPA. Progress lives in localStorage only. */
(function () {
  "use strict";
  var DATA = window.AWSHQ_DATA;
  /* Spoken section overviews (5–10 min each), keyed by cert code then day number.
     Days not listed here simply don't show a player yet. */
  var AUDIO_OVERVIEWS = {
    "CLF-C02": { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1 }
  };
  function audioOverviewHtml(code, n) {
    var byCert = AUDIO_OVERVIEWS[code];
    if (!byCert || !byCert[n]) return "";
    var src = "audio/" + code.toLowerCase() + "/day-" + n + ".mp3";
    return '<div class="section audio-overview"><h3>🎧 Section overview <span class="tag">Listen · 5–10 min</span></h3>' +
      '<p class="sub" style="margin:4px 0 8px">A spoken summary of this whole section — the concepts, the quick-check facts and the exam traps, in plain English.</p>' +
      '<audio controls preload="metadata" src="' + src + '" style="width:100%"></audio></div>';
  }
  var LS_KEY = "awshq.progress.v1";
  var app = document.getElementById("app");

  /* ---------- progress store ---------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function save(p) { localStorage.setItem(LS_KEY, JSON.stringify(p)); }
  var prog = load();
  prog.days = prog.days || {};   // {CODE: [dayN,...]}
  prog.known = prog.known || {}; // {CODE: [cardIdx,...]}

  function cert(code) { return DATA.certs.find(function (c) { return c.code === code; }); }
  function daysDone(c) { return (prog.days[c.code] || []).length; }
  function cardsKnown(c) { return (prog.known[c.code] || []).length; }
  function certPct(c) {
    var tot = c.days.length + c.cards.length;
    return tot ? Math.round(100 * (daysDone(c) + cardsKnown(c)) / tot) : 0;
  }
  function overall() {
    var d = 0, k = 0, td = 0, tc = 0;
    DATA.certs.forEach(function (c) {
      d += daysDone(c); k += cardsKnown(c); td += c.days.length; tc += c.cards.length;
    });
    return { d: d, k: k, td: td, tc: tc, pct: Math.round(100 * (d + k) / (td + tc)) };
  }
  function renderTop() {
    var o = overall();
    document.getElementById("topProgress").innerHTML =
      "<span>" + o.pct + "% of path</span><span class='bar'><i style='width:" + o.pct + "%'></i></span>";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }
  function isDayDone(code, n) { return (prog.days[code] || []).indexOf(n) >= 0; }
  function toggleDay(code, n) {
    var arr = prog.days[code] || (prog.days[code] = []);
    var i = arr.indexOf(n);
    if (i >= 0) arr.splice(i, 1); else arr.push(n);
    save(prog); renderTop();
  }
  function isKnown(code, i) { return (prog.known[code] || []).indexOf(i) >= 0; }
  function setKnown(code, i, val) {
    var arr = prog.known[code] || (prog.known[code] = []);
    var j = arr.indexOf(i);
    if (val && j < 0) arr.push(i);
    if (!val && j >= 0) arr.splice(j, 1);
    save(prog); renderTop();
  }

  /* ---------- shared link blocks ---------- */
  var LINKS = {
    skillbuilder: "https://skillbuilder.aws",
    certification: "https://aws.amazon.com/certification/",
    freetier: "https://aws.amazon.com/free",
    workshops: "https://workshops.aws",
    cloudquest: "https://aws.amazon.com/training/digital/aws-cloud-quest/",
    dojo: "https://tutorialsdojo.com",
    cantrill: "https://learn.cantrill.io",
    maarek: "https://www.udemy.com/user/stephane-maarek/",
    whizlabs: "https://www.whizlabs.com",
    kodekloud: "https://kodekloud.com",
    calculator: "https://calculator.aws"
  };
  function linkifyStack(text) {
    var t = esc(text);
    var map = [
      ["Tutorials Dojo", LINKS.dojo], ["Adrian Cantrill", LINKS.cantrill], ["Cantrill", LINKS.cantrill],
      ["Stephane Maarek", LINKS.maarek], ["Maarek", LINKS.maarek],
      ["Skill Builder", LINKS.skillbuilder], ["AWS Workshops", LINKS.workshops],
      ["Whizlabs", LINKS.whizlabs], ["KodeKloud", LINKS.kodekloud],
      ["Cloud Quest", LINKS.cloudquest], ["Free Tier", LINKS.freetier]
    ];
    map.forEach(function (pair) {
      t = t.split(pair[0]).join('<a href="' + pair[1] + '" target="_blank" rel="noopener">' + pair[0] + "</a>");
    });
    return t;
  }

  /* ---------- views ---------- */
  function viewHome() {
    var o = overall();
    var cards = DATA.certs.map(function (c, i) {
      var p = certPct(c);
      return '<a class="card" href="#/cert/' + c.code + '">' +
        '<div class="code">CERT ' + (i + 1) + " · " + esc(c.code) + " · " + esc(c.level.toUpperCase()) + "</div>" +
        "<h3>" + esc(c.name) + "</h3>" +
        '<div class="meta">' + esc(c.month) + " · Exam target " + esc(c.examTarget) +
        " · $" + c.fee + " · " + esc(c.format) + " · Pass " + c.passScore + "/1000</div>" +
        '<p class="why">' + esc(c.why) + "</p>" +
        '<div class="bar"><i style="width:' + p + '%"></i></div>' +
        '<div class="stats"><span>' + daysDone(c) + "/" + c.days.length + " days · " +
        cardsKnown(c) + "/" + c.cards.length + ' cards</span><span>' + p + "%</span></div></a>";
    }).join("");
    app.innerHTML =
      '<div class="hero"><h1>All 12 AWS certifications.<br><span>One per month, in order.</span></h1>' +
      '<p class="sub">Foundational → Associate → Specialty &amp; Professional → GenAI &amp; AI strategy. ' +
      "Every cert ships as a day-by-day study pack: plain-English lessons, a Listen button that reads the lesson aloud, " +
      "hands-on labs, quick-checks and a flashcard deck.</p>" +
      '<div class="chips"><span class="chip">Study sessions <b>Mon–Fri · 9:30–11:00 PM ET</b></span>' +
      '<span class="chip"><b>227</b> study days</span><span class="chip"><b>450</b> flashcards</span>' +
      '<span class="chip">Exam fees <b>$100–$300</b> per cert</span></div>' +
      '<div class="progressline"><span>Your overall progress</span><span>' + o.d + "/" + o.td +
      " days · " + o.k + "/" + o.tc + ' cards</span></div>' +
      '<div class="bar"><i style="width:' + o.pct + '%"></i></div>' +
      '<div class="bigpct">' + o.pct + "%</div></div>" +
      "<h2>The path</h2><div class='grid'>" + cards + "</div>" +
      "<h2>How a study session works (90 minutes)</h2>" +
      '<div class="method">' +
      '<div class="card"><h3>1 · Recall — 10 min (Flash)</h3><p class="why">Flashcards + yesterday\'s quick-check, from memory — no notes. Every miss goes into your Error Log.</p></div>' +
      '<div class="card"><h3>2 · Watch + Listen — 15 min</h3><p class="why">Today\'s lesson, seen and heard at the same time: watch the course segment while the Listen button reads the lesson aloud. Never more than 15 minutes before your hands move.</p></div>' +
      '<div class="card"><h3>3 · Build — 40 min</h3><p class="why">The hands-on lab. Build it, then break it on purpose (wrong policy, bad security group), watch it fail, fix it — and tear it down so nothing keeps billing.</p></div>' +
      '<div class="card"><h3>4 · Questions + Close — 25 min</h3><p class="why">15–20 practice questions on today\'s topic; for every miss, write why each wrong option is wrong. Close with the Error Log and a 2-minute out-loud teach-back.</p></div>' +
      "</div>" +
      '<p class="note" style="margin-top:14px"><strong>The 85% × 2 rule:</strong> sit the real exam only after two straight timed practice scores of 85%+. ' +
      "Passing an exam earns a 50% voucher for the next one — first-try passes protect the chain. Miss the gate and the cert slips: slip, don\'t compress. " +
      "Fridays are a timed mixed set across the week plus all prior certs\' core services.</p>" +
      "<h2>Core resources (free first)</h2>" +
      '<table class="stack">' +
      "<tr><td>Official prep + labs</td><td>" + linkifyStack("AWS Skill Builder — official exam-prep courses, practice questions and Cloud Quest labs") + "</td></tr>" +
      "<tr><td>Syllabus</td><td>" + linkifyStack("Official exam guides — aws.amazon.com/certification — study to the guide; if it isn't in the guide, it doesn't get study time") + "</td></tr>" +
      "<tr><td>Hands-on sandbox</td><td>" + linkifyStack("AWS Free Tier account — set a billing alarm and a $5 budget alert on day one, before building anything") + "</td></tr>" +
      "<tr><td>Guided labs</td><td>" + linkifyStack("AWS Workshops — free guided build labs by service") + "</td></tr>" +
      "<tr><td>Practice exams</td><td>" + linkifyStack("Tutorials Dojo — the closest-to-real practice exams (~$15–20 per cert)") + "</td></tr>" +
      "<tr><td>Deep courses</td><td>" + linkifyStack("Adrian Cantrill (architect / developer / ops / pro) · Stephane Maarek on Udemy (broadest catalog — buy on sale) · Whizlabs · KodeKloud") + "</td></tr>" +
      "</table>" +
      '<div class="btnrow"><button class="danger" id="resetBtn">Reset all my progress</button></div>';
    var rb = document.getElementById("resetBtn");
    rb.addEventListener("click", function () {
      if (confirm("Erase all saved progress (days + flashcards) on this device?")) {
        prog = { days: {}, known: {} }; save(prog); renderTop(); viewHome();
      }
    });
    window.scrollTo(0, 0);
  }

  function viewCert(code) {
    var c = cert(code);
    if (!c) { location.hash = "#/"; return; }
    var idx = DATA.certs.indexOf(c);
    var rows = c.days.map(function (d) {
      var done = isDayDone(c.code, d.n);
      var kinds = {};
      d.sections.forEach(function (s) { kinds[s.kind] = true; });
      var bits = [];
      if (kinds.learn) bits.push("Learn");
      if (kinds.lab) bits.push("Lab");
      if (d.quickcheck || kinds.quick) bits.push("Quick-check");
      if (kinds.cheat) bits.push("Cheat sheet");
      return '<a class="dayrow' + (done ? " done" : "") + '" href="#/cert/' + c.code + "/day/" + d.n + '">' +
        '<span class="n">' + (done ? "✓" : d.n) + "</span>" +
        '<span class="t">' + esc(d.title) + '<br><span class="st">' + bits.join(" · ") + "</span></span>" +
        '<span class="st">' + (done ? "Done" : "") + "</span></a>";
    }).join("");
    var next = DATA.certs[idx + 1];
    app.innerHTML =
      '<div class="crumbs"><a href="#/">← The path</a></div>' +
      '<div class="code" style="color:var(--accent);font-weight:700;font-size:13px">CERT ' + (idx + 1) +
      " OF 12 · " + esc(c.code) + " · " + esc(c.level.toUpperCase()) + "</div>" +
      "<h1>" + esc(c.name) + "</h1>" +
      '<p class="sub">' + esc(c.month) + " · Exam target <strong>" + esc(c.examTarget) + "</strong> · Fee $" + c.fee +
      " · " + esc(c.format) + " · Pass mark " + c.passScore + "/1000</p>" +
      '<p>' + esc(c.why) + "</p>" +
      (c.introHtml ? '<div class="section"><h3>About this exam</h3>' + c.introHtml + "</div>" : "") +
      "<h2>Study stack for this cert</h2>" +
      '<table class="stack">' +
      "<tr><td>Primary course</td><td>" + linkifyStack(c.course) + "</td></tr>" +
      "<tr><td>Practice exams</td><td>" + linkifyStack(c.practice) + "</td></tr>" +
      "<tr><td>Labs</td><td>" + linkifyStack(c.labs) + "</td></tr></table>" +
      '<div class="btnrow"><a class="btn" href="#/cert/' + c.code + '/cards">🃏 Flashcards — ' +
      cardsKnown(c) + "/" + c.cards.length + ' known</a>' +
      '<span class="chip" style="align-self:center">Days done <b>' + daysDone(c) + "/" + c.days.length +
      "</b> · Cert progress <b>" + certPct(c) + "%</b></span></div>" +
      '<div class="bar"><i style="width:' + certPct(c) + '%"></i></div>' +
      "<h2>Study days</h2><div class='daylist'>" + rows + "</div>" +
      (next ? '<p class="note" style="margin-top:18px">Next up: <a href="#/cert/' + next.code + '">' +
        esc(next.name) + " (" + esc(next.code) + ")</a></p>" : "");
    window.scrollTo(0, 0);
  }

  /* ---------- speech (Listen) ---------- */
  var speaking = false;
  function stopSpeak(btn) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    speaking = false;
    if (btn) btn.textContent = "🔊 Listen — read this lesson aloud";
  }
  function speak(text, btn) {
    if (!("speechSynthesis" in window)) { alert("Sorry — this browser has no text-to-speech."); return; }
    if (speaking) { stopSpeak(btn); return; }
    var u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    u.onend = u.onerror = function () { stopSpeak(btn); };
    speaking = true;
    btn.textContent = "⏹ Stop listening";
    speechSynthesis.speak(u);
  }

  function viewDay(code, n) {
    var c = cert(code);
    if (!c) { location.hash = "#/"; return; }
    var d = c.days.find(function (x) { return x.n === Number(n); });
    if (!d) { location.hash = "#/cert/" + code; return; }
    stopSpeak(null);
    var done = isDayDone(code, d.n);
    var listenText = d.sections.filter(function (s) { return s.kind === "learn"; })
      .map(function (s) { return s.text; }).join(" ");
    var secs = d.sections.map(function (s) {
      var icon = { learn: "📖", lab: "🔨", cheat: "⚡", note: "📝", quick: "❓" }[s.kind] || "📝";
      var label = s.label || (s.kind === "lab" ? "Lab" : s.kind === "cheat" ? "Cheat sheet" : "Notes");
      var extra = "";
      if (s.kind === "learn" && listenText) {
        extra = ' <button class="btn small ghost" id="listenBtn" style="margin-left:auto">🔊 Listen — read this lesson aloud</button>';
      }
      return '<div class="section ' + s.kind + '"><h3>' + icon + " " + esc(label) +
        '<span class="tag">' + ({ learn: "Learn", lab: "Build", cheat: "Flash-fact", note: "Do", quick: "Quick-check" }[s.kind] || "") +
        "</span>" + extra + "</h3>" + s.html + "</div>";
    }).join("");
    var qc = "";
    if (d.quickcheck) {
      qc = '<div class="section"><h3>❓ Quick-check <span class="tag">Tap to reveal</span></h3>' +
        d.quickcheck.map(function (item) {
          return '<div class="qa"><button type="button">' + esc(item.q) + "</button>" +
            (item.a ? '<div class="ans">' + esc(item.a) + "</div>" : "") + "</div>";
        }).join("") + "</div>";
    }
    var prev = c.days.find(function (x) { return x.n === d.n - 1; });
    var next = c.days.find(function (x) { return x.n === d.n + 1; });
    app.innerHTML =
      '<div class="crumbs"><a href="#/cert/' + code + '">← ' + esc(c.name) + " (" + esc(code) + ")</a></div>" +
      '<div class="code" style="color:var(--accent);font-weight:700;font-size:13px">DAY ' + d.n +
      " OF " + c.days.length + "</div>" +
      "<h1>" + esc(d.title) + "</h1>" +
      '<p class="sub">Session: Mon–Fri · 9:30–11:00 PM ET · Recall → Watch + Listen → Build → Questions → Close</p>' +
      secs + qc + audioOverviewHtml(code, d.n) +
      '<div class="btnrow">' +
      '<button class="btn" id="doneBtn">' + (done ? "✓ Completed — tap to undo" : "Mark Day " + d.n + " complete") + "</button>" +
      '<a class="btn ghost" href="#/cert/' + code + '/cards">Review flashcards</a></div>' +
      '<div class="btnrow">' +
      (prev ? '<a class="btn ghost small" href="#/cert/' + code + "/day/" + prev.n + '">← Day ' + prev.n + "</a>" : "") +
      (next ? '<a class="btn ghost small" href="#/cert/' + code + "/day/" + next.n + '">Day ' + next.n + " →</a>" : "") +
      "</div>";
    var lb = document.getElementById("listenBtn");
    if (lb) lb.addEventListener("click", function () { speak(listenText, lb); });
    document.getElementById("doneBtn").addEventListener("click", function () {
      toggleDay(code, d.n); viewDay(code, d.n);
    });
    app.querySelectorAll(".qa button").forEach(function (b) {
      b.addEventListener("click", function () { b.parentElement.classList.toggle("open"); });
    });
    window.scrollTo(0, 0);
  }

  /* ---------- flashcards ---------- */
  var deck = null; // {code, order:[idx], pos, flipped, filter}
  function startDeck(code, onlyLearning) {
    var c = cert(code);
    var order = c.cards.map(function (_, i) { return i; });
    if (onlyLearning) order = order.filter(function (i) { return !isKnown(code, i); });
    deck = { code: code, order: order, pos: 0, flipped: false };
  }
  function viewCards(code, onlyLearning) {
    var c = cert(code);
    if (!c) { location.hash = "#/"; return; }
    if (!deck || deck.code !== code) startDeck(code, !!onlyLearning);
    if (onlyLearning && deck.order.length === 0) {
      app.innerHTML = '<div class="crumbs"><a href="#/cert/' + code + '">← ' + esc(c.name) + "</a></div>" +
        "<h1>Flashcards — " + esc(code) + "</h1>" +
        '<p class="sub">Every card is marked "know it". 🎉</p>' +
        '<div class="btnrow"><a class="btn" href="#/cert/' + code + '/cards" id="allBtn">Review the full deck</a></div>';
      document.getElementById("allBtn").addEventListener("click", function () { startDeck(code, false); });
      return;
    }
    var idx = deck.order[Math.min(deck.pos, deck.order.length - 1)];
    var card = c.cards[idx];
    var known = isKnown(code, idx);
    app.innerHTML =
      '<div class="crumbs"><a href="#/cert/' + code + '">← ' + esc(c.name) + "</a></div>" +
      "<h1>Flashcards — " + esc(code) + "</h1>" +
      '<div class="progressline"><span>Card ' + (deck.pos + 1) + " of " + deck.order.length +
      "</span><span>" + cardsKnown(c) + "/" + c.cards.length + " known in this deck</span></div>" +
      '<div class="bar"><i style="width:' + Math.round(100 * cardsKnown(c) / c.cards.length) + '%"></i></div>' +
      '<div class="flashwrap"><div class="flashcard' + (deck.flipped ? " flipped" : "") + '" id="fcard">' +
      '<div class="face front"><span class="tag ftag">' + esc(card.tag || code) + "</span>" +
      esc(card.f) + '<span class="hint">Tap the card to flip</span></div>' +
      '<div class="face back"><span class="tag ftag">Answer</span>' + esc(card.b) +
      '<span class="hint">Tap the card to flip back</span></div>' +
      "</div></div>" +
      '<div class="btnrow">' +
      '<button class="btn ghost" id="prevBtn">← Prev</button>' +
      '<button class="btn ghost" id="shuffleBtn">🔀 Shuffle</button>' +
      '<button class="btn ghost" id="nextBtn">Next →</button></div>' +
      '<div class="btnrow">' +
      '<button class="btn" id="knowBtn" style="background:var(--good)">' + (known ? "✓ Known — tap to undo" : "✓ I know this") + "</button>" +
      '<button class="btn ghost" id="learnBtn">Still learning</button></div>' +
      '<div class="btnrow"><a class="btn ghost small" href="#/cert/' + code + '/cards/learning" id="learnOnly">Drill only "still learning" cards</a></div>' +
      (function () {
        var m = /Day\s*(\d+)/.exec(card.tag || "");
        return m ? audioOverviewHtml(code, Number(m[1])) : "";
      })();
    function rerender() { viewCards(code, !!onlyLearning); }
    document.getElementById("fcard").addEventListener("click", function () {
      deck.flipped = !deck.flipped; rerender();
    });
    document.getElementById("prevBtn").addEventListener("click", function () {
      deck.pos = (deck.pos - 1 + deck.order.length) % deck.order.length; deck.flipped = false; rerender();
    });
    document.getElementById("nextBtn").addEventListener("click", function () {
      deck.pos = (deck.pos + 1) % deck.order.length; deck.flipped = false; rerender();
    });
    document.getElementById("shuffleBtn").addEventListener("click", function () {
      for (var i = deck.order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = deck.order[i]; deck.order[i] = deck.order[j]; deck.order[j] = t;
      }
      deck.pos = 0; deck.flipped = false; rerender();
    });
    document.getElementById("knowBtn").addEventListener("click", function () {
      setKnown(code, idx, !known);
      if (!known && deck.pos < deck.order.length - 1) deck.pos++;
      deck.flipped = false; rerender();
    });
    document.getElementById("learnBtn").addEventListener("click", function () {
      setKnown(code, idx, false);
      if (deck.pos < deck.order.length - 1) deck.pos++;
      deck.flipped = false; rerender();
    });
    document.getElementById("learnOnly").addEventListener("click", function () { startDeck(code, true); });
  }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#/, "") || "/";
    var parts = h.split("/").filter(Boolean);
    stopSpeak(null);
    if (parts.length === 0) return viewHome();
    if (parts[0] === "cert" && parts[1] && parts.length === 2) return viewCert(parts[1]);
    if (parts[0] === "cert" && parts[2] === "day") return viewDay(parts[1], parts[3]);
    if (parts[0] === "cert" && parts[2] === "cards") return viewCards(parts[1], parts[3] === "learning");
    viewHome();
  }
  window.addEventListener("hashchange", route);
  renderTop();
  route();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
