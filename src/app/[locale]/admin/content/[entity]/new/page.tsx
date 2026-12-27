import { notFound } from "next/navigation";
import { isEntity } from "@/features/admin-content/entities";
import { NewEntityPage } from "@/features/admin-content/entity-page";

export default async function Page({
  params,
}: {
  params: Promise<{ entity: string }>;
}) {
  const { entity } = await params;
  if (!isEntity(entity)) notFound();
  return <NewEntityPage entity={entity} />;
}
