import { notFound } from "next/navigation";
import { isEntity } from "@/features/admin-content/entities";
import { EntityPage } from "@/features/admin-content/entity-page";

export default async function Page({
  params,
}: {
  params: Promise<{ entity: string; id: string }>;
}) {
  const { entity, id } = await params;
  if (!isEntity(entity)) notFound();
  // The key: a form must not keep the values of another element.
  return <EntityPage key={id} entity={entity} id={id} />;
}
