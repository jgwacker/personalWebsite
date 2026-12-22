(function () {
"use strict";
const { TIERS, VERBS, fr, en, checkFr, checkEn } = window.FV;
const TENSE = ["présent", "passé composé"];
const DIR = ["English → French", "French → English"];
const LEVEL = ["not tried", "tried", "passed", "passed twice"];
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

// ---------- progress: one byte per verb, four 2-bit levels (slot = tense * 2 + direction) ----------
const CK = "fvp";
const prog = new Uint8Array(VERBS.length);
const lvl = (vi, s) => (prog[vi] >> (s * 2)) & 3;
const setLvl = (vi, s, l) => { prog[vi] = (prog[vi] & ~(3 << (s * 2))) | (l << (s * 2)); };
const encode = () => "1." + Array.from(prog, b => b.toString(16).padStart(2, "0")).join("");
function decode(str) {
  if (!str || str.slice(0, 2) !== "1.") return false;
  const h = str.slice(2).trim().toLowerCase();
  if (!/^([0-9a-f]{2})+$/.test(h)) return false;
  prog.fill(0);
  for (let i = 0; i < prog.length && i * 2 < h.length; i++) prog[i] = parseInt(h.substr(i * 2, 2), 16);
  return true;
}
function save() {
  const v = encode();
  const path = location.pathname.replace(/[^/]*$/, "") || "/";
  document.cookie = CK + "=" + v + "; max-age=31536000; path=" + path + "; SameSite=Lax";
  try { localStorage.setItem(CK, v); } catch (e) {}
}
function load() {
  const m = document.cookie.match(/(?:^|; )fvp=([^;]*)/);
  let ok = decode(m && m[1]);
  if (!ok) { try { ok = decode(localStorage.getItem(CK)); } catch (e) {} }
  if (ok) save(); // renew the cookie's one-year life on every visit
}

// ---------- home ----------
const dots = [];
TIERS.forEach(tier => {
  const sec = el("section", "tier");
  const head = el("div", "head");
  tier.countEl = el("span", "count");
  head.append(el("h2", null, tier.title), tier.countEl);
  const meter = el("div", "meter");
  tier.bar = meter.appendChild(el("i"));
  sec.append(head, meter, el("p", "goal", tier.goal));
  tier.groups.forEach(g => {
    if (g.title) sec.append(el("h3", null, g.title));
    const wrap = el("div", "chips");
    g.verbs.forEach(v => {
      const b = el("button", "chip");
      b.type = "button";
      const top = el("span");
      top.append(el("span", "fr", v.name));
      if (v.etre) top.append(el("span", "e", "ê"));
      const d = el("span", "dots");
      d.setAttribute("role", "img");
      dots[v.id] = [0, 1, 2, 3].map(() => d.appendChild(el("i")));
      b.append(top, el("span", "en", v.gloss), d);
      b.onclick = () => openVerb(v.id);
      wrap.append(b);
    });
    sec.append(wrap);
  });
  $("tiers").append(sec);
});

function refresh() {
  let all = 0, got = 0, done = 0;
  TIERS.forEach(tier => {
    let n = 0, k = 0;
    tier.groups.forEach(g => g.verbs.forEach(v => {
      let c = 0;
      const label = [];
      for (let s = 0; s < 4; s++) {
        const l = lvl(v.id, s);
        dots[v.id][s].className = "l" + l;
        label.push(TENSE[s >> 1] + " " + DIR[s & 1] + ": " + LEVEL[l]);
        if (l >= 2) c++;
      }
      dots[v.id][0].parentNode.setAttribute("aria-label", label.join(", "));
      n += 4; k += c;
      if (c === 4) done++;
    }));
    tier.countEl.textContent = k + " of " + n + " drills passed";
    tier.bar.style.width = (100 * k / n) + "%";
    all += n; got += k;
  });
  $("total").textContent = got + " of " + all + " drills passed · " + done + " of " + VERBS.length + " verbs complete";
  $("code").value = encode();
}

function show(view) {
  $("home").hidden = view !== "home";
  $("quiz").hidden = view !== "quiz";
  window.scrollTo(0, 0);
}

// ---------- verb dialog ----------
function openVerb(vi) {
  const v = VERBS[vi];
  $("vdTitle").textContent = v.name;
  $("vdGloss").textContent = v.gloss + (v.etre || v.refl ? " · passé composé with être" : "");
  const rows = $("vdRows");
  rows.replaceChildren();
  (v.only3 ? [2] : [0, 1, 2, 3, 4, 5]).forEach(p => {
    const tr = el("tr");
    tr.append(el("td", null, fr(v, 0, p, "x").show), el("td", null, fr(v, 1, p, "x").show));
    rows.append(tr);
  });
  const host = $("vdDrills");
  host.replaceChildren();
  [0, 1].forEach(t => [0, 1].forEach(d => {
    const b = el("button", "drill");
    b.type = "button";
    b.append(el("span", null, TENSE[t] + " · " + DIR[d]), el("small", null, LEVEL[lvl(vi, t * 2 + d)]));
    b.onclick = () => { $("vd").close(); startRound(vi, t, d); };
    host.append(b);
  }));
  $("vd").showModal();
}
$("vdClose").onclick = () => $("vd").close();

// ---------- quiz ----------
let round = null, phase = "", current = null;

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickNext(avoid) {
  const tierSel = $("selTier").value;
  const ts = $("selTense").value === "b" ? [0, 1] : [+$("selTense").value];
  const ds = $("selDir").value === "b" ? [0, 1] : [+$("selDir").value];
  const slots = tier => {
    const out = [];
    VERBS.forEach((v, vi) => {
      if (tier !== null && v.tier !== tier) return;
      ts.forEach(t => ds.forEach(d => out.push({ vi, t, d, l: lvl(vi, t * 2 + d) })));
    });
    return out;
  };
  let c = [];
  if (tierSel === "auto") {
    for (const k of [0, 1, 2]) { c = slots(k).filter(s => s.l < 2); if (c.length) break; }
    if (!c.length) c = slots(null);
  } else c = slots(tierSel === "all" ? null : +tierSel);
  const min = Math.min.apply(null, c.map(s => s.l));
  let pool = c.filter(s => s.l === min);
  if (avoid && pool.length > 1) pool = pool.filter(s => !(s.vi === avoid.vi && s.t === avoid.t && s.d === avoid.d));
  return pool[Math.floor(Math.random() * pool.length)];
}

function startRound(vi, t, d) {
  const v = VERBS[vi];
  round = {
    vi, t, d, i: 0, miss: [],
    qs: (v.only3 ? [2] : shuffle([0, 1, 2, 3, 4, 5])).map(p => ({ p, g: Math.random() < 0.5 ? "m" : "f" }))
  };
  $("qCard").hidden = false;
  $("qSummary").hidden = true;
  $("qMeta").textContent = DIR[d];
  $("accents").hidden = d !== 0;
  $("qIn").lang = d === 0 ? "fr" : "en";
  show("quiz");
  ask();
}

function ask() {
  const { vi, t, d } = round, q = round.qs[round.i], v = VERBS[vi];
  const F = fr(v, t, q.p, q.g), E = en(v, t, q.p, q.g);
  const tag = $("qTag");
  tag.hidden = true;
  if (d === 0) {
    current = { prompt: E.show + (v.hint ? " (" + v.hint + ")" : ""), answer: F };
    $("qSub").textContent = ($("optInf").checked ? v.name + " · " : "") + TENSE[t];
    const who = v.only3 ? "it = il" : q.p === 1 ? "you = tu" : q.p === 4 ? "you = vous"
      : q.p === 5 ? "they = " + (q.g === "f" ? "elles" : "ils") : "";
    if (who) { tag.textContent = who; tag.hidden = false; }
  } else {
    current = { prompt: F.show, answer: E };
    $("qSub").textContent = TENSE[t] + " · answer in English";
  }
  $("qPrompt").textContent = current.prompt;
  $("qCount").textContent = (round.i + 1) + " of " + round.qs.length;
  const fb = $("qFb");
  fb.className = "";
  fb.replaceChildren();
  const input = $("qIn");
  input.value = "";
  input.readOnly = false;
  $("qBtn").textContent = "Check";
  phase = "ask";
  input.focus();
}

function check() {
  const input = $("qIn"), val = input.value.trim();
  if (!val) return;
  let ok, note = "";
  if (round.d === 0) {
    const r = checkFr(val, current.answer.accept);
    ok = r === "ok" || (r === "accent" && $("optAccent").checked);
    if (r === "accent") note = ok ? "Watch the accents: " : "Only the accents are off. ";
  } else ok = checkEn(val, current.answer.accept);
  const fb = $("qFb");
  fb.className = ok ? "good" : "bad";
  fb.replaceChildren();
  if (ok && !note) fb.append(el("b", null, "Correct"));
  else fb.append(ok ? "Correct. " + note : note || "Not quite. ", el("br"), el("b", null, current.answer.show));
  if (!ok) round.miss.push({ prompt: current.prompt, answer: current.answer.show, yours: val });
  input.readOnly = true;
  $("qBtn").textContent = round.i + 1 < round.qs.length ? "Next" : "See results";
  phase = "fb";
}

function finish() {
  const { vi, t, d } = round, s = t * 2 + d, n = round.qs.length, m = round.miss.length, old = lvl(vi, s);
  const now = m === 0 ? (old < 2 ? 2 : 3) : m >= 2 ? Math.max(1, old - 1) : Math.max(1, old);
  setLvl(vi, s, now);
  save();
  refresh();
  $("sScore").textContent = (n - m) + " of " + n;
  $("sNote").textContent = VERBS[vi].name + " · " + TENSE[t] + " · " + DIR[d] + ". " +
    (m === 0 ? (now === 3 ? "Passed twice." : "Clean round: this drill is passed.")
             : "A round with no mistakes passes this drill.");
  const list = $("sMiss");
  list.replaceChildren();
  round.miss.forEach(x => {
    const li = el("li");
    li.append(x.prompt + " → ", el("b", null, x.answer), el("br"), "You wrote: ", el("s", null, x.yours));
    list.append(li);
  });
  $("qCard").hidden = true;
  $("qSummary").hidden = false;
  phase = "done";
  $("sNext").focus();
}

$("qForm").addEventListener("submit", e => {
  e.preventDefault();
  if (phase === "ask") check();
  else if (phase === "fb") {
    round.i++;
    if (round.i < round.qs.length) ask(); else finish();
  }
});

"é è ê ë à â ç î ï ô ù û".split(" ").forEach(ch => {
  const b = el("button", null, ch);
  b.type = "button";
  b.onclick = () => {
    const input = $("qIn");
    if (input.readOnly) return;
    const a = input.selectionStart, z = input.selectionEnd;
    input.value = input.value.slice(0, a) + ch + input.value.slice(z);
    input.focus();
    input.setSelectionRange(a + 1, a + 1);
  };
  $("accents").append(b);
});

function next(avoid) {
  const s = pickNext(avoid);
  startRound(s.vi, s.t, s.d);
}
$("practice").addEventListener("submit", e => { e.preventDefault(); next(null); });
$("sNext").onclick = () => next(round);
$("sAgain").onclick = () => startRound(round.vi, round.t, round.d);
$("sBack").onclick = $("qQuit").onclick = () => show("home");

// ---------- backup and reset ----------
const say = t => { $("codeMsg").textContent = t; };
$("copy").onclick = () => {
  const done = () => say("Copied.");
  if (navigator.clipboard) navigator.clipboard.writeText($("code").value).then(done, () => say("Select the code and copy it by hand."));
  else { $("code").select(); say("Select the code and copy it by hand."); }
};
$("loadCode").onclick = () => {
  const keep = encode();
  if (decode($("code").value.trim())) { save(); refresh(); say("Progress loaded."); }
  else { decode(keep); refresh(); say("That code is not valid."); }
};
$("reset").onclick = () => {
  if (!confirm("Clear all progress on this device?")) return;
  prog.fill(0); save(); refresh(); say("Progress cleared.");
};

load();
refresh();
window.FV._round = () => ({ round, current, phase }); // for tests
})();
