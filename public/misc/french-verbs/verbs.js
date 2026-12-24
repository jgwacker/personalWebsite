// Verb data and conjugation engine. Works in the browser (window.FV) and in node (module.exports).
// Line format: name|gloss|english alternates|spec|flags
//   spec: er[:bootStem[:altBootStem]] | ir | re | x:six present forms (or one):past participle[:imparfait stem]
//   flags: e = être in passé composé, 3 = il form only, n = no participle agreement
(function (root) {
"use strict";

const RAW = [
  { title: "Tier 1: the core irregulars",
    goal: "Every person, instantly. These verbs do most of the talking in everyday French, and avoir and être build the passé composé of every other verb.",
    groups: [["", `
être|to be|be|x:suis es est sommes êtes sont:été
avoir|to have|have|x:ai as a avons avez ont:eu
aller|to go|go|x:vais vas va allons allez vont:allé|e
faire|to do, to make|do,make|x:fais fais fait faisons faites font:fait
pouvoir|to be able to (can)|be able to|x:peux peux peut pouvons pouvez peuvent:pu
vouloir|to want|want,wish|x:veux veux veut voulons voulez veulent:voulu
devoir|to have to (must)|have to|x:dois dois doit devons devez doivent:dû
savoir|to know (a fact, how to)|know|x:sais sais sait savons savez savent:su
venir|to come|come|x:viens viens vient venons venez viennent:venu|e
prendre|to take|take|x:prends prends prend prenons prenez prennent:pris
dire|to say, to tell|say,tell|x:dis dis dit disons dites disent:dit
voir|to see|see|x:vois vois voit voyons voyez voient:vu
mettre|to put|put,place,put on|x:mets mets met mettons mettez mettent:mis
partir|to leave (set off)|leave,depart|x:pars pars part partons partez partent:parti|e
sortir|to go out|go out,exit|x:sors sors sort sortons sortez sortent:sorti|e
falloir|to be necessary|be necessary|x:faut:fallu:fall|3`]] },

  { title: "Tier 2: everyday verbs",
    goal: "Use them in speaking and writing without looking anything up.",
    groups: [["Regular -er", `
parler|to speak|speak,talk|er
aimer|to like, to love|like,love|er
trouver|to find|find|er
donner|to give|give|er
penser|to think|think|er
regarder|to watch, to look at|watch,look at,look|er
demander|to ask|ask,ask for,request|er
rester|to stay|stay,remain|er|e
passer|to pass, to spend time|pass,spend,spend time|er
arriver|to arrive|arrive|er|e
entrer|to enter, to come in|enter,come in,go in|er|e
chercher|to look for|look for,search for,seek,search|er
travailler|to work|work|er
jouer|to play|play|er
écouter|to listen to|listen to,listen|er
habiter|to live (somewhere)|live,inhabit,reside|er
manger|to eat|eat|er
acheter|to buy|buy,purchase|er:achèt
commencer|to begin|begin,start,commence|er
appeler|to call|call|er:appell
oublier|to forget|forget|er
aider|to help|help,aid,assist|er
essayer|to try|try,attempt|er:essai:essay
tomber|to fall|fall|er|e
monter|to go up|go up,climb,come up,ascend,mount|er|e`],
    ["Regular -ir and -re", `
finir|to finish|finish,end,complete|ir
choisir|to choose|choose,pick,select|ir
réussir|to succeed|succeed,pass|ir
attendre|to wait for|wait for,wait,await|re
répondre|to answer|answer,reply,respond|re
entendre|to hear|hear|re
vendre|to sell|sell|re
perdre|to lose|lose|re
descendre|to go down|go down,come down,descend,get off|re|e`],
    ["Irregular", `
croire|to believe|believe|x:crois crois croit croyons croyez croient:cru
connaître|to know (a person, a place)|know|x:connais connais connaît connaissons connaissez connaissent:connu
lire|to read|read|x:lis lis lit lisons lisez lisent:lu
écrire|to write|write|x:écris écris écrit écrivons écrivez écrivent:écrit
boire|to drink|drink|x:bois bois boit buvons buvez boivent:bu
vivre|to live|live|x:vis vis vit vivons vivez vivent:vécu
ouvrir|to open|open|x:ouvre ouvres ouvre ouvrons ouvrez ouvrent:ouvert
dormir|to sleep|sleep|x:dors dors dort dormons dormez dorment:dormi
comprendre|to understand|understand,comprehend|x:comprends comprends comprend comprenons comprenez comprennent:compris
apprendre|to learn|learn|x:apprends apprends apprend apprenons apprenez apprennent:appris
devenir|to become|become|x:deviens deviens devient devenons devenez deviennent:devenu|e
revenir|to come back|come back,return|x:reviens reviens revient revenons revenez reviennent:revenu|e
tenir|to hold|hold|x:tiens tiens tient tenons tenez tiennent:tenu
recevoir|to receive|receive,get|x:reçois reçois reçoit recevons recevez reçoivent:reçu`],
    ["Reflexive", `
se lever|to get up|get up,stand up,rise|er:lèv
s'appeler|to be called, to be named|be called,be named|er:appell
se souvenir (de)|to remember|remember,recall|x:souviens souviens souvient souvenons souvenez souviennent:souvenu
se coucher|to go to bed|go to bed|er
se réveiller|to wake up|wake up,awaken|er
s'habiller|to get dressed|get dressed,dress|er
s'amuser|to have fun|have fun,have a good time|er
se dépêcher|to hurry|hurry,hurry up,rush|er`]] },

  { title: "Tier 3: working vocabulary",
    goal: "Know the meaning on sight and conjugate by pattern, even if slowly.",
    groups: [["More -er verbs", `
arrêter|to stop|stop,halt,cease,arrest|er
apporter|to bring (a thing)|bring|er
amener|to bring (a person)|bring|er:amèn
emmener|to take (a person along)|take|er:emmèn
adorer|to love, to adore|love,adore|er
détester|to hate|hate,detest|er
chanter|to sing|sing|er
danser|to dance|dance|er
nager|to swim|swim|er
voyager|to travel|travel,voyage|er
visiter|to visit (a place)|visit|er
marcher|to walk|walk,march|er
fermer|to close|close,shut|er
laisser|to leave (a thing), to let|leave,let|er
montrer|to show|show|er
utiliser|to use|use,utilize,utilise|er
payer|to pay|pay,pay for|er:pai:pay
préférer|to prefer|prefer|er:préfèr
espérer|to hope|hope|er:espèr
envoyer|to send|send|er:envoi
changer|to change|change|er
gagner|to win, to earn|win,earn,gain|er
porter|to wear, to carry|wear,carry|er
étudier|to study|study|er
expliquer|to explain|explain|er
raconter|to tell (a story)|tell,recount,narrate|er
répéter|to repeat|repeat,rehearse|er:répèt
poser|to put down, to ask a question|put down,put,set down,ask,ask a question,pose,place|er
quitter|to leave (a place, a person)|leave,quit|er
rencontrer|to meet|meet,encounter|er
inviter|to invite|invite|er
téléphoner (à)|to phone|phone,call,telephone|er
dîner|to have dinner|have dinner,eat dinner,dine|er
déjeuner|to have lunch|have lunch,eat lunch|er
cuisiner|to cook|cook|er
préparer|to prepare|prepare|er
couper|to cut|cut|er
goûter|to taste|taste,sample|er
commander|to order|order,command|er
coûter|to cost|cost|er|3
dépenser|to spend (money)|spend|er
prêter|to lend|lend,loan|er
emprunter|to borrow|borrow|er
garder|to keep|keep,guard,retain|er
jeter|to throw, to throw away|throw,throw away,toss|er:jett
tirer|to pull|pull,shoot|er
pousser|to push|push|er
toucher|to touch|touch|er
casser|to break|break|er
réparer|to fix|fix,repair|er
nettoyer|to clean|clean|er:nettoi
ranger|to tidy up|tidy up,tidy,put away,arrange,organize,organise|er
laver|to wash|wash|er
tourner|to turn|turn,rotate|er
traverser|to cross|cross,traverse|er
continuer|to continue|continue,carry on|er
rentrer|to go home|go home,come home,return|er|e
retourner|to go back|go back,return|er|e
décider|to decide|decide|er
compter|to count|count|er
dessiner|to draw|draw|er
pleurer|to cry|cry,weep|er
crier|to shout|shout,yell,scream|er
rêver|to dream|dream|er
sembler|to seem|seem,appear|er
ajouter|to add|add|er
enlever|to take off, to remove|take off,remove,take away|er:enlèv
partager|to share|share|er
présenter|to introduce|introduce,present|er
remercier|to thank|thank|er
voler|to fly, to steal|fly,steal,rob|er
durer|to last|last|er
manquer|to miss, to lack|miss,lack|er
sauter|to jump|jump,leap|er
accepter|to accept|accept|er
refuser|to refuse|refuse,decline|er
imaginer|to imagine|imagine|er
vérifier|to check|check,verify|er
discuter|to discuss|discuss,talk,chat|er
deviner|to guess|guess|er
frapper|to hit, to knock|hit,knock,strike|er||200`],
    ["More -ir and -re verbs", `
grandir|to grow up|grow up,grow|ir
réfléchir|to think it over|think it over,think,reflect,ponder,consider|ir
obéir (à)|to obey|obey|ir
remplir|to fill|fill,fill out,fill in|ir
agir|to act|act|ir
guérir|to heal|heal,recover,cure,get better|ir
rendre|to give back|give back,return|re`],
    ["More irregulars", `
conduire|to drive|drive|x:conduis conduis conduit conduisons conduisez conduisent:conduit
construire|to build|build,construct|x:construis construis construit construisons construisez construisent:construit
traduire|to translate|translate|x:traduis traduis traduit traduisons traduisez traduisent:traduit
courir|to run|run|x:cours cours court courons courez courent:couru
mourir|to die|die|x:meurs meurs meurt mourons mourez meurent:mort|e
naître|to be born|be born|x:nais nais naît naissons naissez naissent:né|e
offrir|to offer, to give (a gift)|offer,give|x:offre offres offre offrons offrez offrent:offert
découvrir|to discover|discover,uncover|x:découvre découvres découvre découvrons découvrez découvrent:découvert
servir|to serve|serve|x:sers sers sert servons servez servent:servi
sentir|to smell, to feel|smell,feel,sense|x:sens sens sent sentons sentez sentent:senti
mentir|to lie (tell a lie)|lie|x:mens mens ment mentons mentez mentent:menti
suivre|to follow|follow|x:suis suis suit suivons suivez suivent:suivi
rire|to laugh|laugh|x:ris ris rit rions riez rient:ri
sourire|to smile|smile|x:souris souris sourit sourions souriez sourient:souri
plaire (à)|to please|please|x:plais plais plaît plaisons plaisez plaisent:plu
pleuvoir|to rain|rain|x:pleut:plu:pleuv|3
permettre|to allow, to permit|allow,permit,let|x:permets permets permet permettons permettez permettent:permis
promettre|to promise|promise|x:promets promets promet promettons promettez promettent:promis
battre|to beat|beat,defeat|x:bats bats bat battons battez battent:battu
décrire|to describe|describe|x:décris décris décrit décrivons décrivez décrivent:décrit
éteindre|to turn off|turn off,switch off,put out,extinguish|x:éteins éteins éteint éteignons éteignez éteignent:éteint
peindre|to paint|paint|x:peins peins peint peignons peignez peignent:peint
obtenir|to get, to obtain|get,obtain|x:obtiens obtiens obtient obtenons obtenez obtiennent:obtenu
reconnaître|to recognize|recognize,recognise|x:reconnais reconnais reconnaît reconnaissons reconnaissez reconnaissent:reconnu
disparaître|to disappear|disappear,vanish|x:disparais disparais disparaît disparaissons disparaissez disparaissent:disparu`],
    ["More reflexives", `
se brosser|to brush (teeth, hair)|brush|er
se promener|to take a walk|take a walk,go for a walk,walk,stroll|er:promèn
se reposer|to rest|rest,relax|er
s'asseoir|to sit down|sit down,sit|x:assieds assieds assied asseyons asseyez asseyent:assis
se taire|to be quiet|be quiet,keep quiet,stop talking,be silent,shut up|x:tais tais tait taisons taisez taisent:tu
se tromper|to be wrong|be wrong,make a mistake,be mistaken|er
s'ennuyer|to be bored|be bored,get bored|er:ennui
s'inquiéter|to worry|worry,be worried|er:inquièt
se fâcher|to get angry|get angry,get mad,become angry|er
se marier|to get married|get married,marry|er
s'occuper (de)|to take care of|take care of,look after,take care|er
se demander|to wonder|wonder|er|n
se passer|to happen|happen,occur,take place|er|3
se doucher|to shower|shower,take a shower|er
s'excuser|to apologize|apologize,apologise,say sorry|er
s'endormir|to fall asleep|fall asleep,go to sleep|x:endors endors endort endormons endormez endorment:endormi`]] }
];

// ---------- French ----------
const AVOIR = ["ai", "as", "a", "avons", "avez", "ont"];
const ETRE = ["suis", "es", "est", "sommes", "êtes", "sont"];
const REFL = ["me", "te", "se", "nous", "vous", "se"];
const vow = s => /^[aeiouyhâàéèêëîïôûùœ]/i.test(s);

function buildPresent(inf, spec) {
  const [type, a, b, impStem] = spec.split(":");
  const stem = inf.slice(0, -2);
  if (type === "x") {
    const f = a.split(" ");
    return { pres: (f.length === 1 ? Array(6).fill(f[0]) : f).map(x => [x]), pp: b, impStem };
  }
  if (type === "ir") {
    return { pres: ["is", "is", "it", "issons", "issez", "issent"].map(e => [stem + e]), pp: stem + "i" };
  }
  if (type === "re") {
    return { pres: ["s", "s", "", "ons", "ez", "ent"].map(e => [stem + e]), pp: stem + "u" };
  }
  const nous = /ger$/.test(inf) ? stem + "eons" : /cer$/.test(inf) ? stem.slice(0, -1) + "çons" : stem + "ons";
  const mk = s => [s + "e", s + "es", s + "e", nous, stem + "ez", s + "ent"];
  const main = mk(a || stem), alt = b ? mk(b) : null;
  return { pres: main.map((f, i) => (alt && alt[i] !== f ? [f, alt[i]] : [f])), pp: stem + "é", boot: !!a, soft: /ger$/.test(inf) ? "g" : /cer$/.test(inf) ? "ç" : "" }; // boot: the stem changes outside nous/vous; soft: mangeons, commençons
}

// Imparfait: the nous form of the présent minus -ons, plus -ais -ais -ait -ions -iez -aient.
// Before -ions/-iez, "mange-" drops its e and "commenç-" goes back to c.
function buildImp(nous, stemOverride) {
  const s = stemOverride || (nous === "sommes" ? "ét" : nous.slice(0, -3));
  const soft = /ge$/.test(s) ? s.slice(0, -1) : /ç$/.test(s) ? s.slice(0, -1) + "c" : s;
  return ["ais", "ais", "ait", "ions", "iez", "aient"].map(e => (e[0] === "i" ? soft : s) + e);
}

const VERBS = [];
let nextId = 0;
const TIERS = RAW.map((t, ti) => ({
  title: t.title, goal: t.goal,
  groups: t.groups.map(([title, block]) => ({
    title,
    verbs: block.trim().split("\n").map(line => {
      // A sixth field is a fixed id, for a verb added after progress was first saved: saved progress is stored
      // by id, so a new verb takes the next unused id wherever it sits in the list.
      const [name, gloss, enList, spec, flags = "", fixedId] = line.split("|");
      const refl = /^(se |s')/.test(name);
      const inf = name.replace(/\s+\((de|à)\)$/, "").replace(/^(se |s')/, "");
      const hint = (gloss.match(/\(([^)]*)\)/) || [])[1] || "";
      const v = Object.assign({
        id: fixedId ? +fixedId : nextId++, name, inf, gloss, hint, en: enList.split(","), tier: ti, refl,
        etre: flags.includes("e"), only3: flags.includes("3"), noAgree: flags.includes("n")
      }, buildPresent(inf, spec));
      v.imp = buildImp(v.pres[3][0], v.impStem);
      VERBS[v.id] = v;
      return v;
    })
  }))
}));

// tense: 0 présent, 1 passé composé, 2 imparfait. p: person 0-5. g: "m", "f", or "x" (show both, for tables)
// n: "s" or "p" asks for one exact agreement (g and n say who the subject is: "vous" + f + p = several
// women = "vous êtes allées"). Without n, every agreement is accepted and shown as "allé(e)(s)".
function fr(v, tense, p, g, n) {
  if (v.only3) { p = 2; g = "m"; }
  const subj = ["je", "tu", g === "f" ? "elle" : g === "x" ? "il/elle" : "il", "nous", "vous",
                g === "f" ? "elles" : g === "x" ? "ils/elles" : "ils"][p];
  const join = rest => (subj === "je" && vow(rest) ? "j'" + rest : subj + " " + rest);
  const rf = next => !v.refl ? next
    : (p < 3 || p === 5) && vow(next) ? REFL[p][0] + "'" + next : REFL[p] + " " + next;
  if (tense === 0) {
    const accept = v.pres[p].map(f => join(rf(f)));
    return { show: accept[0], accept };
  }
  if (tense === 2) {
    const f = join(rf(v.imp[p]));
    return { show: f, accept: [f] };
  }
  const be = v.etre || v.refl, aux = (be ? ETRE : AVOIR)[p], pp = v.pp;
  let forms = [pp], show = pp;
  if (be && !v.noAgree) {
    const endsS = /s$/.test(pp);
    const f = pp + "e", mp = endsS ? pp : pp + "s", fp = pp + "es", both = endsS ? pp + "(es)" : pp + "(e)s";
    if (p < 2) { forms = [pp, f]; show = pp + "(e)"; }
    else if (p === 2) { forms = g === "f" ? [f] : [pp]; show = g === "x" ? pp + "(e)" : forms[0]; }
    else if (p === 3) { forms = [mp, fp]; show = both; }
    else if (p === 4) { forms = [pp, f, mp, fp]; show = pp + "(e)(s)"; }
    else { forms = g === "f" ? [fp] : [mp]; show = g === "x" ? both : forms[0]; }
    if (n && g !== "x") {
      const plural = p === 3 || p === 5 || (p === 4 && n === "p");
      forms = [plural ? (g === "f" ? fp : mp) : (g === "f" ? f : pp)];
      show = forms[0];
    }
  }
  return { show: join(rf(aux) + " " + show), accept: forms.map(x => join(rf(aux) + " " + x)) };
}

// ---------- English ----------
const EN_IRR = {
  have: "had had", go: "went gone", do: "did done", make: "made made", know: "knew known", come: "came come",
  take: "took taken", say: "said said", tell: "told told", see: "saw seen", put: "put put", leave: "left left",
  speak: "spoke spoken", find: "found found", give: "gave given", think: "thought thought", spend: "spent spent",
  buy: "bought bought", begin: "began begun", forget: "forgot forgotten", fall: "fell fallen", eat: "ate eaten",
  choose: "chose chosen", hear: "heard heard", sell: "sold sold", lose: "lost lost",
  understand: "understood understood", become: "became become", hold: "held held", read: "read read",
  write: "wrote written", drink: "drank drunk", sleep: "slept slept", get: "got gotten", wake: "woke woken",
  stand: "stood stood", bring: "brought brought", sing: "sang sung", swim: "swam swum", wear: "wore worn",
  pay: "paid paid", send: "sent sent", win: "won won", meet: "met met", cut: "cut cut", cost: "cost cost",
  lend: "lent lent", keep: "kept kept", throw: "threw thrown", break: "broke broken", draw: "drew drawn",
  fly: "flew flown", steal: "stole stolen", grow: "grew grown", drive: "drove driven", build: "built built",
  run: "ran run", feel: "felt felt", beat: "beat beaten", sit: "sat sat", let: "let let", shut: "shut shut",
  show: "showed shown", set: "set set", hit: "hit hit", strike: "struck struck",
  rise: "rose risen", quit: "quit quit", shoot: "shot shot", weep: "wept wept", seek: "sought sought"
};
const EN_ALT = { travel: "travelled", dream: "dreamt", learn: "learnt", smell: "smelt", get: "got", show: "showed" };
const DBL = new Set("stop chat shop plan prefer permit drop cut put sit win swim run get let begin forget set shut hit quit rob occur".split(" "));
const MODAL = { pouvoir: ["can", "could", "could"], devoir: ["must", null, null] };
const BE = ["am", "are", "is", "are", "are", "are"];
// Verbs English does not normally put in the "-ing" form ("I know", not "I am knowing").
const STATIVE = new Set("have|have to|know|want|like|love|adore|hate|detest|prefer|believe|understand|seem|cost|see|hear|remember|recognize|lack|please|last".split("|"));

const dbl = w => (DBL.has(w) ? w + w.slice(-1) : w);
function s3(w) {
  if (w === "have") return "has";
  if (/(s|sh|ch|x|z|o)$/.test(w)) return w + "es";
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "ies";
  return w + "s";
}
function ing(w) {
  if (/ie$/.test(w)) return w.slice(0, -2) + "ying";
  if (/[^e]e$/.test(w)) return w.slice(0, -1) + "ing";
  return dbl(w) + "ing";
}
function regPast(w) {
  if (/e$/.test(w)) return w + "d";
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "ied";
  return dbl(w) + "ed";
}
function pasts(w) {
  const [pa, pp] = EN_IRR[w] ? EN_IRR[w].split(" ") : [regPast(w), regPast(w)];
  const alt = EN_ALT[w] ? [EN_ALT[w]] : [];
  return { past: [pa, ...alt], pp: [pp, ...alt] };
}

function en(v, tense, p, g) {
  if (v.only3) p = 2;
  const subs = v.only3 ? ["it"]
    : [["I"], ["you"], [g === "f" ? "she" : "he", "it"], ["we"], ["you", "you all"], ["they"]][p];
  const preds = [];
  for (const ph of v.en) {
    const sp = ph.indexOf(" "), w = sp < 0 ? ph : ph.slice(0, sp), tail = sp < 0 ? "" : ph.slice(sp);
    if (tense === 0) {
      if (w === "be") preds.push(BE[p] + tail);
      else {
        preds.push((p === 2 ? s3(w) : w) + tail);
        preds.push(BE[p] + " " + ing(w) + tail);
        preds.push((p === 2 ? "does " : "do ") + w + tail);
      }
    } else if (tense === 2) {
      const was = p === 0 || p === 2 ? "was" : "were";
      if (w === "be") preds.push(was + tail, "used to be" + tail, "would be" + tail);
      else {
        preds.push(was + " " + ing(w) + tail, "used to " + w + tail, "would " + w + tail);
        pasts(w).past.forEach(x => preds.push(x + tail));
      }
    } else {
      const have = p === 2 ? "has" : "have";
      if (w === "be") { preds.push((p === 0 || p === 2 ? "was" : "were") + tail); preds.push(have + " been" + tail); }
      else {
        const f = pasts(w);
        f.past.forEach(x => preds.push(x + tail));
        f.pp.forEach(x => preds.push(have + " " + x + tail));
        preds.push("did " + w + tail);
      }
    }
  }
  const m = MODAL[v.name];
  if (m && m[tense]) preds.push(m[tense]);
  const accept = [];
  subs.forEach(s => preds.forEach(q => accept.push((s + " " + q).toLowerCase())));
  // English wordings that all map to this one French form, for use as prompts:
  // "I sing" / "I am singing" for the présent, "I sang" / "I have sung" for the passé composé,
  // "I was singing" / "I used to sing" for the imparfait ("I knew" for verbs with no -ing form).
  const ph = v.en[0], sp = ph.indexOf(" "), w = sp < 0 ? ph : ph.slice(0, sp), tail = sp < 0 ? "" : ph.slice(sp);
  const stative = STATIVE.has(ph) || (w !== "have" && STATIVE.has(w));
  let forms;
  if (tense === 0) {
    forms = w === "be" ? [BE[p] + tail] : [(p === 2 ? s3(w) : w) + tail];
    if (w !== "be" && !stative) forms.push(BE[p] + " " + ing(w) + tail);
    if (m && m[0]) forms.push(m[0]);
  } else if (tense === 2) {
    const was = p === 0 || p === 2 ? "was" : "were";
    if (w === "be") forms = ph === "be born" ? [was + tail] : [was + tail, "used to be" + tail];
    else forms = [stative ? pasts(w).past[0] + tail : was + " " + ing(w) + tail, "used to " + w + tail];
    if (m && m[2]) forms.push(m[2]);
  } else if (w === "be") {
    forms = [(p === 0 || p === 2 ? "was" : "were") + tail];
    if (ph === "be" || ph === "be able to") forms.push((p === 2 ? "has" : "have") + " been" + tail);
  } else {
    const f = pasts(w);
    forms = [f.past[0] + tail, (p === 2 ? "has " : "have ") + f.pp[0] + tail];
  }
  return { show: subs[0] + " " + preds[0], accept, prompts: forms.map(q => subs[0] + " " + q) };
}

// ---------- Infinitives (vocabulary quizzes) ----------
// past false: "essayer" / "to try".  past true: "avoir essayé" / "to have tried".
function frInf(v, past) {
  const prep = (v.name.match(/\((de|à)\)$/) || [])[1];
  const base = v.name.replace(/\s+\((de|à)\)$/, "");
  if (!past) return { show: v.name, accept: prep ? [base, base + " " + prep] : [base] };
  const be = v.etre || v.refl, aux = v.refl ? "s'être" : be ? "être" : "avoir", pp = v.pp;
  let forms = [pp], show = pp;
  if (be && !v.noAgree) {
    forms = [pp, pp + "e", /s$/.test(pp) ? pp : pp + "s", pp + "es"];
    show = pp + "(e)(s)";
  }
  return { show: aux + " " + show, accept: forms.map(x => aux + " " + x) };
}
function enInf(v, past) {
  const accept = [];
  let first = "";
  v.en.forEach((ph, i) => {
    const sp = ph.indexOf(" "), w = sp < 0 ? ph : ph.slice(0, sp), tail = sp < 0 ? "" : ph.slice(sp);
    const list = !past ? [ph] : (w === "be" ? ["been"] : pasts(w).pp).map(x => "have " + x + tail);
    if (i === 0) first = "to " + list[0];
    list.forEach(x => accept.push(x, "to " + x));
  });
  if (!past && MODAL[v.name]) accept.push(MODAL[v.name][0]);
  return { show: past ? first + (v.hint ? " (" + v.hint + ")" : "") : v.gloss, accept };
}

// ---------- Checking ----------
const norm = s => s.trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s*'\s*/g, "'")
  .replace(/[.!?,;]+$/, "").replace(/\s+/g, " ").trim();
const bare = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// "ok", "accent" (right except for accents), or "no"
function checkFr(input, accept) {
  const a = norm(input), acc = accept.map(norm);
  if (acc.includes(a)) return "ok";
  return acc.map(bare).includes(bare(a)) ? "accent" : "no";
}
function checkEn(input, accept) {
  const s = norm(input).replace(/\bi'm\b/, "i am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have");
  return [s.replace(/'s\b/g, " is"), s.replace(/'s\b/g, " has")].some(c => accept.includes(c));
}

const api = { TIERS, VERBS, fr, en, frInf, enInf, checkFr, checkEn, norm };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.FV = api;
})(typeof window !== "undefined" ? window : globalThis);
