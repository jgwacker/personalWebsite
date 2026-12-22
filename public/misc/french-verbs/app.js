(function () {
"use strict";
const { TIERS, VERBS, fr, en, checkFr, checkEn } = window.FV;
const TENSE = ["présent", "passé composé"];
const DIR = ["English → French", "French → English"];
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

// ---------- progress ----------
// Four drills per verb (slot = tense * 2 + direction). Each drill keeps six bits, one per person,
// set when that form was last answered correctly. Stored as one base-64 character per drill.
const CK = "fvp";
const B64 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";
const prog = new Uint8Array(VERBS.length * 4);
const vocab = new Uint8Array(VERBS.length); // 1 = meaning last answered correctly
const full = v => (v.only3 ? 4 : 63);
const mask = (vi, s) => prog[vi * 4 + s] & full(VERBS[vi]);
const isSet = (vi, s, p) => !!(prog[vi * 4 + s] & (1 << p));
const setBit = (vi, s, p, on) => { if (on) prog[vi * 4 + s] |= 1 << p; else prog[vi * 4 + s] &= ~(1 << p); };
const bits = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; };
const encode = () => "2." + Array.from(prog, b => B64[b]).join("") + "." + Array.from(vocab).join("");
function decode(str) {
  if (!str) return false;
  str = str.trim();
  const m2 = /^2\.([0-9a-zA-Z_-]+)(?:\.([01]*))?$/.exec(str);
  if (m2) {
    prog.fill(0); vocab.fill(0);
    for (let i = 0; i < prog.length && i < m2[1].length; i++) prog[i] = B64.indexOf(m2[1][i]);
    for (let i = 0; i < vocab.length && i < (m2[2] || "").length; i++) vocab[i] = +m2[2][i];
    return true;
  }
  if (str.slice(0, 2) === "1." && /^([0-9a-f]{2})+$/.test(str.slice(2))) { // first version: a 0-3 level per drill
    prog.fill(0); vocab.fill(0);
    for (let vi = 0; vi < VERBS.length && vi * 2 + 2 < str.length; vi++) {
      const b = parseInt(str.substr(2 + vi * 2, 2), 16);
      for (let s = 0; s < 4; s++) if (((b >> (s * 2)) & 3) >= 2) prog[vi * 4 + s] = full(VERBS[vi]);
    }
    return true;
  }
  return false;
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
const dots = [], vmark = [];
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
      vmark[v.id] = d.appendChild(el("b"));
      dots[v.id] = [0, 1, 2, 3].map(() => d.appendChild(el("i")));
      b.append(top, el("span", "en", v.gloss), d);
      b.onclick = () => openVerb(v.id);
      wrap.append(b);
    });
    sec.append(wrap);
  });
  $("tiers").append(sec);
});

const slotText = (vi, s) => bits(mask(vi, s)) + " of " + bits(full(VERBS[vi])) + " right";

function refresh() {
  let all = 0, got = 0, done = 0, words = 0;
  TIERS.forEach(tier => {
    let n = 0, k = 0, forms = 0, formsGot = 0, w = 0;
    tier.groups.forEach(g => g.verbs.forEach(v => {
      let c = 0;
      const label = ["meaning: " + (vocab[v.id] ? "known" : "not yet")];
      vmark[v.id].className = vocab[v.id] ? "on" : "";
      w += vocab[v.id];
      for (let s = 0; s < 4; s++) {
        const m = mask(v.id, s), f = full(v);
        dots[v.id][s].className = m === 0 ? "" : m === f ? "l2" : "l1";
        label.push(TENSE[s >> 1] + " " + DIR[s & 1] + ": " + slotText(v.id, s));
        if (m === f) c++;
        forms += bits(f); formsGot += bits(m);
      }
      dots[v.id][0].parentNode.setAttribute("aria-label", label.join(", "));
      n += 4; k += c;
      if (c === 4) done++;
    }));
    tier.countEl.textContent = w + " of " + (n / 4) + " meanings · " + k + " of " + n + " conjugation drills";
    tier.bar.style.width = (100 * formsGot / forms) + "%";
    all += n; got += k; words += w;
  });
  $("total").textContent = words + " of " + VERBS.length + " meanings known · " + got + " of " + all + " conjugation drills complete";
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
  persons(v).forEach(p => {
    const tr = el("tr");
    tr.append(el("td", null, fr(v, 0, p, "x").show), el("td", null, fr(v, 1, p, "x").show));
    rows.append(tr);
  });
  const host = $("vdDrills");
  host.replaceChildren();
  [0, 1].forEach(t => [0, 1].forEach(d => {
    const b = el("button", "drill");
    b.type = "button";
    b.append(el("span", null, TENSE[t] + " · " + DIR[d]), el("small", null, slotText(vi, t * 2 + d)));
    b.onclick = () => { $("vd").close(); startRound(persons(v).map(p => ({ vi, t, d, p }))); };
    host.append(b);
  }));
  $("vd").showModal();
}
$("vdClose").onclick = () => $("vd").close();

