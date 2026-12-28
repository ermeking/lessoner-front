// Copies the reference scripts of edu-content into the runner:
//   pnpm runner:sync ../lessoner-content
// `<name>.js` is the readable copy, `<name>-source.ts` is the same text as a string: the runner
// sends it into the sandbox, so it must not go through the bundler.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const FILES = [
  { name: "harness", constant: "HARNESS" },
  { name: "sql-runtime", constant: "SQL_RUNTIME" },
];

const from = process.argv[2];
if (!from) {
  console.error("Usage: pnpm runner:sync <path to edu-content>");
  process.exit(1);
}

const dir = path.join(import.meta.dirname, "../src/features/runner");
for (const { name, constant } of FILES) {
  const original = readFileSync(path.join(from, `tools/${name}.js`), "utf8");
  const version = new RegExp(`${constant}_VERSION = '([^']+)'`).exec(
    original,
  )?.[1];
  if (!version) throw new Error(`No ${constant}_VERSION in ${name}.js`);

  const copy = `// COPY of edu-content/tools/${name}.js, version ${version}. Do not edit: change it there, then run \`pnpm runner:sync\`.\n${original}`;
  writeFileSync(path.join(dir, `${name}.js`), copy);
  writeFileSync(
    path.join(dir, `${name}-source.ts`),
    `// Generated from ${name}.js by \`pnpm runner:sync\`. Do not edit.\nexport const ${constant}_VERSION = ${JSON.stringify(version)};\nexport const ${constant}_SOURCE =\n  ${JSON.stringify(copy)};\n`,
  );
  console.log(`${name}.js ${version} copied`);
}
