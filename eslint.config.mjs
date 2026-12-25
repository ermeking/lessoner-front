import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettierConfig from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettierConfig,
  {
    // Rule 5 of CLAUDE.md: no text in JSX, every string goes through next-intl. Only text between
    // tags is checked (class names and other attributes are strings by nature); a lone full stop
    // after a translated phrase is allowed. The dev pages are a scratch area for developers.
    files: ["src/**/*.tsx"],
    ignores: [
      "src/gen/**",
      "src/app/[[]locale]/dev/**",
      "src/features/dev/**",
      "**/*.test.tsx",
    ],
    rules: {
      "react/jsx-no-literals": [
        "error",
        { noStrings: false, allowedStrings: ["."] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // A copy from edu-content (`pnpm runner:sync`).
    "src/features/runner/harness.js",
  ]),
]);

export default eslintConfig;
