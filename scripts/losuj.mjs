// Użycie: node scripts/losuj.mjs losuj | wyczysc | zakoduj
// Losuje pary (nikt nie losuje siebie ani swojej pary z "couples") i zapisuje draw.json.
// Pary są zakodowane (XOR + base64), żeby nie było ich widać po zwykłym otwarciu pliku.
import { readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";

const KEY = "wesolych-swiat";
const encode = obj => {
  const b = Buffer.from(JSON.stringify(obj), "utf8");
  return Buffer.from(b.map((x, i) => x ^ KEY.charCodeAt(i % KEY.length))).toString("base64");
};

const mode = process.argv[2] || "losuj";
const root = new URL("..", import.meta.url);
const out = new URL("draw.json", root);
const save = (date, pairs) =>
  writeFileSync(out, JSON.stringify({ date, code: pairs ? encode(pairs) : null }, null, 2) + "\n");

if (mode === "wyczysc") {
  save(null, null);
  console.log("Wyniki wyczyszczone.");
  process.exit(0);
}
if (mode === "zakoduj") { // jednorazowo: przepisuje stary, jawny draw.json na zakodowany
  const d = JSON.parse(readFileSync(out, "utf8"));
  if (d.pairs) save(d.date, d.pairs);
  console.log("Zakodowano.");
  process.exit(0);
}
if (mode !== "losuj") {
  console.error(`Nieznana akcja: ${mode}`);
  process.exit(1);
}

const { people, couples = [] } = JSON.parse(readFileSync(new URL("people.json", root), "utf8"));
const ids = people.map(p => p.id);
const blocked = new Set();
for (const [a, b] of couples) { blocked.add(`${a}>${b}`); blocked.add(`${b}>${a}`); }
const ok = (from, to) => from !== to && !blocked.has(`${from}>${to}`);

const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

for (let attempt = 0; attempt < 100000; attempt++) {
  const targets = shuffle(ids);
  if (ids.every((id, i) => ok(id, targets[i]))) {
    save(new Date().toISOString(), ids.map((id, i) => ({ from: id, to: targets[i] })));
    console.log("Wylosowano nowe pary (zakodowane w draw.json).");
    process.exit(0);
  }
}
console.error("Nie da się wylosować par przy tych wykluczeniach.");
process.exit(1);
