"use client";

import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { markdown } from "@codemirror/lang-markdown";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import {
  bracketMatching,
  indentUnit,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { EditorState, Prec } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import { useEffect, useRef } from "react";

// Colors come from the theme tokens, so the editor follows the light and dark themes by itself.
// 16px on phones: a smaller font makes iOS zoom the page when the field gets focus.
const theme = EditorView.theme({
  "&": { backgroundColor: "var(--card)", color: "var(--foreground)" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: "var(--font-mono), monospace",
    lineHeight: "1.6",
    minHeight: "9rem",
    maxHeight: "28rem",
  },
  ".cm-content": { padding: "0.75rem 0", caretColor: "var(--foreground)" },
  ".cm-cursor": { borderLeftColor: "var(--foreground)" },
  ".cm-gutters": {
    backgroundColor: "var(--card)",
    color: "var(--muted-foreground)",
    border: "none",
  },
  ".cm-activeLine": { backgroundColor: "var(--code-active-line)" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground":
    { backgroundColor: "var(--code-selection)" },
  "&.cm-focused .cm-matchingBracket": {
    backgroundColor: "var(--code-selection)",
  },
});

export type EditorLanguage = keyof typeof LANGUAGES;

const LANGUAGES = {
  js: () => javascript(),
  sql: () => sql(),
  // Four spaces is the standard of the language.
  python: () => [python(), indentUnit.of("    ")],
  markdown: () => [markdown(), EditorView.lineWrapping],
};

/**
 * Uncontrolled: `initialCode` is read once. To replace the text, give the component a new `key`.
 * Tab is not captured, so a keyboard user can always leave the editor.
 */
export function CodeEditor({
  initialCode,
  label,
  language = "js",
  onChange,
  onRun,
}: {
  initialCode: string;
  label: string;
  /** Markdown wraps long lines. */
  language?: EditorLanguage;
  onChange: (code: string) => void;
  /** Ctrl/Cmd+Enter. */
  onRun?: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onChange, onRun });
  useEffect(() => {
    handlers.current = { onChange, onRun };
  });

  useEffect(() => {
    const view = new EditorView({
      parent: container.current!,
      state: EditorState.create({
        doc: initialCode,
        extensions: [
          Prec.highest(
            keymap.of([
              {
                key: "Mod-Enter",
                run: () => {
                  handlers.current.onRun?.();
                  return Boolean(handlers.current.onRun);
                },
              },
            ]),
          ),
          lineNumbers(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          highlightActiveLine(),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...historyKeymap,
          ]),
          LANGUAGES[language](),
          syntaxHighlighting(classHighlighter),
          theme,
          EditorView.contentAttributes.of({
            "aria-label": label,
            // Phones must not "fix" the code.
            autocapitalize: "off",
            autocorrect: "off",
            spellcheck: "false",
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              handlers.current.onChange(update.state.doc.toString());
            }
          }),
        ],
      }),
    });
    return () => view.destroy();
    // The editor owns its text: `initialCode` and `label` are for the first render only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={container}
      className="border-border focus-within:ring-ring/50 overflow-hidden rounded-lg border text-base focus-within:ring-3 md:text-sm"
    />
  );
}
