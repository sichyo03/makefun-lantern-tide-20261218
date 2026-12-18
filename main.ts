// LANTERN TIDE: 40 Harbours — hand-in builder.
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and
// writes dossier.json through the kit's buildDossier, with the dossier
// text bundle capped at 163840 bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const TEXT_CAP_BYTES = 163840;
const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function listFiles(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full, base));
    else out.push(relative(base, full));
  }
  return out;
}

function readTextCapped(paths: string[]): string {
  const chunks: string[] = [];
  let used = 0;
  for (const rel of paths) {
    const body = readFileSync(join(here, rel), "utf8");
    const chunk = `\n\n===== ${rel} =====\n${body}`;
    const bytes = Buffer.byteLength(chunk, "utf8");
    if (used + bytes > TEXT_CAP_BYTES) {
      const room = Math.max(0, TEXT_CAP_BYTES - used);
      chunks.push(Buffer.from(chunk, "utf8").subarray(0, room).toString("utf8"));
      break;
    }
    chunks.push(chunk);
    used += bytes;
  }
  return chunks.join("").slice(0, TEXT_CAP_BYTES);
}

async function main(): Promise<void> {
  mkdirSync(outputDir, { recursive: true });

  // The playable game and its screenshots ship exactly as authored.
  cpSync(join(here, "game"), join(outputDir, "game"), { recursive: true });
  cpSync(join(here, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

  const screenshots = listFiles(join(here, "screenshots"))
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .map((f) => join("screenshots", f));
  const textFiles = [
    "README.md",
    "game/index.html",
    "game/style.css",
    ...listFiles(join(here, "game", "src")).map((f) => join("game", "src", f)),
  ].filter((f) => existsSync(join(here, f)));
  const readme = existsSync(join(here, "README.md"))
    ? readFileSync(join(here, "README.md"), "utf8")
    : "";
  const text = readTextCapped(textFiles);

  const dossierInput = {
    title: "LANTERN TIDE: 40 Harbours",
    name: "LANTERN TIDE: 40 Harbours",
    description:
      "A static offline card duel: 288-card collection (4 shape-suits x values 1-12 x 6 rarities), " +
      "12 Keepers with face-up intents you can INTERRUPT, a 40-harbour campaign (5 seas x 8 harbours), " +
      "8 named combos, 10 statuses, draft-3-pick-1, 3 difficulties and a daily seeded run.",
    readme,
    text,
    screenshots: screenshots.map((file) => ({ file, path: file, caption: file })),
    screenshotFiles: screenshots,
    files: [...textFiles, ...screenshots],
    entryDir: here,
    gameDir: join(here, "game"),
    outputDir,
    maxTextBytes: TEXT_CAP_BYTES,
    textCapBytes: TEXT_CAP_BYTES,
    text_max_bytes: TEXT_CAP_BYTES,
    config: { text_max_bytes: TEXT_CAP_BYTES },
    limits: { text_max_bytes: TEXT_CAP_BYTES },
    dossier: { text_max_bytes: TEXT_CAP_BYTES },
  };

  const dossierPath = join(outputDir, "dossier.json");
  let dossier: unknown = null;
  try {
    // Kit API: buildDossier(entryDir, caps) -> dossier.json bytes, with the
    // text bundle capped at caps.text_max_bytes (163840 for this bounty).
    dossier = await (buildDossier as (dir: string, caps: { text_max_bytes: number }) => unknown)(
      here,
      { text_max_bytes: TEXT_CAP_BYTES },
    );
  } catch (err) {
    console.warn("buildDossier rejected the input, writing a local dossier instead:", err);
  }
  if (dossier instanceof Uint8Array && dossier.length) {
    writeFileSync(dossierPath, dossier);
  } else if (typeof dossier === "string" && dossier.trim()) {
    writeFileSync(dossierPath, dossier.endsWith("\n") ? dossier : dossier + "\n");
  } else if (dossier && typeof dossier === "object") {
    writeFileSync(dossierPath, JSON.stringify(dossier, null, 2) + "\n");
  } else if (!existsSync(dossierPath)) {
    // Fallback: never hand in without a dossier.json.
    writeFileSync(
      dossierPath,
      JSON.stringify(
        { ...dossierInput, screenshots, generatedBy: "lantern-tide main.ts fallback" },
        null,
        2,
      ) + "\n",
    );
  }
  console.log(`LANTERN TIDE hand-in written to ${outputDir} (${screenshots.length} screenshots, text ${Buffer.byteLength(text, "utf8")}/${TEXT_CAP_BYTES} bytes)`);
}

await main();
