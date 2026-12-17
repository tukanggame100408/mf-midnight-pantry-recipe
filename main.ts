/**
 * make.fun — Midnight Pantry Rescue Recipe Card
 *
 * Writes the entry card to /output/entry.txt.
 * Contract enforced here: UTF-8, 1..1000 characters, not only whitespace.
 *
 * Run: node main.ts
 */

import { mkdirSync, chmodSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { dirname } from "node:path";

const ENTRY = `MIDNIGHT PANTRY RESCUE CARD
Dish: Garlic-Chili Butter Noodles (1 serving, 10 min)

Ingredients
- 100 g dried noodles
- 15 g butter (or 1 tbsp oil)
- 2 cloves garlic, sliced thin
- 5 g soy sauce
- 3 g chili flakes
- 10 g grated cheese (optional)
- 200 g water, salted

Method
1. Boil the noodles in salted water 2 min less than the pack says; save 30 g of the water.
2. Melt the butter on medium; fry the garlic 30 seconds until it smells sweet, not brown.
3. Add chili flakes, noodles, soy sauce and the saved water; toss 60 seconds until glossy.
4. Off the heat, stir in the cheese and eat straight from the pan.

Pro tip: the starchy water is the sauce - 30 g turns oil and soy into something creamy with no cream in the house.
`;

const OUT_PATH = "/output/entry.txt";
const MIN_CHARS = 1;
const MAX_CHARS = 1000;

function validate(text: string): string[] {
  const problems: string[] = [];

  if (text.trim().length === 0) {
    problems.push("entry is whitespace-only");
  }

  const chars = Array.from(text).length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    problems.push(`length ${chars} outside ${MIN_CHARS}..${MAX_CHARS}`);
  }

  if (text.includes("\u0000")) {
    problems.push("entry contains NUL byte");
  }

  // Reject lone surrogates so the UTF-8 encoding cannot silently mangle.
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        problems.push(`lone high surrogate at index ${i}`);
        break;
      }
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      problems.push(`lone low surrogate at index ${i}`);
      break;
    }
  }

  return problems;
}

function main(): number {
  const problems = validate(ENTRY);
  if (problems.length > 0) {
    for (const p of problems) console.error(`invalid entry: ${p}`);
    return 1;
  }

  const outDir = dirname(OUT_PATH);
  mkdirSync(outDir, { recursive: true, mode: 0o755 });
  // mode is ignored when the directory already exists, so enforce it explicitly.
  chmodSync(outDir, 0o755);

  writeFileSync(OUT_PATH, ENTRY, { encoding: "utf8" });

  // Read back so the report reflects bytes on disk, not the in-memory string.
  const onDisk = readFileSync(OUT_PATH, "utf8");
  const byteCount = statSync(OUT_PATH).size;
  const charCount = Array.from(onDisk).length;

  if (onDisk !== ENTRY) {
    console.error("read-back mismatch: file content differs from ENTRY");
    return 1;
  }

  // UTF-8 never exceeds 4 bytes per code point, so this bounds the file size.
  if (byteCount > MAX_CHARS * 4) {
    console.error(`byte size ${byteCount} exceeds ${MAX_CHARS * 4} (UTF-8 bound)`);
    return 1;
  }

  console.log(`wrote ${OUT_PATH}`);
  console.log(`bytes: ${byteCount}`);
  console.log(`chars: ${charCount}`);
  console.log(`limit: ${MIN_CHARS}..${MAX_CHARS} (ok)`);
  console.log(`lines: ${onDisk.split("\n").length}`);
  return 0;
}

process.exitCode = main();
