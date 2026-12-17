import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Frozen competition entry, written byte-for-byte to <output>/entry.txt.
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

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(OUT_DIR, { recursive: true });
console.log("writing entry.txt into", OUT_DIR);
writeFileSync(join(OUT_DIR, "entry.txt"), ENTRY, "utf8");
console.log("wrote entry.txt", ENTRY.length, "chars");
