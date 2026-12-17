import { redirect } from "next/navigation";

export default function SellerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  redirect("/");
}
