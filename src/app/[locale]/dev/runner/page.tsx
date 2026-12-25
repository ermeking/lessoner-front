import { PlaygroundClient } from "@/features/runner/playground-client";
import { SelfCheckClient } from "@/features/runner/self-check-client";

// Dev only. The self-check is for every browser and device we support: open the page there, press
// "Run all checks" and copy the JSON into docs/runner-spike.md.
export default function RunnerDevPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-10 p-6">
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Runner</h1>
        <PlaygroundClient />
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Isolation self-check</h2>
        <SelfCheckClient />
      </section>
    </div>
  );
}
