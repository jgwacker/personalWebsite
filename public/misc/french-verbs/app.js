(function () {
"use strict";
const { TIERS, VERBS, fr, en, frInf, enInf, checkFr, checkEn, norm } = window.FV;
const TENSE = ["présent", "passé composé", "imparfait"];
const NS = TENSE.length * 2; // conjugation drills per verb: each tense in two directions
const DIR = ["English → French", "French → English"];
const VMODE = ["multiple choice", "typed", "past infinitive", "multiple choice in the imparfait"];
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

// ---------- progress ----------
// NS drills per verb (slot = tense * 2 + direction). Each drill keeps six bits, one per person,
// set when that form was last answered correctly. Stored as one base-64 character per drill.
const CK = "fvp";
const B64 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";
const prog = new Uint8Array(VERBS.length * NS);
// Vocabulary: six bits per verb, one per quiz (mode 0 multiple choice, 1 typed, 2 typed past infinitive; two directions).
const vocab = new Uint8Array(VERBS.length);
const vocab2 = new Uint8Array(VERBS.length); // mode 3 (multiple choice in the imparfait), two bits per verb
const varr = q => (q.m === 3 ? vocab2 : vocab);
const vbit = q => 1 << ((q.m % 3) * 2 + (q.d === 1 ? 0 : 1));
const hasV = q => !!(varr(q)[q.vi] & vbit(q));
const setV = (q, on) => { if (on) varr(q)[q.vi] |= vbit(q); else varr(q)[q.vi] &= ~vbit(q); };
const full = v => (v.only3 ? 4 : 63);
const mask = (vi, s) => prog[vi * NS + s] & full(VERBS[vi]);
const isSet = (vi, s, p) => !!(prog[vi * NS + s] & (1 << p));
const setBit = (vi, s, p, on) => { if (on) prog[vi * NS + s] |= 1 << p; else prog[vi * NS + s] &= ~(1 << p); };
const bits = m => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; };
// Saved as "3." + six characters per verb + "." + one vocabulary character per verb. "2." had four per verb.
const PER = { 2: 4, 3: 6 };
const encode = () => "3." + Array.from(prog, b => B64[b]).join("") + "." + Array.from(vocab, b => B64[b]).join("") + "." + Array.from(vocab2, b => B64[b]).join("");
function decode(str) {
  if (!str) return false;
  str = str.trim();
  const m2 = /^([23])\.([0-9a-zA-Z_-]+)(?:\.([0-9a-zA-Z_-]*))?(?:\.([0-9a-zA-Z_-]*))?$/.exec(str);
  if (m2) {
    prog.fill(0); vocab.fill(0); vocab2.fill(0);
    const per = PER[m2[1]];
    for (let i = 0; i < m2[2].length; i++) {
      const vi = Math.floor(i / per), s = i % per;
      if (vi < VERBS.length && s < NS) prog[vi * NS + s] = B64.indexOf(m2[2][i]);
    }
    for (let i = 0; i < vocab.length && i < (m2[3] || "").length; i++) vocab[i] = B64.indexOf(m2[3][i]);
    for (let i = 0; i < vocab2.length && i < (m2[4] || "").length; i++) vocab2[i] = B64.indexOf(m2[4][i]);
    return true;
  }
  if (str.slice(0, 2) === "1." && /^([0-9a-f]{2})+$/.test(str.slice(2))) { // first version: a 0-3 level per drill
    prog.fill(0); vocab.fill(0); vocab2.fill(0);
    for (let vi = 0; vi < VERBS.length && vi * 2 + 2 < str.length; vi++) {
      const b = parseInt(str.substr(2 + vi * 2, 2), 16);
      for (let s = 0; s < 4; s++) if (((b >> (s * 2)) & 3) >= 2) prog[vi * NS + s] = full(VERBS[vi]);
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

// ---------- tenses ----------
// Each tense has a checkbox (id tense0, tense1, …). An unchecked tense is left out of every exercise,
// its dots are hidden and it is not counted. Tense 1 (past) also covers the past-infinitive vocabulary quiz.
const tenseOn = t => $("tense" + t).checked;
const activeTenses = () => TENSE.map((_, t) => t).filter(tenseOn);
function saveTenses() {
  const v = TENSE.map((_, t) => (tenseOn(t) ? 1 : 0)).join("");
  const path = location.pathname.replace(/[^/]*$/, "") || "/";
  document.cookie = "fvs=" + v + "; max-age=31536000; path=" + path + "; SameSite=Lax";
  try { localStorage.setItem("fvs", v); } catch (e) {}
}
function loadTenses() {
  let v = (document.cookie.match(/(?:^|; )fvs=([01]*)/) || [])[1];
  if (!v) { try { v = localStorage.getItem("fvs"); } catch (e) {} }
  if (v) TENSE.forEach((_, t) => { if (v[t]) $("tense" + t).checked = v[t] === "1"; });
}
// Vocabulary quiz types: one checkbox each (value = mode). A session mixes every type that is checked.
const kindBoxes = () => [...document.querySelectorAll('input[name="vk"]')];
const kinds = () => kindBoxes().filter(r => r.checked && !r.disabled).map(r => +r.value);
// The checked quiz types are remembered like the tenses (cookie and localStorage "fvk", the checked values).
function saveKinds() {
  const v = kindBoxes().filter(r => r.checked).map(r => r.value).join("") || "-";
  document.cookie = "fvk=" + v + "; max-age=31536000; path=/; SameSite=Lax";
  try { localStorage.setItem("fvk", v); } catch (e) {}
}
function loadKinds() {
  let v = (document.cookie.match(/(?:^|; )fvk=([0-9-]*)/) || [])[1];
  if (!v) { try { v = localStorage.getItem("fvk"); } catch (e) {} }
  if (v) kindBoxes().forEach(r => { r.checked = v.includes(r.value); });
}
const syncKinds = () => { $("vocabBtn").disabled = !kinds().length; };
function applyTenses() {
  syncKinds();
  $("conjBtn").disabled = !TENSE.some((_, t) => tenseOn(t));
  refresh();
}

// ---------- home ----------
const dots = [], vmark = [];
// Each tier can be folded shut from its heading; which ones are shut is remembered (localStorage "fvc").
let folded = "";
try { folded = localStorage.getItem("fvc") || ""; } catch (e) {}
TIERS.forEach((tier, ti) => {
  const sec = el("section", "tier");
  const head = el("div", "head"), body = el("div", "tbody");
  tier.countEl = el("span", "count");
  const h = el("h2"), tog = el("button", "fold");
  tog.type = "button";
  tog.append(el("span", "chev", "▾"), tier.title);
  h.append(tog);
  const setFold = shut => { body.hidden = shut; tog.setAttribute("aria-expanded", String(!shut)); sec.classList.toggle("shut", shut); };
  tog.onclick = () => {
    setFold(!body.hidden);
    folded = folded.replace(String(ti), "") + (body.hidden ? ti : "");
    try { localStorage.setItem("fvc", folded); } catch (e) {}
  };
  setFold(folded.includes(String(ti)));
  head.append(h, tier.countEl);
  const meter = el("div", "meter");
  tier.bar = meter.appendChild(el("i"));
  sec.append(head, meter, body);
  tier.groups.forEach(g => {
    if (g.title) body.append(el("h3", null, g.title));
    const wrap = el("div", "chips");
    g.verbs.forEach(v => {
      const b = el("div", "chip");
      const top = el("span");
      top.append(el("span", "fr", v.name));
      if (v.etre || v.refl) top.append(el("span", "e", "ê"));
      if (v.boot) top.append(el("span", "bt", "b"));
      if (v.soft) top.append(el("span", "sf", v.soft));
      const vd = el("span", "dots"), d = el("span", "dots");
      vd.setAttribute("role", "img");
      d.setAttribute("role", "img");
      vmark[v.id] = Array.from({ length: VMODE.length * 2 }, () => vd.appendChild(el("b")));
      dots[v.id] = Array.from({ length: NS }, () => d.appendChild(el("i")));
      b.append(top, el("span", "en", v.gloss), vd, d);
      b.tabIndex = 0; b.setAttribute("role", "button");
      b.onclick = () => showTable(v);
      b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showTable(v); } };
      wrap.append(b);
    });
    body.append(wrap);
  });
  $("tiers").append(sec);
});

// Dot colour by share complete, in ten steps from orange (just started) to green (all right).
const ramp = share => "hsl(" + Math.round(20 + 115 * Math.ceil(share * 10) / 10) + ", 60%, 45%)";
const slotText = (vi, s) => bits(mask(vi, s)) + " of " + bits(full(VERBS[vi])) + " right";

function refresh() {
  let all = 0, got = 0, words = 0, wordsAll = 0;
  const shown = new Set(kindBoxes().filter(r => r.checked).map(r => +r.value)); // read once: this runs after every answer
  const dsel = $("selDir").value, dirOn = d => dsel === "b" || +dsel === d; // marks for the direction not in scope are hidden
  TIERS.forEach(tier => {
    let n = 0, k = 0, forms = 0, formsGot = 0, w = 0, vt = 0, part = 0;
    tier.groups.forEach(g => g.verbs.forEach(v => {
      let c = 0;
      // squares in display order: each quiz type, English → French then French → English
      const vlabel = [];
      vmark[v.id].forEach((sq, k) => {
        const on = hasV({ vi: v.id, m: k >> 1, d: k & 1 });
        sq.hidden = !shown.has(k >> 1) || !dirOn(k & 1); // only the quiz types that are checked are shown
        wordsAll++;
        if (on) words++;
        if (!sq.hidden) { vt++; if (on) w++; }
        sq.className = on ? "on" : "";
        sq.dataset.tip = "Vocabulary, " + VMODE[k >> 1] + ", " + DIR[k & 1] + ": " + (on ? "right" : "not yet");
        vlabel.push(VMODE[k >> 1] + " " + DIR[k & 1] + ": " + (on ? "right" : "not yet"));
      });
      vmark[v.id][0].parentNode.setAttribute("aria-label", vlabel.join(", "));
      const label = [];
      for (let s = 0; s < NS; s++) {
        dots[v.id][s].hidden = !tenseOn(s >> 1) || !dirOn(s & 1);
        if (dots[v.id][s].hidden) continue;
        n++;
        const m = mask(v.id, s), f = full(v);
        dots[v.id][s].className = m === 0 ? "" : m === f ? "l2" : "l1";
        dots[v.id][s].style.background = m ? ramp(bits(m) / bits(f)) : "";
        dots[v.id][s].dataset.tip = "Conjugation, " + TENSE[s >> 1] + ", " + DIR[s & 1] + ": " + slotText(v.id, s);
        label.push(TENSE[s >> 1] + " " + DIR[s & 1] + ": " + slotText(v.id, s));
        if (m === f) c++;
        forms += bits(f); formsGot += bits(m); part += bits(m) / bits(f);
      }
      dots[v.id][0].parentNode.setAttribute("aria-label", label.join(", "));
      k += c;
    }));
    tier.countEl.textContent = w + " of " + vt + " vocabulary answers · " + k + " of " + n + " conjugation drills";
    // The bar counts every mark shown under the verbs equally: a square is 0 or 1, a dot is its share of persons right.
    tier.bar.style.width = (vt + n ? 100 * (w + part) / (vt + n) : 0) + "%";
    all += n; got += k;
  });
  $("total").textContent = words + " of " + wordsAll + " vocabulary answers right · " + got + " of " + all + " conjugation drills complete";
  if (!$("progress").hidden) renderProgress();
  $("code").value = encode();
}

// Label shown at once when the pointer is over (or a finger taps) a progress mark.
// Clicking a verb shows its full conjugation in every tense.
function showTable(v) {
  $("tName").textContent = v.name;
  $("tGloss").textContent = v.gloss + " · past infinitive: " + frInf(v, true).show + (v.etre || v.refl ? " · takes être" : "") + (v.boot ? " · boot verb" : "") + (v.soft === "g" ? " · keeps an e before a and o" : v.soft ? " · ç before a and o" : "");
  const head = el("tr"), thead = el("thead"), body = el("tbody");
  TENSE.forEach(t => head.append(el("th", null, t)));
  thead.append(head);
  persons(v).forEach(p => {
    const r = el("tr");
    TENSE.forEach((_, t) => r.append(el("td", null, fr(v, t, p, "m").show)));
    body.append(r);
  });
  $("ttab").replaceChildren(thead, body);
  const dlg = $("table");
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
}

// Progress page: one row per test, one column per tier.
function renderProgress() {
  const tab = $("ptab"), cols = TIERS.map(t => [].concat(...t.groups.map(g => g.verbs)));
  cols.push(VERBS);
  const head = el("tr");
  head.append(el("th"));
  TIERS.forEach((t, i) => head.append(el("th", null, "Tier " + (i + 1))));
  head.append(el("th", null, "All"));
  const thead = el("thead"), body = el("tbody");
  thead.append(head);
  const group = name => { const r = el("tr", "grp"), th = el("th", null, name); th.colSpan = cols.length + 1; r.append(th); body.append(r); };
  const row = (name, count) => {
    const r = el("tr");
    r.append(el("th", null, name));
    cols.forEach(vs => {
      let got = 0, all = 0;
      vs.forEach(v => { const c = count(v); got += c[0]; all += c[1]; });
      const td = el("td", null, got + " / " + all), bar = el("div", "pb"), fill = el("i");
      fill.style.width = (all ? 100 * got / all : 0) + "%";
      fill.style.background = got ? ramp(got / all) : "";
      bar.append(fill); td.append(bar); r.append(td);
    });
    body.append(r);
  };
  group("Vocabulary (verbs right)");
  [0, 3, 1, 2].forEach(m => {
    [0, 1].forEach(d => row(VMODE[m] + ", " + DIR[d], v => [hasV({ vi: v.id, m, d }) ? 1 : 0, 1]));
  });
  if (TENSE.some((_, t) => tenseOn(t))) group("Conjugation (forms right)");
  TENSE.forEach((name, t) => {
    if (tenseOn(t)) [0, 1].forEach(d => row(name + ", " + DIR[d], v => [bits(mask(v.id, t * 2 + d)), bits(full(v))]));
  });
  tab.replaceChildren(thead, body);
}

function showTip(e) {
  const tip = $("tip"), t = e.target.closest ? e.target.closest("[data-tip]") : null;
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip;
  tip.hidden = false;
  const r = t.getBoundingClientRect(), half = tip.offsetWidth / 2 + 8;
  tip.style.left = Math.min(Math.max(r.left + r.width / 2, half), window.innerWidth - half) + "px";
  tip.style.top = (r.top - 6) + "px";
}
$("tiers").addEventListener("mouseover", showTip);
$("tiers").addEventListener("click", showTip);
$("tiers").addEventListener("mouseleave", () => { $("tip").hidden = true; });
window.addEventListener("scroll", () => { $("tip").hidden = true; }, { passive: true });

function show(view) {
  $("home").hidden = view !== "home";
  $("quiz").hidden = view !== "quiz";
  $("progress").hidden = view !== "progress";
  window.scrollTo(0, 0);
}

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
  const ts = TENSE.map((_, t) => t).filter(tenseOn);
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
  const ms = kinds(), ds = $("selDir").value === "b" ? [0, 1] : [+$("selDir").value];
  return scoped((tier, todoOnly) => {
    const out = [];
    VERBS.forEach(v => {
      if (tier !== null && v.tier !== tier) return;
      ms.forEach(m => ds.forEach(d => {
        const q = { vi: v.id, vocab: true, m, d };
        if (!todoOnly || !hasV(q)) out.push(q);
      }));
    });
    return out;
  });
}

function startRound(items) {
  round = { i: 0, done: 0, miss: [], qs: shuffle(items.map(q => Object.assign({}, q, { g: Math.random() < 0.5 ? "m" : "f", n: Math.random() < 0.5 ? "s" : "p" }))) };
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
  const mc = !!q.vocab && (q.m === 0 || q.m === 3);
  $("qForm").hidden = mc;
  $("qChoices").hidden = !mc;
  $("subjects").hidden = !!q.vocab || d !== 0;
  $("qCount").textContent = (round.i + 1) + " of " + round.qs.length;
  $("qFb").className = "";
  $("qFb").replaceChildren();
  if (mc) return q.m === 3 ? askImp(q, v) : askVocab(q, v);
  if (q.vocab) setTyped(q, v); else setConj(q, v);
  $("qPrompt").textContent = current.prompt;
  const input = $("qIn");
  input.lang = d === 0 ? "fr" : "en";
  input.value = "";
  input.readOnly = false;
  $("qBtn").textContent = "Check";
  phase = "ask";
  input.focus();
}

// Typed vocabulary: the infinitive ("essayer" / "to try") or the past infinitive ("avoir essayé" / "to have tried").
function setTyped(q, v) {
  const past = q.m === 2, d = q.d, F = frInf(v, past), E = enInf(v, past);
  $("qMeta").textContent = "Vocabulary · " + DIR[d];
  $("accents").hidden = d !== 0;
  $("qSub").textContent = (past ? "past infinitive · " : "") + (d === 0 ? "type the French" : "type the English");
  if (d === 0) {
    let accept = F.accept;
    VERBS.forEach(o => { if (o !== v && o.en.includes(v.en[0])) accept = accept.concat(frInf(o, past).accept); });
    current = { prompt: E.show, answer: { show: F.show, accept }, own: F.accept };
  } else {
    let accept = E.accept; // another verb with the same French form is also right (avoir plu: pleased, rained)
    VERBS.forEach(o => { if (o !== v && frInf(o, past).accept[0] === F.accept[0]) accept = accept.concat(enInf(o, past).accept); });
    current = { prompt: F.show, answer: { show: E.show, accept } };
  }
}

// The note in a verb's definition ("can", "set off") follows the prompt, unless the prompt already says it ("we can").
const withHint = (text, v) => (v.hint && !new RegExp("\\b" + v.hint + "\\b").test(text) ? text + " (" + v.hint + ")" : text);

function setConj(q, v) {
  const { t, d } = q, tag = $("qTag");
  const F = fr(v, t, q.p, q.g, q.n), E = en(v, t, q.p, q.g);
  $("qMeta").textContent = "Conjugation · " + DIR[d];
  $("accents").hidden = d !== 0;
  if (d === 0) {
    // With the French verb hidden, a synonym from the list is also right (aimer for "love", connaître for "know").
    let accept = F.accept;
    VERBS.forEach(o => {
      if (o !== v && o.only3 === v.only3 && o.en.includes(v.en[0])) accept = accept.concat(fr(o, t, q.p, q.g, q.n).accept);
    });
    const wording = E.prompts[Math.floor(Math.random() * E.prompts.length)];
    current = { prompt: withHint(wording, v), answer: { show: F.show, accept }, own: F.accept };
    $("qSub").textContent = TENSE[t];
    // Where the participle agrees (être verbs in the passé composé), say who the subject is: one form is right.
    const agree = t === 1 && (v.etre || v.refl) && !v.noAgree, fem = q.g === "f";
    const gen = fem ? "fem" : "masc";
    // "you" always says which one (informal sing = tu, formal sing or pl = vous); gender is added where it changes the answer.
    const g2 = agree ? " " + gen : "";
    const who = v.only3 ? "it = il"
      : q.p === 0 ? (agree ? "I: sing " + gen : "")
      : q.p === 1 ? "you: informal sing" + g2
      : q.p === 3 ? (agree ? "we: pl " + gen : "")
      : q.p === 4 ? "you: " + (q.n === "p" ? "pl" : "formal sing") + g2
      : q.p === 5 ? "they: pl " + gen : "";
    if (who) { tag.textContent = who; tag.hidden = false; }
  } else {
    current = { prompt: F.show, answer: E };
    $("qSub").textContent = TENSE[t] + " · answer in English";
  }
}

// Multiple choice: a French infinitive with four English meanings, or a meaning with four French verbs.
function askVocab(q, v) {
  const toEn = q.d === 1, text = o => (toEn ? o.gloss : o.name);
  $("qMeta").textContent = "Vocabulary · " + DIR[q.d];
  $("qSub").textContent = toEn ? "What does it mean?" : "Which verb is it?";
  $("accents").hidden = true;
  current = { prompt: toEn ? v.name : v.gloss, answer: { show: text(v) } };
  $("qPrompt").textContent = current.prompt;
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
    b.append(el("kbd", null, String(i + 1)), text(o));
    if (o === v) b.dataset.right = "1";
    b.onclick = () => choose(b, o === v, text(o));
    host.append(b);
  });
  phase = "choose";
  host.firstChild.focus();
}

