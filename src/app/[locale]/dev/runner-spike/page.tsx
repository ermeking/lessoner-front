import { SpikeClient } from "@/features/runner-spike/spike-client";

// WEB-07 spike: self-check of the runner isolation scheme. Open in every browser and device,
// press "Run all checks", send the JSON back. Results: docs/runner-spike.md.
export default function RunnerSpikePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-semibold">
        Runner isolation spike (WEB-07)
      </h1>
      <p className="text-muted-foreground text-sm">
        Runs student-like code in a sandboxed iframe with a Web Worker and tries
        to break out.
      </p>
      <SpikeClient />
    </div>
  );
}
