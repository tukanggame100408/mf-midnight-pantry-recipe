/**
 * make.fun — Midnight Pantry Rescue Recipe Card
 *
 * Writes the entry card to /output/entry.txt.
 * Contract enforced here: UTF-8, 1..1000 characters, not only whitespace.
 *
 * Run: node main.ts
 */

import { mkdirSync, writeFileSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

// ---------------------------------------------------------------------------
// Entry payload
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const OUT_PATH = join(OUT_DIR, "entry.txt");
const MIN_CHARS = 1;
const MAX_CHARS = 1000;

// UTF-8 is at most 4 bytes per code point, so this bounds the file on disk.
const MAX_BYTES = MAX_CHARS * 4;

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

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

  // A leading BOM would ride along into the file and shift the first character.
  if (text.charCodeAt(0) === 0xfeff) {
    problems.push("entry starts with a UTF-8 BOM");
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

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function errCode(err: unknown): string {
  return (err as { code?: string })?.code ?? "unknown";
}

function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Pre-flight check on the target path. Returns an error string, or null when the
 * path is safe to write: either absent (fresh write) or an existing regular file.
 */
function checkTarget(): string | null {
  try {
    const st = statSync(OUT_PATH);
    if (!st.isFile()) {
      const kind = st.isDirectory() ? "directory" : "non-regular file";
      return `target exists and is a ${kind}`;
    }
    return null;
  } catch (err) {
    // Nothing there yet is the normal first-run case.
    if (errCode(err) === "ENOENT") return null;
    return `cannot stat target (${errCode(err)}): ${(err as Error).message}`;
  }
}

// ---------------------------------------------------------------------------
// Write + verify
// ---------------------------------------------------------------------------

function writeEntry(): number {
  const outDir = dirname(OUT_PATH);

  const targetProblem = checkTarget();
  if (targetProblem !== null) {
    console.error(`write blocked: ${targetProblem}`);
    console.error(`target: ${OUT_PATH}`);
    return 1;
  }

  try {
    mkdirSync(outDir, { recursive: true, mode: 0o755 });
    writeFileSync(OUT_PATH, ENTRY, { encoding: "utf8" });
  } catch (err) {
    // Covers ENOTDIR/EISDIR (entry.txt is a directory), EACCES/EROFS, ENOSPC.
    console.error(`write failed (${errCode(err)}): ${(err as Error).message}`);
    console.error(`target: ${OUT_PATH}`);
    return 1;
  }

  // Read back so the report reflects bytes on disk, not the in-memory string.
  let onDisk: string;
  let byteCount: number;
  try {
    onDisk = readFileSync(OUT_PATH, "utf8");
    byteCount = statSync(OUT_PATH).size;
  } catch (err) {
    console.error(`read-back failed (${errCode(err)}): ${(err as Error).message}`);
    return 1;
  }

  const charCount = Array.from(onDisk).length;

  if (onDisk !== ENTRY) {
    console.error("read-back mismatch: file content differs from ENTRY");
    return 1;
  }

  // The written bytes must match the in-memory UTF-8 encoding exactly.
  const expectedBytes = utf8Bytes(ENTRY);
  if (byteCount !== expectedBytes) {
    console.error(`byte mismatch: on disk ${byteCount}, expected ${expectedBytes}`);
    return 1;
  }

  // Re-run the contract against what actually landed on disk.
  const onDiskProblems = validate(onDisk);
  if (onDiskProblems.length > 0) {
    for (const p of onDiskProblems) console.error(`invalid on-disk entry: ${p}`);
    return 1;
  }

  if (byteCount > MAX_BYTES) {
    console.error(`byte size ${byteCount} exceeds ${MAX_BYTES} (UTF-8 bound)`);
    return 1;
  }

  console.log(`wrote ${OUT_PATH}`);
  console.log(`bytes: ${byteCount}`);
  console.log(`chars: ${charCount}`);
  console.log(`limit: ${MIN_CHARS}..${MAX_CHARS} (ok)`);
  console.log(`lines: ${onDisk.split("\n").length}`);
  console.log(`sha256: ${sha256(onDisk)}`);
  console.log(`verify: read-back identical, utf-8 clean, contract satisfied`);

  // Final verification print: restate the on-disk facts once, flat and greppable.
  const dirMode = (statSync(outDir).mode & 0o777).toString(8).padStart(3, "0");
  console.log(
    `result: PASS — ${charCount} chars / ${byteCount} bytes at ${OUT_PATH} (dir mode ${dirMode})`
  );
  return 0;
}

function main(): number {
  const problems = validate(ENTRY);
  if (problems.length > 0) {
    for (const p of problems) console.error(`invalid entry: ${p}`);
    return 1;
  }

  return writeEntry();
}

process.exitCode = main();
