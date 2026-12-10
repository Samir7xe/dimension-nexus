
import { notFound, redirect } from "next/navigation";

export default async function SecureAdminEntry({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const routeKey = (process.env.ADMIN_ROUTE_KEY || "").trim();

  if (!routeKey || key !== routeKey) {
    notFound();
  }

  redirect("/creator-room-7f3c");
}
