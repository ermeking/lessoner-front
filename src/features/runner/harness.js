// COPY of edu-content/tools/harness.js, version 1.0.0. Do not edit: change it there, then run `pnpm runner:sync`.
/**
 * Reference implementation of the exercise test API (docs/CONTENT-FORMAT-SHARED.md, section 6).
 *
 * This file is copied to edu-web, where it runs inside the sandboxed Web Worker. Change it here first,
 * bump HARNESS_VERSION, then update the copy.
 *
 * It is a classic script without imports or exports: the runner puts it in front of the student's code,
 * and tools/run-exercise.mjs loads it with `vm`. The only global it declares is `createHarness`.
 *
 * Failures are data, not sentences: the site turns them into "Expected 5, received 4" in the language
 * of the interface.
 *
 *   const harness = createHarness({ locale: 'ru' });
 *   harness.install(globalThis);   // test, expect, output, console
 *   // ...student's code, then tests.js...
 *   const { status, results, output } = await harness.run();
 *
 *   status:  'passed' | 'failed'   ('failed' also when no tests were declared)
 *   results: [{ name, passed, failure? }]
 *   failure: { type: 'assertion', matcher, not, received, expected? }
 *          | { type: 'error', name, message }
 *   output:  [{ level: 'log' | 'info' | 'debug' | 'warn' | 'error', text }]
 */