// Multiple choice in the imparfait: one imparfait form, and the same person of three other verbs.
function askImp(q, v) {
  const pick = a => a[Math.floor(Math.random() * a.length)], toEn = q.d === 1;
  if (q.p === undefined) q.p = pick(persons(v));
  const wording = {}; // one English wording per verb, kept for the whole question
  const eng = o => wording[o.id] || (wording[o.id] = pick(en(o, 2, q.p, q.g).prompts));
  const text = o => (toEn ? eng(o) : fr(o, 2, q.p, q.g).show);
  $("qMeta").textContent = "Vocabulary · " + DIR[q.d];
  $("qSub").textContent = "imparfait · " + (toEn ? "what does it mean?" : "which one is it?");
  $("accents").hidden = true;
  current = { prompt: toEn ? fr(v, 2, q.p, q.g).show : withHint(eng(v), v), answer: { show: text(v) } };
  $("qPrompt").textContent = current.prompt;
  const clash = (a, b) => a.gloss === b.gloss || a.en.some(e => b.en.includes(e));
  const wrong = [];
  for (const o of shuffle(VERBS.slice())) {
    if (wrong.length === 3) break;
    if (o !== v && !o.only3 === !v.only3 && !clash(o, v) && !wrong.some(x => clash(x, o))) wrong.push(o);
  }
  const host = $("qChoices");
  host.replaceChildren();
  shuffle([v].concat(wrong)).forEach((o, i) => {
    const b = el("button", "choice");
    b.type = "button";
    b.append(el("kbd", null, String(i + 1)), text(o));
    if (o === v) b.dataset.right = "1";
    b.onclick = () => choose(b, o === v, text(o));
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
  else fb.append("Not quite. The answer is ", el("b", null, current.answer.show));
  setV(q, ok);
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
  } else ok = q.vocab ? current.answer.accept.includes(norm(val)) : checkEn(val, current.answer.accept);
  const fb = $("qFb");
  fb.className = ok ? "good" : "bad";
  fb.replaceChildren();
  if (ok && !note) fb.append(el("b", null, "Correct"));
  else fb.append(ok ? "Correct. " + note : note || "Not quite. ", el("br"), el("b", null, current.answer.show));
  if (!ok) round.miss.push({ q, prompt: current.prompt, answer: current.answer.show, yours: val });
  round.done++;
  if (q.vocab) setV(q, ok); else setBit(q.vi, q.t * 2 + q.d, q.p, ok);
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

// Buttons that type into the answer box: accented letters, and subject pronouns for conjugation.
function typer(host, label, text) {
  const b = el("button", null, label);
  b.type = "button";
  b.onclick = () => {
    const input = $("qIn");
    if (input.readOnly) return;
    const a = input.selectionStart, z = input.selectionEnd;
    input.value = input.value.slice(0, a) + text + input.value.slice(z);
    input.focus();
    input.setSelectionRange(a + text.length, a + text.length);
  };
  host.append(b);
}
"é è ê ë à â ç î ï ô ù û".split(" ").forEach(ch => typer($("accents"), ch, ch));
"je j' tu il elle nous vous ils elles".split(" ").forEach(s => typer($("subjects"), s, /'$/.test(s) ? s : s + " "));

$("practice").addEventListener("submit", e => { e.preventDefault(); startRound(pickSession()); });
$("vocabBtn").onclick = () => startRound(pickVocab());
$("sNext").onclick = () => startRound(round.qs[0].vocab ? pickVocab() : pickSession());
$("sAgain").onclick = () => startRound(round.miss.map(x => x.q));
$("sBack").onclick = () => show("home");
$("pBack").onclick = () => show("home");
$("tBack").onclick = () => { const dlg = $("table"); if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); };
$("table").onclick = e => { if (e.target === $("table")) $("tBack").onclick(); }; // a click on the backdrop closes it
$("progBtn").onclick = () => { renderProgress(); show("progress"); };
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
  prog.fill(0); vocab.fill(0); vocab2.fill(0); save(); refresh(); say("Progress cleared.");
};

TENSE.forEach((_, t) => { $("tense" + t).onchange = () => { saveTenses(); applyTenses(); }; });
load();
loadTenses();
loadKinds();
kindBoxes().forEach(r => { r.onchange = () => { saveKinds(); syncKinds(); refresh(); }; });
[["rTier", "selTier"], ["rDir", "selDir"]].forEach(([name, sel]) => { // the buttons set the hidden menus the code reads
  document.querySelectorAll('input[name="' + name + '"]').forEach(r => { r.onchange = () => { if (r.checked) $(sel).value = r.value; refresh(); }; });
});
applyTenses();
window.FV._round = () => ({ round, current, phase }); // for tests
window.FV._start = startRound;
})();
