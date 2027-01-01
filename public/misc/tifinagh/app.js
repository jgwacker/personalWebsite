(function () {
"use strict";
const { LETTERS, SETS, ITEMS, checkLatin, checkTif, disp } = window.TF;
const KIND = ["multiple choice", "typed"];
const DIR = ["Tifinagh → Latin", "Latin → Tifinagh"];
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const label = it => (it.kind !== "word" ? disp(it.lat) : it.lat === it.gloss.toLowerCase() ? it.gloss : disp(it.lat) + " · " + it.gloss);

// ---------- progress: four bits per item (bit = kind * 2 + direction), saved as "1." + one character per item ----------
const B64 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";
const prog = new Uint8Array(ITEMS.length);
const bit = q => 1 << (q.k * 2 + q.d);
const has = q => !!(prog[q.id] & bit(q));
const setBit = (q, on) => { if (on) prog[q.id] |= bit(q); else prog[q.id] &= ~bit(q); };
const encode = () => "1." + Array.from(prog, b => B64[b]).join("");
function decode(str) {
  const m = /^1\.([0-9a-zA-Z_-]*)$/.exec(str || "");
  if (!m) return false;
  prog.fill(0);
  for (let i = 0; i < prog.length && i < m[1].length; i++) prog[i] = B64.indexOf(m[1][i]) & 15;
  return true;
}
function store(name, value) {
  document.cookie = name + "=" + value + "; max-age=31536000; path=" + location.pathname.replace(/[^/]*$/, "") + "; SameSite=Lax";
  try { localStorage.setItem(name, value); } catch (e) {}
}
function fetchStored(name) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  if (m) return m[1];
  try { return localStorage.getItem(name); } catch (e) { return null; }
}
const save = () => store("tfp", encode());

// ---------- settings ----------
const kindBoxes = () => [...document.querySelectorAll('input[name="kind"]')];
const kinds = () => kindBoxes().filter(r => r.checked).map(r => +r.value);
const radio = name => (document.querySelector('input[name="' + name + '"]:checked') || {}).value;
const dirs = () => (radio("rDir") === "b" ? [0, 1] : [+radio("rDir")]);
function saveSettings() { store("tfs", kindBoxes().filter(r => r.checked).map(r => r.value).join("") + "." + radio("rDir") + "." + ($("optPlain").checked ? 1 : 0) + "." + ($("optHard").checked ? 1 : 0)); }
function loadSettings() {
  const v = (fetchStored("tfs") || "").split(".");
  if (v.length < 3) return;
  kindBoxes().forEach(r => { r.checked = v[0].includes(r.value); });
  const r = document.querySelector('input[name="rDir"][value="' + v[1] + '"]');
  if (r) r.checked = true;
  $("optPlain").checked = v[2] === "1";
  $("optHard").checked = v[3] === "1";
}

// ---------- home ----------
SETS.forEach((set, si) => {
  const lab = el("label"), r = el("input");
  r.type = "radio"; r.name = "rSet"; r.value = String(si);
  lab.append(r, " " + set.short);
  $("setBoxes").insertBefore(lab, $("setBoxes").lastElementChild);
});
let folded = "";
try { folded = localStorage.getItem("tfc") || ""; } catch (e) {}
const marks = [];
SETS.forEach((set, si) => {
  const sec = el("section", "tier"), head = el("div", "head"), body = el("div", "tbody");
  const h = el("h2"), tog = el("button", "fold");
  tog.type = "button";
  tog.append(el("span", "chev", "▾"), set.title);
  h.append(tog);
  set.countEl = el("span", "count");
  const setFold = shut => { body.hidden = shut; tog.setAttribute("aria-expanded", String(!shut)); sec.classList.toggle("shut", shut); };
  tog.onclick = () => {
    setFold(!body.hidden);
    folded = folded.replace(String(si), "") + (body.hidden ? si : "");
    try { localStorage.setItem("tfc", folded); } catch (e) {}
  };
  setFold(folded.includes(String(si)));
  head.append(h, set.countEl);
  const meter = el("div", "meter");
  set.bar = meter.appendChild(el("i"));
  const wrap = el("div", "chips");
  set.items.forEach(it => {
    const b = el("div", "chip " + it.kind);
    b.append(el("span", "tf", it.tif), el("span", "en", label(it)));
    const d = el("span", "dots");
    d.setAttribute("role", "img");
    marks[it.id] = [0, 1, 2, 3].map(() => d.appendChild(el("b")));
    b.append(d);
    b.tabIndex = 0; b.setAttribute("role", "button");
    b.onclick = () => showCard(it);
    b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showCard(it); } };
    wrap.append(b);
  });
  body.append(wrap);
  sec.append(head, meter, body);
  $("tiers").append(sec);
});

