import { AdminShell } from "../../admin-shell";
import AdminProductRelations from "@/components/AdminProductRelations";

export const dynamic = "force-dynamic";

export default function ProductRelationsPage() {
  return (
    <AdminShell
      activeGroup="information"
      title="Product Relations"
      description="Manage alternative products, product tags and discovery relationships."
    >
      <AdminProductRelations />
    </AdminShell>
  );
}
