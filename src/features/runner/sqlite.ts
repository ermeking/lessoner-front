/** SQLite for the sandbox. It has no network, so the page loads the files and passes them inside. */
export type Sqlite = { glue: string; wasm: ArrayBuffer };

let files: Promise<Sqlite> | undefined;

async function load(url: URL): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname}: ${response.status}`);
  return response;
}

/** About 360 KB over the network, only for the lessons with SQL and once per page. */
export function loadSqlite(): Promise<Sqlite> {
  files ??= Promise.all([
    load(new URL("sql.js/dist/sql-wasm-browser.js", import.meta.url)).then(
      (response) => response.text(),
    ),
    load(new URL("sql.js/dist/sql-wasm-browser.wasm", import.meta.url)).then(
      (response) => response.arrayBuffer(),
    ),
  ]).then(([glue, wasm]) => ({ glue, wasm }));
  // A lost connection must not break the next attempt.
  files.catch(() => (files = undefined));
  return files;
}
