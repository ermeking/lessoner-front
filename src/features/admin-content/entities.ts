import type {
  AdminTreeResponseDto,
  ContentEntityKey,
  LocaleKey,
  ReorderParentKey,
  TranslationStatusesResponseDto,
} from "@/gen/types";

export type Entity = ContentEntityKey;

export const ENTITIES = [
  "tracks",
  "courses",
  "modules",
  "lessons",
  "exercises",
] as const satisfies readonly Entity[];

export function isEntity(value: string): value is Entity {
  return (ENTITIES as readonly string[]).includes(value);
}

export const LANGUAGES = ["ru", "ky", "en"] as const satisfies LocaleKey[];

/** What a translation of each entity consists of, besides `title` (the API checks the same set). */
export const TRANSLATION_FIELDS = {
  tracks: ["description"],
  courses: ["shortDescription", "description"],
  modules: [],
  lessons: ["body"],
  exercises: ["statement", "hints"],
} as const satisfies Record<Entity, readonly string[]>;

/** The field that holds the id of the parent when an element is created. */
export const PARENT = {
  modules: { entity: "courses", field: "courseId" },
  lessons: { entity: "modules", field: "moduleId" },
  exercises: { entity: "lessons", field: "lessonId" },
} as const;

export const CHILDREN = {
  courses: "modules",
  modules: "lessons",
  lessons: "exercises",
} as const satisfies Record<ReorderParentKey, Entity>;

export interface TreeNode {
  entity: Entity;
  id: string;
  slug: string;
  title: string | null;
  translations: TranslationStatusesResponseDto;
  /** Only tracks and courses are published themselves. */
  isPublished?: boolean;
  children: TreeNode[];
  /** From the course down to the parent. */
  path: TreeNode[];
}

type RawNode = Omit<TreeNode, "entity" | "children" | "path"> & {
  modules?: RawNode[];
  lessons?: RawNode[];
  exercises?: RawNode[];
};

function toNode(entity: Entity, raw: RawNode, path: TreeNode[]): TreeNode {
  const node: TreeNode = {
    entity,
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    translations: raw.translations,
    isPublished: raw.isPublished,
    children: [],
    path,
  };
  const childEntity =
    entity in CHILDREN ? CHILDREN[entity as ReorderParentKey] : null;
  if (childEntity) {
    node.children = (raw[childEntity] ?? []).map((child) =>
      toNode(childEntity, child, [...path, node]),
    );
  }
  return node;
}

/** The tree of the API as one kind of nodes: tracks first, then courses with everything inside. */
export function buildTree(tree: AdminTreeResponseDto): {
  tracks: TreeNode[];
  courses: TreeNode[];
} {
  return {
    tracks: tree.tracks.map((track) => toNode("tracks", track, [])),
    courses: tree.courses.map((course) => toNode("courses", course, [])),
  };
}

export function flatten(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

export function findNode(
  tree: AdminTreeResponseDto,
  entity: Entity,
  id: string,
): TreeNode | undefined {
  const { tracks, courses } = buildTree(tree);
  return flatten([...tracks, ...courses]).find(
    (node) => node.entity === entity && node.id === id,
  );
}

export interface ReviewItem {
  node: TreeNode;
  locale: LocaleKey;
}

/** Translations that wait for a reviewer, in the order of the content. */
export function reviewQueue(tree: AdminTreeResponseDto): ReviewItem[] {
  const { tracks, courses } = buildTree(tree);
  return flatten([...tracks, ...courses]).flatMap((node) =>
    LANGUAGES.filter((locale) => node.translations[locale] === "REVIEW").map(
      (locale) => ({ node, locale }),
    ),
  );
}

export const entityHref = (node: Pick<TreeNode, "entity" | "id">) =>
  `/admin/content/${node.entity}/${node.id}`;

export const translationHref = (
  node: Pick<TreeNode, "entity" | "id">,
  locale: LocaleKey,
) => `/admin/translations/${node.entity}/${node.id}/${locale}`;

/** Moves an element one step; returns the same array when there is nowhere to move. */
export function move<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
