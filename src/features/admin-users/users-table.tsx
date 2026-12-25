"use client";

import { keepPreviousData } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  DataTable,
  PAGE_SIZE,
  Pagination,
  useListParams,
} from "@/features/admin/data-table";
import { QueryState } from "@/features/admin/query-state";
import { useDate } from "@/features/admin/use-date";
import { useAdminUsersList } from "@/gen/hooks";
import type { AdminUserResponseDto } from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export function UsersTable() {
  const t = useTranslations("admin.users");
  const date = useDate();
  const { params, page, set } = useListParams();
  const search = params.get("search") ?? "";
  const users = useAdminUsersList(
    { query: { page, pageSize: PAGE_SIZE, ...(search ? { search } : {}) } },
    { query: { placeholderData: keepPreviousData } },
  );

  const columns: ColumnDef<AdminUserResponseDto>[] = [
    {
      header: t("user"),
      cell: ({ row: { original: user } }) => (
        <Link
          href={`/admin/users/${user.id}`}
          className="block underline-offset-4 hover:underline"
        >
          <span className="font-medium">{user.name}</span>
          <span className="text-muted-foreground block">{user.email}</span>
        </Link>
      ),
    },
    {
      header: t("role"),
      cell: ({ row }) => t(`roles.${row.original.role}`),
    },
    {
      header: t("state"),
      cell: ({ row: { original: user } }) =>
        user.isBlocked ? (
          <span className="text-destructive">{t("blocked")}</span>
        ) : user.emailVerified ? (
          t("active")
        ) : (
          t("emailNotVerified")
        ),
    },
    {
      header: t("registered"),
      cell: ({ row }) => date(row.original.createdAt),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("search");
          set("search", String(value).trim());
        }}
      >
        <Input
          key={search}
          name="search"
          type="search"
          maxLength={100}
          defaultValue={search}
          aria-label={t("search")}
          placeholder={t("search")}
        />
        <Button type="submit" variant="outline" className="min-h-11 px-4">
          <Search aria-hidden />
          {t("find")}
        </Button>
      </form>
      <QueryState query={users}>
        {(data) => (
          <>
            <DataTable data={data.items} columns={columns} empty={t("empty")} />
            <Pagination
              page={page}
              total={data.total}
              onChange={(next) => set("page", String(next))}
            />
          </>
        )}
      </QueryState>
    </div>
  );
}
