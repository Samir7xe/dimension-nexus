"use server";

import { clearAdminSession } from "@/lib/admin-auth";
import { redirect } from "next/navigation";

export async function logoutAdmin() {
  await clearAdminSession();
  redirect("/creator-room-7f3c");
}
