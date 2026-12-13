
import { redirect } from "next/navigation";
import AdminShell from "../admin-shell";
import AdminModeration from "@/components/AdminModeration";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function ModerationPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Moderation Center"
      description="Review product feedback, manage reports and moderate community activity."
    >
      <AdminModeration />
    </AdminShell>
  );
}
