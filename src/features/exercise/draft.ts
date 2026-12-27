const key = (exerciseId: string) => `draft:${exerciseId}`;

// Storage can be full or forbidden (private mode): the exercise works without it.

export function loadDraft(exerciseId: string): string | null {
  try {
    return localStorage.getItem(key(exerciseId));
  } catch {
    return null;
  }
}

/** Keeps the draft only while it differs from the starter code. */
export function saveDraft(exerciseId: string, code: string, starter: string) {
  try {
    if (code === starter) localStorage.removeItem(key(exerciseId));
    else localStorage.setItem(key(exerciseId), code);
  } catch {
    // Nothing to do: the text stays in the editor until the page is closed.
  }
}
