import { loadAsset } from "./load-asset";

export type Sqlite = { glue: string; wasm: ArrayBuffer };

let files: Promise<Sqlite> | undefined;

/** About 360 KB over the network, only for the lessons with SQL and once per page. */
export function loadSqlite(): Promise<Sqlite> {
  files ??= Promise.all([
    loadAsset(new URL("sql.js/dist/sql-wasm-browser.js", import.meta.url)).then(
      (response) => response.text(),
    ),
    loadAsset(
      new URL("sql.js/dist/sql-wasm-browser.wasm", import.meta.url),
    ).then((response) => response.arrayBuffer()),
  ]).then(([glue, wasm]) => ({ glue, wasm }));
  // A lost connection must not break the next attempt.
  files.catch(() => (files = undefined));
  return files;
}
