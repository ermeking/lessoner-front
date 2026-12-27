// Copies tools/harness.js from a checkout of edu-content into the runner:
//   pnpm runner:sync ../lessoner-content
// `harness.js` is the readable copy, `harness-source.ts` is the same text as a string: the runner
// sends it into the sandbox, so it must not go through the bundler.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const from = process.argv[2];
if (!from) {
  console.error("Usage: pnpm runner:sync <path to edu-content>");
  process.exit(1);
}

const dir = path.join(import.meta.dirname, "../src/features/runner");
const original = readFileSync(path.join(from, "tools/harness.js"), "utf8");
const version = /HARNESS_VERSION = '([^']+)'/.exec(original)?.[1];
if (!version) throw new Error("No HARNESS_VERSION in harness.js");

const copy = `// COPY of edu-content/tools/harness.js, version ${version}. Do not edit: change it there, then run \`pnpm runner:sync\`.\n${original}`;
writeFileSync(path.join(dir, "harness.js"), copy);
writeFileSync(
  path.join(dir, "harness-source.ts"),
  `// Generated from harness.js by \`pnpm runner:sync\`. Do not edit.\nexport const HARNESS_VERSION = ${JSON.stringify(version)};\nexport const HARNESS_SOURCE =\n  ${JSON.stringify(copy)};\n`,
);
console.log(`harness.js ${version} copied`);
