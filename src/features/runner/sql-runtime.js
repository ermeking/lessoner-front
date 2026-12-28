// COPY of edu-content/tools/sql-runtime.js, version 1.0.0. Do not edit: change it there, then run `pnpm runner:sync`.
/**
 * Reference implementation of SQL exercises (docs/CONTENT-FORMAT-SHARED.md, section 6).
 *
 * This file is copied to edu-web together with harness.js. Change it here first, bump
 * SQL_RUNTIME_VERSION, then update the copy. A classic script, the only global is `createSqlRuntime`.
 *
 * Goes after harness.js: `print` writes to the console that the harness has installed.
 * The student's query is text for SQLite, it is never executed as JavaScript.
 * Every call works on a new database in memory, so the tests do not affect each other.
 *
 *   const runtime = createSqlRuntime({ SQL, code });   // SQL: what initSqlJs() resolves to
 *   runtime.install(globalThis);   // database, rows, columns, after
 *   // ...tests.js...
 *   runtime.print();               // throws when the student's query is wrong
 *   await harness.run();
 */
function createSqlRuntime(options) {
  'use strict';

  const SQL_RUNTIME_VERSION = '1.0.0';
  const MAX_PRINTED = 50;
  const { SQL, code } = options;
  let setup = '';

  /** Runs statements one by one, returns the last one that has columns. */
  function execute(db, sql) {
    let result = null;
    for (const statement of db.iterateStatements(sql)) {
      const columns = Array.from(statement.getColumnNames());
      const rows = [];
      while (statement.step()) rows.push(Array.from(statement.get()));
      if (columns.length > 0) result = { columns, rows };
    }
    return result;
  }

  /** New database → setup → `extra` → the student's query → `then`. */
  function run(extra, then) {
    const db = new SQL.Database();
    try {
      db.exec('PRAGMA foreign_keys = ON');
      db.exec(setup);
      if (extra) db.exec(extra);
      const own = execute(db, code);
      return then ? execute(db, then) : own;
    } catch (error) {
      // Only the message of SQLite is useful, and in Node the error belongs to another context.
      throw Object.assign(new Error(error.message), { name: 'SQL' });
    } finally {
      db.close();
    }
  }

  const api = {
    /** SQL that creates the tables. Called once, at the top of tests.js. */
    database(sql) {
      setup = sql;
    },
    /** Rows of the student's query as arrays. `extra` changes the data first, against ready-made answers. */
    rows(extra) {
      const result = run(extra);
      return result ? result.rows : [];
    },
    /** Names of the columns of the student's query. */
    columns(extra) {
      const result = run(extra);
      return result ? result.columns : [];
    },
    /** Rows of `query` that runs after the student's one: for INSERT, UPDATE, CREATE INDEX. */
    after(query, extra) {
      const result = run(extra, query);
      return result ? result.rows : [];
    },
  };

  const show = (value) => (value === null ? 'NULL' : String(value));

  function toTable({ columns, rows }) {
    const lines = [columns, ...rows.slice(0, MAX_PRINTED).map((row) => row.map(show))];
    const widths = columns.map((_, i) => Math.max(...lines.map((line) => line[i].length)));
    const print = (line) => line.map((cell, i) => cell.padEnd(widths[i])).join(' | ').trimEnd();
    const text = [print(lines[0]), widths.map((width) => '-'.repeat(width)).join('-+-')];
    text.push(...lines.slice(1).map(print));
    if (rows.length > MAX_PRINTED) text.push('…');
    return text.join('\n');
  }

  return {
    version: SQL_RUNTIME_VERSION,
    install(target) {
      Object.assign(target, api);
    },
    /** Prints the result of the student's query to the console of the exercise. */
    print() {
      const result = run();
      if (result) console.log(toTable(result));
    },
  };
}