function refresh() {
  const ks = new Set(kinds()), ds = new Set(dirs());
  let all = 0, got = 0;
  SETS.forEach(set => {
    let n = 0, k = 0;
    set.items.forEach(it => {
      const text = [];
      marks[it.id].forEach((sq, i) => {
        const q = { id: it.id, k: i >> 1, d: i & 1 }, on = has(q);
        all++; if (on) got++;
        sq.hidden = !ks.has(q.k) || !ds.has(q.d); // only what is in scope is shown
        sq.className = on ? "on" : "";
        sq.dataset.tip = KIND[q.k] + ", " + DIR[q.d] + ": " + (on ? "right" : "not yet");
        if (!sq.hidden) { n++; if (on) k++; text.push(sq.dataset.tip); }
      });
      marks[it.id][0].parentNode.setAttribute("aria-label", text.join(", "));
    });
    set.countEl.textContent = k + " of " + n + " answers";
    set.bar.style.width = (n ? 100 * k / n : 0) + "%";
  });
  $("total").textContent = got + " of " + all + " answers right";
  $("startBtn").disabled = !ks.size;
  $("code").value = encode();
  if (!$("progress").hidden) renderProgress();
}

function showCard(it) {
  $("cGlyph").textContent = it.tif;
  $("cName").textContent = it.kind === "letter" ? disp(it.lat) + " (" + it.name + ")" : disp(it.lat);
  $("cText").textContent = it.kind === "letter" ? "Sounds like: " + it.sound : it.gloss;
  const spell = $("cSpell");
  spell.replaceChildren();
  if (it.kind === "word") {
    // spell the word out, one letter at a time
    let rest = it.tif;
    while (rest) {
      const l = LETTERS.find(x => x.tif.length === 2 && rest.startsWith(x.tif)) || LETTERS.find(x => rest.startsWith(x.tif));
      const cell = el("span", "sp");
      cell.append(el("span", "tf", l.tif), el("span", "en", disp(l.lat)));
      spell.append(cell);
      rest = rest.slice(l.tif.length);
    }
  }
  const dlg = $("card");
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
}
$("cClose").onclick = () => { const dlg = $("card"); if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); };
$("card").onclick = e => { if (e.target === $("card")) $("cClose").onclick(); };

// Progress page: one row per test, one column per set.
function renderProgress() {
  const head = el("tr"), thead = el("thead"), body = el("tbody");
  head.append(el("th"));
  SETS.forEach((s, i) => head.append(el("th", null, s.short)));
  head.append(el("th", null, "All"));
  thead.append(head);
  const cols = SETS.map(s => s.items).concat([ITEMS]);
  KIND.forEach((kn, k) => DIR.forEach((dn, d) => {
    const r = el("tr");
    r.append(el("th", null, kn + ", " + dn));
    cols.forEach(items => {
      const g = items.filter(it => has({ id: it.id, k, d })).length;
      const td = el("td", null, g + " / " + items.length), bar = el("div", "pb"), fill = el("i");
      fill.style.width = (100 * g / items.length) + "%";
      bar.append(fill); td.append(bar); r.append(td);
    });
    body.append(r);
  }));
  $("ptab").replaceChildren(thead, body);
}

// hover (or tap) label for one progress mark
function showTip(e) {
  const t = e.target, tip = $("tip");
  if (!t.dataset || !t.dataset.tip) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip;
  tip.hidden = false;
  const r = t.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + "px";
  tip.style.top = Math.max(6, r.top - tip.offsetHeight - 6) + "px";
}
$("tiers").addEventListener("mouseover", showTip);
$("tiers").addEventListener("mouseout", () => { $("tip").hidden = true; });
window.addEventListener("scroll", () => { $("tip").hidden = true; }, { passive: true });

function show(view) {
  ["home", "quiz", "progress"].forEach(v => { $(v).hidden = v !== view; });
  window.scrollTo(0, 0);
}

// ---------- sessions ----------
let round = null, current = null, phase = "idle";

// Everything not yet right, for the checked quiz types and the chosen direction. "Next unfinished set"
// stays in the first set that still has something left.
function pickSession() {
  const ks = kinds(), ds = dirs(), scope = radio("rSet");
  const build = (set, todoOnly) => {
    const out = [];
    ITEMS.forEach(it => {
      if (set !== null && it.set !== set) return;
      ks.forEach(k => ds.forEach(d => { const q = { id: it.id, k, d }; if (!todoOnly || !has(q)) out.push(q); }));
    });
    return out;
  };
  if (scope === "auto") {
    for (let s = 0; s < SETS.length; s++) { const qs = build(s, true); if (qs.length) return qs; }
    return build(0, false);
  }
  const set = scope === "all" ? null : +scope, todo = build(set, true);
  return todo.length ? todo : build(set, false);
}

