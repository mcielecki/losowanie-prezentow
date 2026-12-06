// Użycie: node scripts/losuj.mjs losuj | wyczysc
// Losuje pary (nikt nie losuje siebie ani swojej pary z "couples") i zapisuje draw.json.
import { readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";

const mode = process.argv[2] || "losuj";
const root = new URL("..", import.meta.url);
const out = new URL("draw.json", root);

if (mode === "wyczysc") {
  writeFileSync(out, JSON.stringify({ date: null, pairs: [] }, null, 2) + "\n");
  console.log("Wyniki wyczyszczone.");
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
    const pairs = ids.map((id, i) => ({ from: id, to: targets[i] }));
    writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), pairs }, null, 2) + "\n");
    console.log("Wylosowano:", pairs.map(p => `${p.from} -> ${p.to}`).join(", "));
    process.exit(0);
  }
}
console.error("Nie da się wylosować par przy tych wykluczeniach.");
process.exit(1);
