"use client";

import { keepPreviousData } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useFormatter, useTranslations } from "next-intl";
import { DataTable, useListParams } from "@/features/admin/data-table";
import { QueryState } from "@/features/admin/query-state";
import { useAdminContentGetTree, useAdminStatsExercises } from "@/gen/hooks";
import type { AdminExerciseStatResponseDto } from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/utils";
import { fieldClass } from "@/shared/ui/input";

/** Where students get stuck: the hardest exercises first. */
export function ExerciseStats() {
  const t = useTranslations("admin.stats");
  const format = useFormatter();
  const { params, set } = useListParams();
  const tree = useAdminContentGetTree();
  const courses = tree.data?.courses ?? [];
  // An unknown id in the address would be a validation error of the API.
  const courseId = courses.find((c) => c.id === params.get("course"))?.id;
  const order = params.get("order") === "desc" ? "desc" : "asc";
  const stats = useAdminStatsExercises(
    { query: { order, ...(courseId ? { courseId } : {}) } },
    { query: { placeholderData: keepPreviousData } },
  );

  const columns: ColumnDef<AdminExerciseStatResponseDto>[] = [
    {
      header: t("exercise"),
      cell: ({ row: { original: item } }) => (
        <Link
          href={`/admin/content/exercises/${item.exerciseId}`}
          className="block underline-offset-4 hover:underline"
        >
          <span className="font-medium">
            {item.exerciseTitle ?? item.exerciseSlug}
          </span>
          <span className="text-muted-foreground block">
            {`${item.courseSlug} / ${item.lessonSlug}`}
          </span>
        </Link>
      ),
    },
    {
      header: t("successRate"),
      cell: ({ row: { original: item } }) =>
        item.successRate === null
          ? t("noData")
          : t("rate", {
              percent: format.number(item.successRate, {
                style: "percent",
                maximumFractionDigits: 0,
              }),
              succeeded: item.succeededUsers,
              attempted: item.attemptedUsers,
            }),
    },
    {
      header: t("median"),
      cell: ({ row }) =>
        row.original.medianAttemptsToSuccess === null
          ? t("noData")
          : format.number(row.original.medianAttemptsToSuccess),
    },
    {
      header: t("submissions"),
      cell: ({ row }) => format.number(row.original.totalSubmissions),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={t("course")}
          className={cn(fieldClass, "w-auto max-w-full")}
          value={courseId ?? ""}
          onChange={(event) => set("course", event.target.value)}
        >
          <option value="">{t("allCourses")}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title ?? course.slug}
            </option>
          ))}
        </select>
        <select
          aria-label={t("order")}
          className={cn(fieldClass, "w-auto")}
          value={order}
          onChange={(event) =>
            set("order", event.target.value === "desc" ? "desc" : "")
          }
        >
          <option value="asc">{t("hardest")}</option>
          <option value="desc">{t("easiest")}</option>
        </select>
      </div>
      <QueryState query={stats}>
        {(data) => (
          <DataTable data={data} columns={columns} empty={t("empty")} />
        )}
      </QueryState>
    </div>
  );
}
