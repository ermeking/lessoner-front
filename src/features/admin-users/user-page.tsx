"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import { invalidateAdmin, QueryState } from "@/features/admin/query-state";
import { useDate } from "@/features/admin/use-date";
import { useMe } from "@/features/auth/use-me";
import {
  useAdminContentListCourses,
  useAdminContentGetTree,
  useAdminUsersBlock,
  useAdminUsersGet,
  useAdminUsersGrantCourse,
  useAdminUsersRevokeGrant,
  useAdminUsersUnblock,
} from "@/gen/hooks";
import type { AdminUserDetailResponseDto } from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { fieldClass, Input } from "@/shared/ui/input";

export function UserPage({ id }: { id: string }) {
  const user = useAdminUsersGet({ path: { id } });
  return (
    <QueryState query={user}>
      {(data) => (
        <div className="space-y-10">
          <Header user={data} />
          <Progress user={data} />
          <Grants user={data} />
        </div>
      )}
    </QueryState>
  );
}

/** Success and error messages of an action, then fresh data. */
function useAction(message: string) {
  const queryClient = useQueryClient();
  const errorMessage = useApiErrorMessage();
  return {
    onSuccess: () => {
      toast.success(message);
      return invalidateAdmin(queryClient);
    },
    onError: (error: unknown) => {
      toast.error(errorMessage(error));
    },
  };
}

function Header({ user }: { user: AdminUserDetailResponseDto }) {
  const t = useTranslations("admin.users");
  const te = useTranslations("exercise");
  const date = useDate();
  const me = useMe();
  const path = { path: { id: user.id } };
  const block = useAdminUsersBlock({ mutation: useAction(t("blockDone")) });
  const unblock = useAdminUsersUnblock({
    mutation: useAction(t("unblockDone")),
  });
  const facts: [string, ReactNode][] = [
    [t("role"), t(`roles.${user.role}`)],
    [t("language"), user.locale.toUpperCase()],
    ["Email", user.emailVerified ? t("emailVerified") : t("emailNotVerified")],
    [t("registered"), date(user.createdAt)],
    [t("submissions"), user.submissionsCount],
    [t("completedLessons"), user.completedLessonsCount],
  ];
  return (
    <header className="space-y-4">
      <Link
        href="/admin/users"
        className="text-muted-foreground inline-flex min-h-11 items-center text-sm underline underline-offset-4"
      >
        {t("title")}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            {user.name}
          </h1>
          <p className="text-muted-foreground break-words">{user.email}</p>
          {user.isBlocked && (
            <p className="text-destructive font-medium">{t("blocked")}</p>
          )}
        </div>
        {user.isBlocked ? (
          <Button
            variant="outline"
            className="min-h-11 px-4"
            disabled={unblock.isPending}
            onClick={() => unblock.mutate(path)}
          >
            {t("unblock")}
          </Button>
        ) : (
          // The API refuses to block yourself; the button would only mislead.
          me?.id !== user.id && (
            <ConfirmDialog
              trigger={
                <Button
                  variant="destructive"
                  className="min-h-11 px-4"
                  disabled={block.isPending}
                >
                  {t("block")}
                </Button>
              }
              title={t("blockTitle", { name: user.name })}
              description={t("blockText")}
              confirmLabel={t("block")}
              cancelLabel={te("cancel")}
              onConfirm={() => block.mutate(path)}
            />
          )
        )}
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

function Progress({ user }: { user: AdminUserDetailResponseDto }) {
  const t = useTranslations("admin.users");
  const td = useTranslations("dashboard");
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("progress")}</h2>
      {user.courses.length === 0 ? (
        <p className="text-muted-foreground">{t("noProgress")}</p>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {user.courses.map((course) => (
            <li
              key={course.courseId}
              className="flex flex-wrap justify-between gap-2 px-4 py-3"
            >
              <span className="font-medium">{course.title ?? course.slug}</span>
              <span className="text-muted-foreground">
                {td("progress", {
                  completed: course.completedLessons,
                  total: course.totalLessons,
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Grants({ user }: { user: AdminUserDetailResponseDto }) {
  const t = useTranslations("admin.users");
  const te = useTranslations("exercise");
  const date = useDate();
  const revoke = useAdminUsersRevokeGrant({
    mutation: useAction(t("revokeDone")),
  });
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("grants")}</h2>
      {user.grants.length === 0 ? (
        <p className="text-muted-foreground">{t("noGrants")}</p>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {user.grants.map((grant) => {
            const title = grant.courseTitle ?? grant.courseSlug;
            return (
              <li
                key={grant.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{title}</p>
                  <p className="text-muted-foreground text-sm break-words">
                    {[
                      t(`sources.${grant.source}`),
                      date(grant.createdAt),
                      grant.note,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      className="text-destructive min-h-11 px-3"
                      disabled={revoke.isPending}
                    >
                      {t("revoke")}
                    </Button>
                  }
                  title={t("revokeTitle", { title })}
                  description={t("revokeText")}
                  confirmLabel={t("revoke")}
                  cancelLabel={te("cancel")}
                  onConfirm={() =>
                    revoke.mutate({ path: { id: user.id, grantId: grant.id } })
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
      <GrantForm user={user} />
    </section>
  );
}

/** Only paid courses that the user does not have yet: the others are refused by the API. */
function GrantForm({ user }: { user: AdminUserDetailResponseDto }) {
  const t = useTranslations("admin.users");
  const courses = useAdminContentListCourses();
  const tree = useAdminContentGetTree();
  const [courseId, setCourseId] = useState("");
  const [note, setNote] = useState("");
  const action = useAction(t("grantDone"));
  const grant = useAdminUsersGrantCourse({
    mutation: {
      ...action,
      onSuccess: () => {
        setCourseId("");
        setNote("");
        return action.onSuccess();
      },
    },
  });
  const available = (courses.data ?? []).filter(
    (course) =>
      course.access === "PAID" &&
      !user.grants.some((item) => item.courseId === course.id),
  );
  if (courses.data && available.length === 0) return null;
  const title = (id: string, slug: string) =>
    tree.data?.courses.find((course) => course.id === id)?.title ?? slug;

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        grant.mutate({
          path: { id: user.id },
          body: { courseId, ...(note.trim() ? { note: note.trim() } : {}) },
        });
      }}
    >
      <select
        aria-label={t("grantCourse")}
        className={cn(fieldClass, "sm:w-64")}
        value={courseId}
        onChange={(event) => setCourseId(event.target.value)}
      >
        <option value="">{t("grantCourse")}</option>
        {available.map((course) => (
          <option key={course.id} value={course.id}>
            {title(course.id, course.slug)}
          </option>
        ))}
      </select>
      <Input
        aria-label={t("note")}
        placeholder={t("note")}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <Button
        type="submit"
        className="min-h-11 px-4"
        disabled={!courseId || grant.isPending}
      >
        {t("grant")}
      </Button>
    </form>
  );
}
