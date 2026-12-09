import { catalogGetLesson, healthCheck } from "@/gen/clients";
import { isApiError } from "@/lib/api/errors";
import { HealthClient } from "@/features/dev/health-client";

export const dynamic = "force-dynamic";

// Dev-only page: the same API client from a server component and from a client hook (WEB-02).
export default async function DevApiPage() {
  const health = await healthCheck({}).then(
    (r) => JSON.stringify(r.data),
    (e: unknown) => (isApiError(e) ? `error ${e.code}` : String(e)),
  );
  const missing = await catalogGetLesson({
    path: { courseSlug: "no-such-course", lessonSlug: "x" },
  }).then(
    () => "unexpected success",
    (e: unknown) => (isApiError(e) ? `ApiError ${e.status} ${e.code}` : String(e)),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-2 p-6 font-mono text-sm">
      <p data-testid="health-server">server: {health}</p>
      <p data-testid="error-server">server error: {missing}</p>
      <HealthClient />
    </div>
  );
}