// ---------- quiz ----------
let round = null, phase = "", current = null;

function persons(v) { return v.only3 ? [2] : [0, 1, 2, 3, 4, 5]; }
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A mixed session: every form (verb, tense, direction, person) not yet answered correctly, in random order.
function pickSession() {
  const ts = $("selTense").value === "b" ? [0, 1] : [+$("selTense").value];
  const ds = $("selDir").value === "b" ? [0, 1] : [+$("selDir").value];
  const items = (tier, todoOnly) => {
    const out = [];
    VERBS.forEach((v, vi) => {
      if (tier !== null && v.tier !== tier) return;
      ts.forEach(t => ds.forEach(d => persons(v).forEach(p => {
        if (!todoOnly || !isSet(vi, t * 2 + d, p)) out.push({ vi, t, d, p });
      })));
    });
    return out;
  };
  return scoped(items);
}

// Tier choice shared by both quizzes: items(tier, todoOnly) lists what could be asked.
function scoped(items) {
  const tierSel = $("selTier").value;
  let c = [];
  if (tierSel === "auto") {
    for (const k of [0, 1, 2]) { c = items(k, true); if (c.length) break; }
    if (!c.length) c = items(null, false);
  } else {
    const tier = tierSel === "all" ? null : +tierSel;
    c = items(tier, true);
    if (!c.length) c = items(tier, false);
  }
  return shuffle(c);
}
function pickVocab() {
  return scoped((tier, todoOnly) => VERBS
    .filter(v => (tier === null || v.tier === tier) && (!todoOnly || !vocab[v.id]))
    .map(v => ({ vi: v.id, vocab: true })));
}

function startRound(items) {
  round = { i: 0, done: 0, miss: [], qs: shuffle(items.map(q => Object.assign({}, q, { g: Math.random() < 0.5 ? "m" : "f" }))) };
  $("qCard").hidden = false;
  $("qSummary").hidden = true;
  show("quiz");
  ask();
}

function ask() {
  const q = round.qs[round.i], v = VERBS[q.vi], { t, d } = q;
  const tag = $("qTag");
  tag.hidden = true;
  $("qNext").hidden = true;
  $("qForm").hidden = !!q.vocab;
  $("qChoices").hidden = !q.vocab;
  $("qCount").textContent = (round.i + 1) + " of " + round.qs.length;
  $("qFb").className = "";
  $("qFb").replaceChildren();
  if (q.vocab) return askVocab(q, v);
  const F = fr(v, t, q.p, q.g), E = en(v, t, q.p, q.g);
  $("qMeta").textContent = DIR[d];
  $("accents").hidden = d !== 0;
  $("qIn").lang = d === 0 ? "fr" : "en";
  if (d === 0) {
    // With the French verb hidden, a synonym from the list is also right (aimer for "love", connaître for "know").
    let accept = F.accept;
    if (!$("optInf").checked) VERBS.forEach(o => {
      if (o !== v && o.only3 === v.only3 && o.en.includes(v.en[0])) accept = accept.concat(fr(o, t, q.p, q.g).accept);
    });
    current = { prompt: E.show + (v.hint ? " (" + v.hint + ")" : ""), answer: { show: F.show, accept }, own: F.accept };
    $("qSub").textContent = ($("optInf").checked ? v.name + " · " : "") + TENSE[t];
    const who = v.only3 ? "it = il" : q.p === 1 ? "you = tu" : q.p === 4 ? "you = vous"
      : q.p === 5 ? "they = " + (q.g === "f" ? "elles" : "ils") : "";
    if (who) { tag.textContent = who; tag.hidden = false; }
  } else {
    current = { prompt: F.show, answer: E };
    $("qSub").textContent = TENSE[t] + " · answer in English";
  }
  $("qPrompt").textContent = current.prompt;
  const input = $("qIn");
  input.value = "";
  input.readOnly = false;
  $("qBtn").textContent = "Check";
  phase = "ask";
  input.focus();
}

// Multiple choice: the French infinitive and four English meanings.
function askVocab(q, v) {
  $("qMeta").textContent = "Vocabulary";
  $("qSub").textContent = "What does it mean?";
  $("accents").hidden = true;
  $("qPrompt").textContent = v.name;
  current = { prompt: v.name, answer: { show: v.gloss, accept: [v.gloss] } };
  const clash = (a, b) => a.gloss === b.gloss || a.en.some(e => b.en.includes(e));
  const wrong = [];
  for (const o of shuffle(VERBS.slice())) {
    if (wrong.length === 3) break;
    if (o !== v && !clash(o, v) && !wrong.some(x => clash(x, o))) wrong.push(o);
  }
  const host = $("qChoices");
  host.replaceChildren();
  shuffle([v].concat(wrong)).forEach((o, i) => {
    const b = el("button", "choice");
    b.type = "button";
    b.append(el("kbd", null, String(i + 1)), o.gloss);
    if (o === v) b.dataset.right = "1";
    b.onclick = () => choose(b, o === v, o.gloss);
    host.append(b);
  });
  phase = "choose";
  host.firstChild.focus();
}

