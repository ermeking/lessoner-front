"use client";

import { useEffect } from "react";

/** Asks before leaving a page with unsaved changes: on reload, on closing the tab and on links. */
export function useUnsavedWarning(isDirty: boolean, message: string) {
  useEffect(() => {
    if (!isDirty) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // The App Router has no way to block a navigation, so the click is stopped before it.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!window.confirm(message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [isDirty, message]);
}