// Harder wrong choices for a word: up to two real words of about the same length (one letter more or less)
// with the same first and last letter, then made-up spellings of the answer with one inside letter changed.
const SINGLE = LETTERS.filter(l => l.tif.length === 1), VOWELS = "aiue";
function lookalikes(it) {
  const a = [...it.tif], n = a.length;
  const out = shuffle(ITEMS.filter(o => {
    if (o.kind !== "word" || o === it) return false;
    const x = [...o.tif];
    return Math.abs(x.length - n) <= 1 && x[0] === a[0] && x[x.length - 1] === a[n - 1];
  })).slice(0, 2);
  const taken = new Set(ITEMS.map(o => o.tif));
  for (let tries = 0; out.length < 3 && tries < 200; tries++) {
    const inside = a.map((c, k) => k).filter(k => a[k] !== " " && a[k] !== "ⵯ" && a[k + 1] !== "ⵯ" && (n < 3 || (k > 0 && k < n - 1)));
    const pos = inside[Math.floor(Math.random() * inside.length)];
    const old = SINGLE.find(l => l.tif === a[pos]);
    const swap = shuffle(SINGLE.filter(l => l !== old && VOWELS.includes(l.lat) === VOWELS.includes(old.lat)))[0];
    const b = a.slice(); b[pos] = swap.tif;
    const tif = b.join("");
    if (taken.has(tif)) continue;
    taken.add(tif);
    out.push({ tif, lat: b.map(c => (c === " " ? " " : c === "ⵯ" ? "ʷ" : SINGLE.find(l => l.tif === c).lat)).join("") });
  }
  return out;
}

function startRound(items) {
  if (!items.length) return;
  round = { i: 0, done: 0, miss: [], qs: shuffle(items.map(q => Object.assign({}, q))) };
  show("quiz");
  $("qCard").hidden = false; $("qSummary").hidden = true;
  ask();
}

function ask() {
  const q = round.qs[round.i], it = ITEMS[q.id], toLatin = q.d === 0, mc = q.k === 0;
  $("qCount").textContent = (round.i + 1) + " of " + round.qs.length;
  $("qMeta").textContent = (it.kind === "letter" ? "Letter" : "Word") + " · " + DIR[q.d];
  $("qFb").textContent = ""; $("qFb").className = "";
  $("qNext").hidden = true;
  const p = $("qPrompt");
  p.textContent = toLatin ? it.tif : label(it);
  p.className = toLatin ? "tf big" : "big";
  $("qChoices").hidden = !mc; $("qForm").hidden = mc;
  $("latKeys").hidden = mc || !toLatin; $("tifKeys").hidden = mc || toLatin;
  current = { it, show: toLatin ? label(it) : it.tif };
  if (mc) {
    $("qSub").textContent = toLatin ? (it.kind === "letter" ? "Which letter is it?" : "Which word is it?") : "Which one is it written?";
    // wrong choices: three others of the same kind, none sharing this item's spelling
    const hard = it.kind === "word" && $("optHard").checked;
    const pool = hard ? lookalikes(it) : shuffle(ITEMS.filter(o => o.kind === it.kind && o !== it && o.lat !== it.lat)).slice(0, 3);
    const host = $("qChoices");
    host.replaceChildren();
    shuffle([it].concat(pool)).forEach((o, i) => {
      const b = el("button", "choice");
      b.type = "button";
      b.append(el("kbd", null, String(i + 1)), el("span", toLatin ? "" : "tf", toLatin ? (hard ? disp(o.lat) : label(o)) : o.tif));
      if (o === it) b.dataset.right = "1";
      b.onclick = () => choose(b, o === it);
      host.append(b);
    });
    phase = "choose";
    host.firstChild.focus();
  } else {
    $("qSub").textContent = toLatin ? "Type it in Latin letters" : "Build it with the keys below";
    const inp = $("qIn");
    inp.value = ""; inp.readOnly = false; inp.className = toLatin ? "" : "tf";
    inp.setAttribute("aria-label", toLatin ? "Your answer in Latin letters" : "Your answer in Tifinagh");
    $("qBtn").textContent = "Check";
    phase = "ask";
    inp.focus();
  }
}