function choose(btn, ok, text) {
  if (phase !== "choose") return;
  const q = round.qs[round.i];
  $("qChoices").querySelectorAll("button").forEach(b => {
    b.disabled = true;
    if (b.dataset.right) b.classList.add("right");
  });
  if (!ok) {
    btn.classList.add("wrong");
    round.miss.push({ q, prompt: current.prompt, answer: current.answer.show, yours: text });
  }
  const fb = $("qFb");
  fb.className = ok ? "good" : "bad";
  if (ok) fb.append(el("b", null, "Correct"));
  else fb.append("Not quite. " + current.prompt + " means ", el("b", null, current.answer.show));
  vocab[q.vi] = ok ? 1 : 0;
  round.done++;
  save();
  refresh();
  const nx = $("qNext");
  nx.textContent = round.i + 1 < round.qs.length ? "Next" : "See results";
  nx.hidden = false;
  nx.focus();
  phase = "fb";
}

function advance() {
  round.i++;
  if (round.i < round.qs.length) ask(); else finish();
}

function check() {
  const input = $("qIn"), val = input.value.trim();
  if (!val) return;
  const q = round.qs[round.i];
  let ok, note = "";
  if (q.d === 0) {
    const r = checkFr(val, current.answer.accept);
    ok = r === "ok" || (r === "accent" && $("optAccent").checked);
    if (r === "accent") note = ok ? "Watch the accents: " : "Only the accents are off. ";
    else if (ok && checkFr(val, current.own) === "no") note = "The verb we had in mind: ";
  } else ok = checkEn(val, current.answer.accept);
  const fb = $("qFb");
  fb.className = ok ? "good" : "bad";
  fb.replaceChildren();
  if (ok && !note) fb.append(el("b", null, "Correct"));
  else fb.append(ok ? "Correct. " + note : note || "Not quite. ", el("br"), el("b", null, current.answer.show));
  if (!ok) round.miss.push({ q, prompt: current.prompt, answer: current.answer.show, yours: val });
  round.done++;
  setBit(q.vi, q.t * 2 + q.d, q.p, ok);
  save();
  refresh();
  input.readOnly = true;
  $("qBtn").textContent = round.i + 1 < round.qs.length ? "Next" : "See results";
  phase = "fb";
}

function finish() {
  const n = round.done, m = round.miss.length, left = round.qs.length - n;
  $("sScore").textContent = (n - m) + " of " + n;
  $("sNote").textContent = (left ? "Stopped with " + left + " still to go. " : "") + (m === 0 ? "No mistakes." : "The ones to look at again:");
  const list = $("sMiss");
  list.replaceChildren();
  round.miss.forEach(x => {
    const li = el("li");
    li.append(x.prompt + " → ", el("b", null, x.answer), el("br"), "You wrote: ", el("s", null, x.yours));
    list.append(li);
  });
  $("sAgain").hidden = m === 0;
  $("qCard").hidden = true;
  $("qSummary").hidden = false;
  phase = "done";
  $("sNext").focus();
}

$("qForm").addEventListener("submit", e => {
  e.preventDefault();
  if (phase === "ask") check();
  else if (phase === "fb") advance();
});
$("qNext").onclick = () => { if (phase === "fb") advance(); };
document.addEventListener("keydown", e => {
  if (phase !== "choose" || $("quiz").hidden || !/^[1-4]$/.test(e.key)) return;
  const b = $("qChoices").children[+e.key - 1];
  if (b) { e.preventDefault(); b.click(); }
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

$("practice").addEventListener("submit", e => { e.preventDefault(); startRound(pickSession()); });
$("vocabBtn").onclick = () => startRound(pickVocab());
$("sNext").onclick = () => startRound(round.qs[0].vocab ? pickVocab() : pickSession());
$("sAgain").onclick = () => startRound(round.miss.map(x => x.q));
$("sBack").onclick = () => show("home");
$("qQuit").onclick = () => { if (round && round.done && phase !== "done") finish(); else show("home"); };

// ---------- backup and reset ----------
const say = t => { $("codeMsg").textContent = t; };
$("copy").onclick = () => {
  const done = () => say("Copied.");
  if (navigator.clipboard) navigator.clipboard.writeText($("code").value).then(done, () => say("Select the code and copy it by hand."));
  else { $("code").select(); say("Select the code and copy it by hand."); }
};
$("loadCode").onclick = () => {
  const keep = encode();
  if (decode($("code").value)) { save(); refresh(); say("Progress loaded."); }
  else { decode(keep); refresh(); say("That code is not valid."); }
};
$("reset").onclick = () => {
  if (!confirm("Clear all progress on this device?")) return;
  prog.fill(0); vocab.fill(0); save(); refresh(); say("Progress cleared.");
};

load();
refresh();
window.FV._round = () => ({ round, current, phase }); // for tests
})();
