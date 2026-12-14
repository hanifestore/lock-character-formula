// ANCHORLOCK-9 — a reusable AI video formula for a short animated story.
// One fixed formula, written verbatim to entry.txt. Nothing is random,
// nothing depends on the clock or the environment, so every run
// produces the same file byte for byte.
//
// Built to the brief's six blocks, in judge order: (1) reference sheet
// + identity anchors for an original character (Bramble, a palm-sized
// moss fox: nine visual traits, three hex colours, fixed proportions);
// (2) a shot template with {CHAR}{ACTION}{CAMERA}{LIGHT}{STYLE} slots
// and a negative prompt; (3) continuity — fixed seed chain, LoRA and
// IP-Adapter weights, wardrobe/prop/background held, match-frame cuts;
// (4) one cloned voice profile, dialogue timed before animation,
// lip-sync tolerance and per-track levels; (5) numeric QC gates, a
// three-rung repair ladder, upscale/interpolation and export codec +
// bitrate; (6) troubleshooting as symptom -> numeric fix pairs.
// Budget goes to the six brief blocks, not to story scenes.
import { join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";

const LINES = [
  "ANCHORLOCK-9 Bramble, moss fox. 1 LOCK ref-sheet front/¾/profile/back+6 faces+4 poses #808080. Verbatim: folded L ear, amber eyes, cream muzzle/belly #F2E3C6, moss back #4A7C3A, rust 2-tail scarf #C7502B, paw-socks, crescent tail, 2.5 heads, ears 40% head.",
  "2 SHOT {CHAR=LOCK} {ACTION} {CAMERA:35mm eye-level} {LIGHT:5600K 45°} {STYLE:2D gouache} --no extra limbs/outfit swap/text. 1 action/5s.",
  "3 HOLD Flux keyframe seed4217 CFG3.5/28st→LoRA(20 refs,1500st,lr1e-4).85+IP-Adapter.65→i2v seed4217+shot#. Scarf/prop/bg frozen; match-frame cuts.",
  "4 VOICE 1 clone, alto 165Hz 145wpm ±2st. VO first, animate to it; lip-sync ≤40ms, visemes on stress. Dialogue −16LUFS/music −28/ambience −34/SFX −20dBFS, ceiling −1dBTP.",
  "5 QC face≥.92, scarf ΔE≤3, flicker≤2%. Fail→a)IP→.8 same seed b)regen LoRA.95 c)inpaint. Topaz 1080×1920, RIFE 24→48fps; export H.264 16Mbps+AAC192k Rec709.",
  "6 FIX drift→IP+.15; hue→re-pin #C7502B CFG−.5; flicker→denoise.35; lip lag→VO−80ms; paw morph→3s, paws out; bg jump→reuse plate.",
];

const LABELS = ["ANCHORLOCK-9", "2 SHOT", "3 HOLD", "4 VOICE", "5 QC", "6 FIX"];

const FORMULA = LINES.join("\n");

// Gate: UTF-8 text of 1-1000 characters, not only whitespace, plus the
// structure — six lines, each starting with its label, the identity
// anchors and slots present — so a truncated formula can never ship.
function validateFormula(candidate) {
  if (candidate.length < 1 || candidate.length > 1000) {
    throw new Error(`expected a formula of 1-1000 characters, got ${candidate.length}`);
  }
  if (candidate.trim() !== candidate || candidate.trim().length === 0) {
    throw new Error("expected no leading/trailing whitespace and not only whitespace");
  }
  const lines = candidate.split("\n");
  if (lines.length !== LABELS.length) {
    throw new Error(`expected ${LABELS.length} lines, got ${lines.length}`);
  }
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(LABELS[i])) {
      throw new Error(`line ${i + 1} must start with "${LABELS[i]}"`);
    }
  }
  for (const needle of ["{CHAR", "{ACTION}", "{CAMERA", "{LIGHT", "{STYLE", "LoRA", "IP-Adapter", "seed", "#C7502B", "H.264"]) {
    if (!candidate.includes(needle)) throw new Error(`formula is missing ${needle}`);
  }
}

validateFormula(FORMULA);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "entry.txt"), FORMULA, "utf8");
