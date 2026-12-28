import type { RuntimeKey } from "@/gen/types";
import type { EditorLanguage } from "@/shared/ui/code-editor";

/** The language of the student's code. */
export const EDITOR_LANGUAGE: Record<RuntimeKey, EditorLanguage> = {
  JS: "js",
  SQL: "sql",
  PYTHON: "python",
};
