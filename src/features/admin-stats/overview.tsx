"use client";

import { useFormatter, useTranslations } from "next-intl";
import { QueryState } from "@/features/admin/query-state";
import { reviewQueue } from "@/features/admin-content/entities";
import {
  useAdminContentGetTree,
  useAdminReportsList,
  useAdminStatsOverview,
} from "@/gen/hooks";
import { Link } from "@/i18n/navigation";

export function Overview() {
  const t = useTranslations("admin.overview");
  const format = useFormatter();
  const overview = useAdminStatsOverview();
  const tree = useAdminContentGetTree();
  const reports = useAdminReportsList({
    query: { status: "OPEN", page: 1, pageSize: 1 },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <div className="flex flex-wrap gap-3">
        <Todo
          href="/admin/review"
          label={t("toReview")}
          count={tree.data && reviewQueue(tree.data).length}
        />
        <Todo
          href="/admin/reports"
          label={t("openReports")}
          count={reports.data?.total}
        />
      </div>
      <QueryState query={overview}>
        {(data) => (
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                "usersTotal",
                "newUsersLast7Days",
                "submissionsLast7Days",
                "completedLessonsTotal",
              ] as const
            ).map((key) => (
              <div
                key={key}
                className="border-border flex flex-col-reverse justify-end gap-1 rounded-lg border p-4"
              >
                <dt className="text-muted-foreground text-sm">{t(key)}</dt>
                <dd className="text-3xl font-semibold">
                  {format.number(data[key])}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </QueryState>
    </div>
  );
}

function Todo({
  href,
  label,
  count,
}: {
  href: string;
  label: string;
  count: number | undefined;
}) {
  return (
    <Link
      href={href}
      className="border-border hover:bg-muted flex min-h-14 flex-1 items-center justify-between gap-4 rounded-lg border px-4 font-medium"
    >
      {label}
      <span className="bg-secondary min-w-8 rounded-full px-2 py-0.5 text-center">
        {count ?? "…"}
      </span>
    </Link>
  );
}
