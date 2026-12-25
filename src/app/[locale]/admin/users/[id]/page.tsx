import { UserPage } from "@/features/admin-users/user-page";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <UserPage key={id} id={id} />;
}