function createHarness(options) {
  'use strict';

  const HARNESS_VERSION = '1.0.0';
  const MAX_ENTRIES = 1000;
  const MAX_TEXT = 10000;
  const MAX_DEPTH = 4;
  const MAX_ITEMS = 100;

  const locale = (options && options.locale) || 'ru';
  const tests = [];
  const entries = [];

  class AssertionFailure extends Error {
    constructor(details) {
      super(details.matcher);
      this.name = 'AssertionFailure';
      this.details = details;
    }
  }

  // ---------- formatting ----------

  function cut(text) {
    return text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) + '…' : text;
  }

  function format(value, depth, parents) {
    if (typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'bigint') return String(value) + 'n';
    if (Object.is(value, -0)) return '-0';
    if (typeof value === 'function') {
      return '[function' + (value.name ? ' ' + String(value.name) : '') + ']';
    }
    if (value === null || typeof value !== 'object') return String(value);
    if (parents.includes(value)) return '[circular]';
    if (value instanceof Error) return value.name + ': ' + value.message;
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
    }
    if (value instanceof RegExp) return String(value);
    if (value instanceof Promise) return '[promise]';

    const isArray = Array.isArray(value);
    if (depth >= MAX_DEPTH) return isArray ? '[…]' : '{…}';

    const inside = parents.concat([value]);
    const show = (item) => format(item, depth + 1, inside);
    const list = (items, print) => {
      const shown = items.slice(0, MAX_ITEMS).map(print);
      if (items.length > MAX_ITEMS) shown.push('…');
      return shown.join(', ');
    };

    if (isArray) return '[' + list(Array.from(value), show) + ']';
    if (value instanceof Set) return 'Set {' + list(Array.from(value), show) + '}';
    if (value instanceof Map) {
      return 'Map {' + list(Array.from(value), (e) => show(e[0]) + ' => ' + show(e[1])) + '}';
    }

    const className = value.constructor && value.constructor.name;
    const prefix = className && className !== 'Object' ? className + ' ' : '';
    const keys = Object.keys(value);
    if (keys.length === 0) return prefix + '{}';
    const printKey = (key) => (/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(key) ? key : JSON.stringify(key));
    return prefix + '{ ' + list(keys, (key) => printKey(key) + ': ' + show(value[key])) + ' }';
  }

  // Getters and proxies of the student's objects may throw while being printed.
  function stringify(value) {
    try {
      return cut(format(value, 0, []));
    } catch {
      return '[object]';
    }
  }

  // ---------- comparison ----------

  function deepEqual(a, b, seen) {
    if (Object.is(a, b)) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    // A pair already being compared higher up is equal unless another branch says otherwise.
    if (seen.some((pair) => pair[0] === a && pair[1] === b)) return true;
    const next = seen.concat([[a, b]]);

    if (a instanceof Date) return Object.is(a.getTime(), b.getTime());
    if (a instanceof RegExp) return String(a) === String(b);
    if (a instanceof Error) return a.name === b.name && a.message === b.message;
    if (Array.isArray(a) && a.length !== b.length) return false;
    if (a instanceof Set) {
      if (a.size !== b.size) return false;
      const rest = Array.from(b);
      return Array.from(a).every((item) => {
        const index = rest.findIndex((other) => deepEqual(item, other, next));
        if (index === -1) return false;
        rest.splice(index, 1);
        return true;
      });
    }
    if (a instanceof Map) {
      return (
        a.size === b.size &&
        Array.from(a).every(([key, value]) => b.has(key) && deepEqual(value, b.get(key), next))
      );
    }

    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && deepEqual(a[key], b[key], next))
    );
  }

  // ---------- expect ----------

  function matchers(received, not) {
    function check(matcher, passed, details) {
      if (passed !== not) return;
      throw new AssertionFailure(
        Object.assign({ type: 'assertion', matcher, not, received: stringify(received) }, details)
      );
    }

    return {
      toBe(expected) {
        check('toBe', Object.is(received, expected), { expected: stringify(expected) });
      },
      toEqual(expected) {
        check('toEqual', deepEqual(received, expected, []), { expected: stringify(expected) });
      },
      toBeTruthy() {
        check('toBeTruthy', Boolean(received));
      },
      toBeFalsy() {
        check('toBeFalsy', !received);
      },
      toContain(expected) {
        let found = false;
        if (typeof received === 'string') {
          found = typeof expected === 'string' && received.includes(expected);
        } else if (Array.isArray(received)) {
          found = received.includes(expected);
        }
        check('toContain', found, { expected: stringify(expected) });
      },
      toThrow() {
        // Not a function is a failure for both forms, or `.not.toThrow()` would pass by accident.
        if (typeof received !== 'function') check('toThrow', not);
        let threw = false;
        try {
          received();
        } catch {
          threw = true;
        }
        check('toThrow', threw);
      },
      toBeCloseTo(expected, digits) {
        const precision = digits === undefined ? 2 : digits;
        const close =
          typeof received === 'number' &&
          (Object.is(received, expected) ||
            Math.abs(received - expected) < Math.pow(10, -precision) / 2);
        check('toBeCloseTo', close, { expected: stringify(expected) });
      },
    };
  }

  function expect(received) {
    return Object.assign(matchers(received, false), { not: matchers(received, true) });
  }

  // ---------- test, output, console ----------

  function test(name, fn) {
    if (!name || typeof name.ru !== 'string' || name.ru.trim() === '') {
      throw new TypeError('test(name, fn): name.ru is required');
    }
    if (typeof fn !== 'function') throw new TypeError('test(name, fn): fn must be a function');
    tests.push({ name: name[locale] || name.ru, fn });
  }

  function output() {
    return entries.filter((entry) => entry.level === 'log').map((entry) => entry.text);
  }

  function write(level) {
    return function () {
      if (entries.length >= MAX_ENTRIES) return;
      const parts = Array.from(arguments, (arg) => (typeof arg === 'string' ? arg : stringify(arg)));
      entries.push({ level, text: cut(parts.join(' ')) });
    };
  }

  const consoleMock = {
    log: write('log'),
    info: write('info'),
    debug: write('debug'),
    warn: write('warn'),
    error: write('error'),
  };

  // ---------- run ----------

  // Student code can throw anything, including null or an object with a throwing `message` getter.
  function describeError(error) {
    try {
      if (error instanceof AssertionFailure) return error.details;
      if (error instanceof Error) {
        return { type: 'error', name: String(error.name), message: cut(String(error.message)) };
      }
    } catch {
      // fall through
    }
    return { type: 'error', name: 'Error', message: stringify(error) };
  }

  async function run() {
    const results = [];
    for (const { name, fn } of tests) {
      try {
        await fn();
        results.push({ name, passed: true });
      } catch (error) {
        results.push({ name, passed: false, failure: describeError(error) });
      }
    }
    const passed = results.length > 0 && results.every((result) => result.passed);
    return { status: passed ? 'passed' : 'failed', results, output: entries.slice() };
  }

  function install(target) {
    Object.assign(target, { test, expect, output });
    // `console` can be read-only for assignment in some environments, defining it always works.
    Object.defineProperty(target, 'console', {
      value: consoleMock,
      configurable: true,
      writable: true,
    });
  }

  return { version: HARNESS_VERSION, install, run, describeError, output: () => entries.slice() };
}
