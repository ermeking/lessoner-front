"use client";

import dynamic from "next/dynamic";

/** CodeMirror and the runner load after the lesson text, which stays readable without them. */
export const ExerciseWorkspaceLoader = dynamic(
  () => import("./exercise-workspace").then((m) => m.ExerciseWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="bg-muted h-52 animate-pulse rounded-lg" aria-hidden />
    ),
  },
);
