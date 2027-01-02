// Copies the reference scripts of edu-content into the runner:
//   pnpm runner:sync ../lessoner-content
// Each file is copied as it is, to be read, and as a string in `<name>-source.ts`: the runner
// sends it into the sandbox, so it must not go through the bundler.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const FILES = [
  { file: "harness.js", constant: "HARNESS", comment: "//" },
  { file: "sql-runtime.js", constant: "SQL_RUNTIME", comment: "//" },
  { file: "text-runtime.js", constant: "TEXT_RUNTIME", comment: "//" },
  { file: "python_harness.py", constant: "PYTHON_HARNESS", comment: "#" },
];

const from = process.argv[2];
if (!from) {
  console.error("Usage: pnpm runner:sync <path to edu-content>");
  process.exit(1);
}

const dir = path.join(import.meta.dirname, "../src/features/runner");
for (const { file, constant, comment } of FILES) {
  const original = readFileSync(path.join(from, `tools/${file}`), "utf8");
  const version = /_VERSION = '([^']+)'/.exec(original)?.[1];
  if (!version) throw new Error(`No version in ${file}`);

  const copy = `${comment} COPY of edu-content/tools/${file}, version ${version}. Do not edit: change it there, then run \`pnpm runner:sync\`.\n${original}`;
  writeFileSync(path.join(dir, file), copy);
  writeFileSync(
    path.join(dir, `${file.replace(/\.\w+$/, "").replace("_", "-")}-source.ts`),
    `// Generated from ${file} by \`pnpm runner:sync\`. Do not edit.\nexport const ${constant}_VERSION = ${JSON.stringify(version)};\nexport const ${constant}_SOURCE =\n  ${JSON.stringify(copy)};\n`,
  );
  console.log(`${file} ${version} copied`);
}
