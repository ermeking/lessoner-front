"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  useAdminContentGetTree,
  useAdminContentReorder,
  useAdminContentSetTrackCourses,
} from "@/gen/hooks";
import type { AdminTreeResponseDto, ReorderParentKey } from "@/gen/types";
import { invalidateAdmin, QueryState } from "@/features/admin/query-state";
import { Link, useRouter } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { fieldClass } from "@/shared/ui/input";
import { NodeRow } from "./content-tree";
import {
  buildTree,
  CHILDREN,
  type Entity,
  entityHref,
  findNode,
  PARENT,
  type TreeNode,
} from "./entities";
import { ENTITY_API } from "./entity-api";
import { EntityForm } from "./entity-form";
import { SortableList } from "./sortable-list";
import { TranslationMatrix } from "./status-badges";

export function EntityPage({ entity, id }: { entity: Entity; id: string }) {
  const tree = useAdminContentGetTree();
  const saved = useQuery(ENTITY_API[entity].get({ path: { id } }));
  return (
    <QueryState query={saved}>
      {(values) => (
        <QueryState query={tree}>
          {(data) => {
            const node = findNode(data, entity, id);
            // The tree is being reloaded after a delete.
            if (!node) return null;
            return (
              <div className="space-y-10">
                <Header node={node} />
                <Section titleKey="translations">
                  <TranslationMatrix node={node} />
                </Section>
                <Section titleKey="settings">
                  <EntityForm entity={entity} id={id} saved={values} />
                </Section>
                {entity in CHILDREN && <Children node={node} />}
                {entity === "tracks" && (
                  <TrackCourses node={node} tree={data} />
                )}
              </div>
            );
          }}
        </QueryState>
      )}
    </QueryState>
  );
}

export function NewEntityPage({ entity }: { entity: Entity }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const parentId = useSearchParams().get("parent");
  const parent =
    entity in PARENT ? PARENT[entity as keyof typeof PARENT] : null;
  if (parent && !parentId) return <p>{t("content.noParent")}</p>;
  return (
    <div className="space-y-6">
      <BackLink
        href={
          parent
            ? entityHref({ entity: parent.entity, id: parentId! })
            : "/admin/content"
        }
        label={t("content.back")}
      />
      <h1 className="text-2xl font-semibold tracking-tight">
        {t(`content.add.${entity}`)}
      </h1>
      <EntityForm
        entity={entity}
        parent={parent ? { [parent.field]: parentId! } : undefined}
        onCreated={(id) => router.replace(entityHref({ entity, id }))}
      />
    </div>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="text-muted-foreground inline-flex min-h-11 items-center text-sm underline underline-offset-4"
    >
      {label}
    </Link>
  );
}

/** Links from the course down to the parent. */
export function NodePath({ node }: { node: TreeNode }) {
  const t = useTranslations("admin.content");
  return (
    <nav
      aria-label={t("path")}
      className="text-muted-foreground flex flex-wrap gap-x-2 text-sm"
    >
      <Link href="/admin/content" className="py-2 hover:underline">
        {t("title")}
      </Link>
      {node.path.map((item) => (
        <span key={item.id} className="flex gap-x-2">
          <span className="py-2">{"/"}</span>
          <Link href={entityHref(item)} className="py-2 hover:underline">
            {item.title ?? item.slug}
          </Link>
        </span>
      ))}
    </nav>
  );
}

function Header({ node }: { node: TreeNode }) {
  const t = useTranslations("admin");
  const te = useTranslations("exercise");
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useApiErrorMessage();
  const title = node.title ?? node.slug;
  const remove = useMutation({
    ...ENTITY_API[node.entity].remove(),
    onSuccess: async () => {
      toast.success(t("deleted"));
      const parent = node.path.at(-1);
      router.replace(parent ? entityHref(parent) : "/admin/content");
      await invalidateAdmin(queryClient);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <header className="space-y-2">
      <NodePath node={node} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-sm">
            {t(`entity.${node.entity}`)}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            {title}
          </h1>
        </div>
        <ConfirmDialog
          trigger={
            <Button
              variant="destructive"
              className="min-h-11 px-3"
              disabled={remove.isPending}
            >
              <Trash2 aria-hidden />
              {t("delete")}
            </Button>
          }
          title={t("deleteTitle", { title })}
          description={t("deleteText")}
          confirmLabel={t("delete")}
          cancelLabel={te("cancel")}
          onConfirm={() => remove.mutate({ path: { id: node.id } })}
        />
      </div>
    </header>
  );
}

function Section({
  titleKey,
  children,
}: {
  titleKey: "translations" | "settings" | "children" | "courses";
  children: ReactNode;
}) {
  const t = useTranslations("admin.sections");
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t(titleKey)}</h2>
      {children}
    </section>
  );
}

function Children({ node }: { node: TreeNode }) {
  const t = useTranslations("admin.content");
  const queryClient = useQueryClient();
  const errorMessage = useApiErrorMessage();
  const parent = node.entity as ReorderParentKey;
  const reorder = useAdminContentReorder({
    mutation: {
      onSettled: () => invalidateAdmin(queryClient),
      onError: (error) => toast.error(errorMessage(error)),
    },
  });
  const child = CHILDREN[parent];
  return (
    <Section titleKey="children">
      <SortableList
        items={node.children}
        disabled={reorder.isPending}
        label={(item) => item.title ?? item.slug}
        onReorder={(items) =>
          reorder.mutate({
            path: { parent, id: node.id },
            body: { ids: items.map((item) => item.id) },
          })
        }
      >
        {(item) => <NodeRow node={item} />}
      </SortableList>
      <Button asChild variant="outline" className="min-h-11 px-3">
        <Link
          href={{
            pathname: `/admin/content/${child}/new`,
            query: { parent: node.id },
          }}
        >
          <Plus aria-hidden />
          {t(`add.${child}`)}
        </Link>
      </Button>
    </Section>
  );
}

function TrackCourses({
  node,
  tree,
}: {
  node: TreeNode;
  tree: AdminTreeResponseDto;
}) {
  const t = useTranslations("admin.content");
  const queryClient = useQueryClient();
  const errorMessage = useApiErrorMessage();
  const save = useAdminContentSetTrackCourses({
    mutation: {
      onSettled: () => invalidateAdmin(queryClient),
      onError: (error) => toast.error(errorMessage(error)),
    },
  });
  const { courses } = buildTree(tree);
  const ids =
    tree.tracks.find((track) => track.id === node.id)?.courseIds ?? [];
  const inTrack = ids.flatMap(
    (id) => courses.find((course) => course.id === id) ?? [],
  );
  const others = courses.filter((course) => !ids.includes(course.id));
  const set = (items: TreeNode[]) =>
    save.mutate({
      path: { id: node.id },
      body: { courseIds: items.map((item) => item.id) },
    });

  return (
    <Section titleKey="courses">
      <SortableList
        items={inTrack}
        disabled={save.isPending}
        label={(item) => item.title ?? item.slug}
        onReorder={set}
        onRemove={(item) => set(inTrack.filter(({ id }) => id !== item.id))}
      >
        {(item) => <NodeRow node={item} />}
      </SortableList>
      {others.length > 0 && (
        <select
          className={fieldClass}
          aria-label={t("addCourse")}
          disabled={save.isPending}
          value=""
          onChange={(event) => {
            const course = others.find(({ id }) => id === event.target.value);
            if (course) set([...inTrack, course]);
          }}
        >
          <option value="">{t("addCourse")}</option>
          {others.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title ?? course.slug}
            </option>
          ))}
        </select>
      )}
    </Section>
  );
}
