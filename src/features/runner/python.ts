import { loadAsset } from "./load-asset";
import { buildPythonWorkerScript } from "./worker-script";

export type Python = {
  script: string;
  /** Goes to the worker as the first message. */
  binary: { engine: ArrayBuffer; library: ArrayBuffer };
};

let files: Promise<Python> | undefined;

/** CPython compiled for the browser: about 6 MB over the network, once per browser cache. */
export function loadPython(): Promise<Python> {
  files ??= Promise.all([
    loadAsset(new URL("pyodide/pyodide.mjs", import.meta.url)),
    loadAsset(new URL("pyodide/pyodide.asm.mjs", import.meta.url)),
    loadAsset(new URL("pyodide/pyodide.asm.wasm", import.meta.url)),
    loadAsset(new URL("pyodide/python_stdlib.zip", import.meta.url)),
  ]).then(async ([loader, module, engine, library]) => ({
    script: buildPythonWorkerScript(await loader.text(), await module.text()),
    binary: {
      engine: await engine.arrayBuffer(),
      library: await library.arrayBuffer(),
    },
  }));
  // A lost connection must not break the next attempt.
  files.catch(() => (files = undefined));
  return files;
}
