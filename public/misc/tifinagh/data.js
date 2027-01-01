// Tifinagh (Neo-Tifinagh, the 33-letter IRCAM alphabet used in Morocco): letters, words, and answer checking.
// Saved progress is stored by item id, and ids follow the order below: add new items at the END of a list of
// their kind's last set, or in a new set after the existing ones. Never insert or reorder.
(function () {
"use strict";

// letter: Tifinagh | Latin (IRCAM) | other spellings accepted | name | how it sounds
const LETTERS = `
ⴰ|a||ya|a as in "father"
ⵉ|i||yi|ee as in "see"
ⵓ|u|ou,oo|yu|oo as in "moon"
ⴻ|e||yey|a short neutral vowel, like the a in "about"
ⴱ|b||yab|b as in "bed"
ⴷ|d||yad|d as in "day"
ⴼ|f||yaf|f as in "far"
ⴳ|g||yag|hard g as in "go"
ⴽ|k||yak|k as in "key"
ⵍ|l||yal|l as in "leaf"
ⵎ|m||yam|m as in "moon"
ⵏ|n||yan|n as in "no"
ⵔ|r||yar|a tapped r, as in Spanish "pero"
ⵙ|s||yas|s as in "sun"
ⵜ|t||yat|t as in "tea"
ⵡ|w||yaw|w as in "we"
ⵢ|y||yay|y as in "yes"
ⵣ|z||yaz|z as in "zoo". This letter is the symbol on the Amazigh flag.
ⵛ|c|sh,ch|yac|sh as in "ship"
ⵊ|j|zh|yaj|the s in "measure", French j
ⵅ|x|kh|yax|ch as in Scottish "loch"
ⵖ|ɣ|gh|yaɣ|like the French r in "Paris"
ⵇ|q||yaq|a k made far back in the throat (Arabic ق)
ⵀ|h||yah|h as in "hat"
ⵃ|ḥ||yaḥ|a strong, breathy h from the throat (Arabic ح)
ⵄ|ɛ|3,ʕ|yaɛ|a voiced squeeze in the throat (Arabic ع)
ⴹ|ḍ||yaḍ|a heavy d, said with the tongue pulled back
ⵟ|ṭ||yaṭ|a heavy t, said with the tongue pulled back
ⵚ|ṣ||yaṣ|a heavy s, said with the tongue pulled back
ⵥ|ẓ||yaẓ|a heavy z, said with the tongue pulled back
ⵕ|ṛ||yaṛ|a heavy r
ⴳⵯ|gʷ|gw|yagʷ|g with rounded lips, as in "Gwen"
ⴽⵯ|kʷ|kw|yakʷ|k with rounded lips, as in "queen"
`.trim().split("\n").map(line => {
  const [tif, lat, alts, name, sound] = line.split("|");
  return { kind: "letter", tif, lat, alts: alts ? alts.split(",") : [], name, sound };
});

const MAP = {};
LETTERS.forEach(l => { MAP[l.lat] = l.tif; });
// Latin (IRCAM spelling) to Tifinagh, letter by letter.
function toTif(lat) {
  let out = "";
  for (let i = 0; i < lat.length; i++) {
    const two = lat.slice(i, i + 2);
    if (MAP[two]) { out += MAP[two]; i++; } else if (lat[i] === " ") out += " "; else {
      if (!MAP[lat[i]]) throw new Error("no letter for " + lat[i] + " in " + lat);
      out += MAP[lat[i]];
    }
  }
  return out;
}

// word: Latin spelling | meaning
const word = line => { const [lat, gloss] = line.split("|"); return { kind: "word", lat, gloss, tif: toTif(lat) }; };
// Every word, in the order it was added. A word's place here fixes its id, which is what saved progress
// is stored by: add new words at the end, never insert, reorder or delete. Grouping into sets is below.
const WORDS = `
azul|hello
tanmmirt|thank you
aman|water
aɣrum|bread
atay|tea
adrar|mountain
tafukt|sun
ayyur|moon, month
ass|day
iḍ|night
abrid|road
taddart|house
tamazirt|homeland, village
argaz|man
tamɣart|woman
aɣyul|donkey
alɣm|camel
tiniri|desert
yan|one
sin|two
kṛaḍ|three
amaziɣ|Amazigh (a Berber person)
tamaziɣt|the Amazigh language
tifinaɣ|Tifinagh (this alphabet)
lmɣrib|Morocco
agadir|Agadir
fas|Fes
mṛṛakc|Marrakech
ṛṛbaṭ|Rabat
ṭanja|Tangier
anfa|Anfa (Casablanca)
mknas|Meknes
tiṭṭawin|Tetouan
accawn|Chefchaouen
ifran|Ifrane
warzazat|Ouarzazate
tinɣir|Tinghir
mrzuga|Merzouga
taṛudant|Taroudant
tassurt|Essaouira
asfi|Safi
aṭlas|Atlas
afus|hand
aḍar|foot
ixf|head
tiṭṭ|eye
imi|mouth
ul|heart
baba|father
imma|mother
asif|river
aẓru|stone, rock
akal|earth, land
ignna|sky
anẓar|rain
adfl|snow
itri|star
aḍu|wind
tizi|mountain pass
ifri|cave
iɣrm|fortified village
ayt|the people of (Aït)
aydi|dog
amucc|cat
ayyis|horse
izm|lion
tazart|figs
azmmur|olives
argan|argan tree
tammnt|honey
tisnt|salt
sksu|couscous
agllid|king
tilelli|freedom
kkuẓ|four
smmus|five
mraw|ten
sḍis|six
sa|seven
tam|eight
tẓa|nine
yan d mraw|eleven
sin d mraw|twelve
kṛaḍ d mraw|thirteen
kkuẓ d mraw|fourteen
smmus d mraw|fifteen
sḍis d mraw|sixteen
sa d mraw|seventeen
tam d mraw|eighteen
tẓa d mraw|nineteen
simraw|twenty
ansuf|welcome
tifawin|good morning
timnsiwin|good evening, good night
manzakin|how are you?
labas|fine, I'm well
ar timlilit|goodbye
ar tufat|see you later
ar askka|see you tomorrow
tanmmirt bahra|thank you very much
bla jmil|you're welcome
ɛafak|please
ssurf iyi|excuse me, sorry
yah|yes
uhu|no
asggʷas ambarki|happy new year
`.trim().split("\n").map(word);
WORDS.forEach((w, i) => { w.id = LETTERS.length + i; });
LETTERS.forEach((l, i) => { l.id = i; });
const BYLAT = {};
WORDS.forEach(w => { BYLAT[w.lat] = w; });
const group = list => list.split(",").map(lat => { if (!BYLAT[lat]) throw new Error("no word " + lat); return BYLAT[lat]; });

const SETS = [
  { short: "Letters 1", title: "Letters: vowels and everyday consonants", items: LETTERS.slice(0, 18) },
  { short: "Letters 2", title: "Letters: sounds English lacks or writes with two letters", items: LETTERS.slice(18, 26) },
  { short: "Letters 3", title: "Letters: heavy and rounded", items: LETTERS.slice(26) },
  { short: "Greetings", title: "Greetings and identity", items: group("azul,ansuf,tifawin,timnsiwin,manzakin,labas,ar timlilit,ar tufat,ar askka,tanmmirt,tanmmirt bahra,bla jmil,ɛafak,ssurf iyi,yah,uhu,asggʷas ambarki,amaziɣ,tamaziɣt,tifinaɣ,lmɣrib,tilelli,agllid") },
  { short: "People", title: "People and body", items: group("argaz,tamɣart,baba,imma,afus,aḍar,ixf,tiṭṭ,imi,ul") },
  { short: "Numbers", title: "Numbers to 20", items: group("yan,sin,kṛaḍ,kkuẓ,smmus,sḍis,sa,tam,tẓa,mraw,yan d mraw,sin d mraw,kṛaḍ d mraw,kkuẓ d mraw,smmus d mraw,sḍis d mraw,sa d mraw,tam d mraw,tẓa d mraw,simraw") },
  { short: "Food", title: "Food and drink", items: group("aman,aɣrum,atay,tazart,azmmur,argan,tammnt,tisnt,sksu") },
  { short: "Nature", title: "Nature and time", items: group("adrar,tafukt,ayyur,ass,iḍ,tiniri,asif,aẓru,akal,ignna,anẓar,adfl,itri,aḍu") },
  { short: "Animals", title: "Animals", items: group("aɣyul,alɣm,aydi,amucc,ayyis,izm") },
  { short: "Places", title: "Home and landscape", items: group("abrid,taddart,tamazirt,tizi,ifri,iɣrm,ayt") },
  { short: "Towns", title: "Towns and regions", items: group("agadir,fas,mṛṛakc,ṛṛbaṭ,ṭanja,anfa,mknas,tiṭṭawin,accawn,ifran,warzazat,tinɣir,mrzuga,taṛudant,tassurt,asfi,aṭlas") }
];
const ITEMS = LETTERS.concat(WORDS);
SETS.forEach((s, si) => s.items.forEach(it => { it.set = si; }));

// What a Latin answer is compared as. Two-letter spellings count (gh = ɣ, kh = x, sh or ch = c, zh = j,
// gw = gʷ), so do 3 and ʕ for ɛ, and "d." for ḍ. With plain = true the dots are ignored (d = ḍ).
const DOT = { d: "ḍ", h: "ḥ", r: "ṛ", s: "ṣ", t: "ṭ", z: "ẓ" };
function norm(s, plain) {
  s = s.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ")
    .replace(/[3ʕεԑ]/g, "ɛ").replace(/γ/g, "ɣ")
    .replace(/gh/g, "ɣ").replace(/kh/g, "x").replace(/sh|ch/g, "c").replace(/zh/g, "j")
    .replace(/([gk])(w|°)/g, "$1ʷ").replace(/([dhrstz])\./g, (m, c) => DOT[c]);
  if (plain) s = s.replace(/[ḍḥṛṣṭẓ]/g, c => ({ ḍ: "d", ḥ: "h", ṛ: "r", ṣ: "s", ṭ: "t", ẓ: "z" })[c]);
  return s;
}
// Is a typed Latin answer right for this item?
function checkLatin(item, typed, plain) {
  const want = [item.lat].concat(item.alts || []).map(x => norm(x, plain));
  return want.includes(norm(typed, plain));
}
// Is a Tifinagh answer (built from the on-screen keys) right?
const checkTif = (item, typed) => typed.replace(/\s+/g, "") === item.tif.replace(/\s+/g, "");

// How a Latin spelling is shown: two letters for the sounds English writes that way (c = sh, x = kh, ɣ = gh).
// Inside the data the one-letter standard spelling stays.
const disp = lat => lat.replace(/c/g, "sh").replace(/x/g, "kh").replace(/ɣ/g, "gh");

const api = { LETTERS, SETS, ITEMS, toTif, norm, checkLatin, checkTif, disp };
if (typeof module !== "undefined") module.exports = api; else window.TF = api;
})();
