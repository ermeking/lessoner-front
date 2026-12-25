"use client";

import { ChevronRight, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAdminContentGetTree } from "@/gen/hooks";
import { QueryState } from "@/features/admin/query-state";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";
import { buildTree, entityHref, type TreeNode } from "./entities";
import { StatusLegend, TranslationMatrix } from "./status-badges";

export function ContentTree() {
  const t = useTranslations("admin.content");
  const tree = useAdminContentGetTree();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <StatusLegend />
      <QueryState query={tree}>
        {(data) => {
          const { tracks, courses } = buildTree(data);
          return (
            <div className="space-y-10">
              <Root title={t("tracks")} entity="tracks" nodes={tracks} />
              <Root title={t("courses")} entity="courses" nodes={courses} />
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}

function Root({
  title,
  entity,
  nodes,
}: {
  title: string;
  entity: "tracks" | "courses";
  nodes: TreeNode[];
}) {
  const t = useTranslations("admin.content");
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button asChild variant="outline" className="min-h-11 px-3">
          <Link href={`/admin/content/${entity}/new`}>
            <Plus aria-hidden />
            {t(`add.${entity}`)}
          </Link>
        </Button>
      </div>
      {nodes.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {nodes.map((node) => (
            <TreeItem key={node.id} node={node} />
          ))}
        </ul>
      )}
    </section>
  );
}

function TreeItem({ node }: { node: TreeNode }) {
  if (node.children.length === 0) {
    return (
      <li className="pl-8">
        <NodeRow node={node} />
      </li>
    );
  }
  return (
    <li>
      <details className="group" open={node.entity !== "lessons"}>
        <summary className="flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden">
          <ChevronRight
            className="text-muted-foreground mx-2 size-4 shrink-0 transition-transform group-open:rotate-90"
            aria-hidden
          />
          <NodeRow node={node} />
        </summary>
        <ul className="border-border ml-4 border-l">
          {node.children.map((child) => (
            <TreeItem key={child.id} node={child} />
          ))}
        </ul>
      </details>
    </li>
  );
}

export function NodeRow({ node }: { node: TreeNode }) {
  const t = useTranslations("admin.content");
  return (
    <div className="flex min-h-12 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 py-1 pr-3">
      <Link
        href={entityHref(node)}
        className="min-w-0 flex-1 py-2 hover:underline"
      >
        <span className="font-medium">{node.title ?? node.slug}</span>{" "}
        <span className="text-muted-foreground text-sm">{node.slug}</span>
      </Link>
      {node.isPublished === false && (
        <span className="text-muted-foreground text-sm">{t("hidden")}</span>
      )}
      <TranslationMatrix node={node} />
    </div>
  );
}