function settle(ok) {
  const q = round.qs[round.i], fb = $("qFb");
  setBit(q, ok); save();
  round.done++;
  if (!ok) round.miss.push({ q, prompt: $("qPrompt").textContent, tf: q.d === 0, answer: current.show });
  fb.className = ok ? "good" : "bad";
  fb.replaceChildren(ok ? "Right: " : "Not quite: ", el("b", q.d === 1 ? "tf" : "", current.show));
  refresh();
}
function choose(btn, ok) {
  if (phase !== "choose") return;
  [...$("qChoices").children].forEach(b => { b.disabled = true; if (b.dataset.right) b.classList.add("right"); });
  if (!ok) btn.classList.add("wrong");
  settle(ok);
  phase = "answered";
  $("qNext").hidden = false; $("qNext").focus();
}
function check() {
  const q = round.qs[round.i], val = $("qIn").value;
  if (!val.trim()) return;
  settle(q.d === 0 ? checkLatin(current.it, val, $("optPlain").checked) : checkTif(current.it, val));
  $("qIn").readOnly = true;
  $("qBtn").textContent = "Next";
  phase = "answered";
  $("qBtn").focus();
}
function advance() {
  round.i++;
  if (round.i >= round.qs.length) finish(); else ask();
}
function finish() {
  phase = "done";
  $("qCard").hidden = true; $("qSummary").hidden = false;
  const right = round.done - round.miss.length, left = round.qs.length - round.done;
  $("sScore").textContent = right + " of " + round.done;
  $("sNote").textContent = left ? left + " still to go in this session." : round.miss.length ? "" : "Everything in this session was right.";
  const list = $("sMiss");
  list.replaceChildren();
  round.miss.forEach(m => {
    const li = el("li");
    li.append(el("span", m.tf ? "tf" : "", m.prompt), " → ", el("b", m.tf ? "" : "tf", m.answer));
    list.append(li);
  });
  $("sAgain").hidden = !round.miss.length;
  $("sNext").focus();
}

$("qForm").addEventListener("submit", e => { e.preventDefault(); if (phase === "ask") check(); else if (phase === "answered") advance(); });
$("qNext").onclick = advance;
$("qQuit").onclick = () => { if (round && round.done && phase !== "done") finish(); else show("home"); };
$("sBack").onclick = () => show("home");
$("sNext").onclick = () => startRound(pickSession());
$("sAgain").onclick = () => startRound(round.miss.map(m => m.q));
$("startBtn").onclick = () => startRound(pickSession());
$("progBtn").onclick = () => { renderProgress(); show("progress"); };
$("pBack").onclick = () => show("home");
document.addEventListener("keydown", e => {
  if (phase !== "choose" || $("quiz").hidden || !/^[1-4]$/.test(e.key)) return;
  const b = $("qChoices").children[+e.key - 1];
  if (b) { e.preventDefault(); b.click(); }
});

// on-screen keys: Latin letters that are not on a keyboard, and the whole Tifinagh alphabet
function keyRow(host, chars, cls) {
  chars.forEach(c => {
    const b = el("button", cls, c === "⌫" ? "⌫" : c);
    b.type = "button";
    if (c === "⌫") b.setAttribute("aria-label", "Delete the last letter");
    b.onclick = () => {
      const inp = $("qIn");
      if (inp.readOnly) return;
      if (c === "⌫") inp.value = inp.value.replace(/.[ⵯ]?$/u, ""); else inp.value += c;
      inp.focus();
    };
    host.append(b);
  });
}
keyRow($("latKeys"), ["ḍ", "ḥ", "ṛ", "ṣ", "ṭ", "ẓ", "ɛ", "ʷ"], "");
keyRow($("tifKeys"), LETTERS.filter(l => l.tif.length === 1).map(l => l.tif).concat(["ⵯ", "⌫"]), "tf");

// ---------- settings, backup, start ----------
kindBoxes().forEach(r => { r.onchange = () => { saveSettings(); refresh(); }; });
document.querySelectorAll('input[name="rDir"]').forEach(r => { r.onchange = () => { saveSettings(); refresh(); }; });
$("optPlain").onchange = saveSettings;
$("optHard").onchange = saveSettings;
const say = t => { $("codeMsg").textContent = t; };
$("copy").onclick = () => { $("code").select(); try { navigator.clipboard.writeText($("code").value); say("Copied."); } catch (e) { say("Select the code and copy it."); } };
$("loadCode").onclick = () => { if (decode($("code").value.trim())) { save(); refresh(); say("Progress loaded."); } else { say("That code was not recognised."); refresh(); } };
$("reset").onclick = () => { if (!confirm("Clear all progress on this device?")) return; prog.fill(0); save(); refresh(); say("Progress cleared."); };

decode(fetchStored("tfp"));
loadSettings();
save();
refresh();
window.TF._round = () => ({ round, current, phase }); // for tests
window.TF._start = startRound;
})();
