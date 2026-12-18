// Lantern Tide hand-in program: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier library.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, canonicalJson } from "./vendor/makefun-game.ts";

const repoRoot: string = dirname(fileURLToPath(import.meta.url));
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const gameDir: string = join(repoRoot, "game");
const screenshotsDir: string = join(repoRoot, "screenshots");

mkdirSync(outputDir, { recursive: true });
cpSync(gameDir, join(outputDir, "game"), { recursive: true });
cpSync(screenshotsDir, join(outputDir, "screenshots"), { recursive: true });

// The dossier text is capped at 163,840 UTF-8 bytes (160 KiB) per the rules.
const dossier: unknown = await buildDossier(repoRoot, { text_max_bytes: 163840 });
let dossierBytes: string | Uint8Array;
if (typeof dossier === "string" || dossier instanceof Uint8Array) {
  dossierBytes = dossier;
} else {
  dossierBytes = canonicalJson(dossier);
}
writeFileSync(join(outputDir, "dossier.json"), dossierBytes);
console.log(`Lantern Tide handed in: game/, screenshots/ and dossier.json written to ${outputDir}`);
