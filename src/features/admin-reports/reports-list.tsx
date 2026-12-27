"use client";

import { keepPreviousData, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  PAGE_SIZE,
  Pagination,
  useListParams,
} from "@/features/admin/data-table";
import { invalidateAdmin, QueryState } from "@/features/admin/query-state";
import { useDate } from "@/features/admin/use-date";
import { useAdminReportsList, useAdminReportsUpdate } from "@/gen/hooks";
import {
  type AdminReportResponseDto,
  reportStatus,
  type ReportStatusKey,
} from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

const STATUSES = Object.values(reportStatus);

export function ReportsList() {
  const t = useTranslations("admin.reports");
  const { params, page, set } = useListParams();
  const status =
    STATUSES.find((item) => item === params.get("status")) ?? "OPEN";
  const reports = useAdminReportsList(
    { query: { page, pageSize: PAGE_SIZE, status } },
    { query: { placeholderData: keepPreviousData } },
  );
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <div role="group" aria-label={t("filter")} className="flex gap-1">
        {STATUSES.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === status}
            onClick={() => set("status", item === "OPEN" ? "" : item)}
            className={cn(
              "min-h-11 rounded-md px-3 text-sm",
              item === status ? "bg-secondary font-medium" : "hover:bg-muted",
            )}
          >
            {t(`statuses.${item}`)}
          </button>
        ))}
      </div>
      <QueryState query={reports}>
        {(data) =>
          data.items.length === 0 ? (
            <p className="text-muted-foreground">{t("empty")}</p>
          ) : (
            <>
              <ul className="space-y-3">
                {data.items.map((report) => (
                  <ReportCard key={report.id} report={report} />
                ))}
              </ul>
              <Pagination
                page={page}
                total={data.total}
                onChange={(next) => set("page", String(next))}
              />
            </>
          )
        }
      </QueryState>
    </div>
  );
}

function ReportCard({ report }: { report: AdminReportResponseDto }) {
  const t = useTranslations("admin.reports");
  const date = useDate();
  const errorMessage = useApiErrorMessage();
  const queryClient = useQueryClient();
  const update = useAdminReportsUpdate({
    mutation: {
      onSuccess: (_data, { body }) => {
        toast.success(t(`done.${body.status}`));
        return invalidateAdmin(queryClient);
      },
      onError: (error) => toast.error(errorMessage(error)),
    },
  });
  const { lesson, exercise } = report;
  const next: ReportStatusKey[] =
    report.status === "OPEN" ? ["RESOLVED", "DISMISSED"] : ["OPEN"];

  return (
    <li className="border-border space-y-3 rounded-lg border p-4">
      <p className="text-muted-foreground flex flex-wrap gap-x-3 text-sm">
        <span>{date(report.createdAt)}</span>
        <span className="break-all">{`${report.user.name}, ${report.user.email}`}</span>
        <span>{t("language", { language: report.locale.toUpperCase() })}</span>
      </p>
      <p className="break-words whitespace-pre-wrap">{report.message}</p>
      <p className="flex flex-wrap gap-x-4 text-sm">
        {/* In the language the student read in. */}
        <Link
          href={`/courses/${lesson.courseSlug}/${lesson.slug}`}
          locale={report.locale}
          className="flex min-h-11 items-center underline underline-offset-4"
        >
          {t("openLesson", { title: lesson.title ?? lesson.slug })}
        </Link>
        <Link
          href={
            exercise
              ? `/admin/content/exercises/${exercise.id}`
              : `/admin/content/lessons/${lesson.id}`
          }
          className="flex min-h-11 items-center underline underline-offset-4"
        >
          {exercise
            ? t("editExercise", { slug: exercise.slug })
            : t("editLesson")}
        </Link>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {next.map((status) => (
          <Button
            key={status}
            variant="outline"
            className="min-h-11 px-4"
            disabled={update.isPending}
            onClick={() =>
              update.mutate({ path: { id: report.id }, body: { status } })
            }
          >
            {t(`to.${status}`)}
          </Button>
        ))}
        {report.resolvedBy && report.resolvedAt && (
          <p className="text-muted-foreground text-sm">
            {t("resolvedBy", {
              name: report.resolvedBy.name,
              date: date(report.resolvedAt),
            })}
          </p>
        )}
      </div>
    </li>
  );
}
