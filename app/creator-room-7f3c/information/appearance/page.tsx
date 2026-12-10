
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import AdminShell from "../../admin-shell";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

async function saveAppearance(formData: FormData) {
  "use server";

  await requireAdmin();

  const fields = [
    { key: "siteName", group: "appearance" },
    { key: "siteTagline", group: "appearance" },
    { key: "primaryColor", group: "appearance" },
    { key: "accentColor", group: "appearance" },
    { key: "footerText", group: "appearance" },
  ];

  for (const field of fields) {
    const value = String(formData.get(field.key) ?? "").trim();

    if (value.length > 2000) {
      throw new Error("Appearance setting is too long.");
    }

    await prisma.siteSetting.upsert({
      where: { key: field.key },
      update: { value, group: field.group },
      create: { key: field.key, value, group: field.group },
    });
  }

  revalidatePath("/creator-room-7f3c/information/appearance");
  revalidatePath("/");
}

export default async function AppearancePage() {
  await requireAdmin();

  const settings = await prisma.siteSetting.findMany({
    where: { group: "appearance" },
  });

  const values = Object.fromEntries(
    settings.map((setting) => [setting.key, setting.value])
  );

  return (
    <AdminShell
      activeGroup="information"
      title="Website Appearance"
      description="Manage your website identity and visual settings"
    >
      <main style={{ maxWidth: 850, margin: "0 auto", color: "#eaf4ff" }}>
        <section style={{
          background: "#0d1c30",
          border: "1px solid #243951",
          borderRadius: 18,
          padding: 22,
          marginBottom: 18
        }}>
          <h2 style={{ marginTop: 0 }}>Appearance Settings</h2>
          <p style={{ color: "#91a8c2", fontSize: 13, lineHeight: 1.7 }}>
            Configure your website name, tagline, brand colors and footer text.
          </p>

          <form action={saveAppearance}>
            <div style={{ display: "grid", gap: 17 }}>
              <label style={{ display: "grid", gap: 7 }}>
                <span>Website Name</span>
                <input
                  name="siteName"
                  defaultValue={values.siteName ?? ""}
                  placeholder="Dimension Nexus"
                  required
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "grid", gap: 7 }}>
                <span>Website Tagline</span>
                <input
                  name="siteTagline"
                  defaultValue={values.siteTagline ?? ""}
                  placeholder="Your digital dimension"
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "grid", gap: 7 }}>
                <span>Primary Brand Color</span>
                <input
                  name="primaryColor"
                  type="text"
                  defaultValue={values.primaryColor ?? "#0b182b"}
                  placeholder="#0b182b"
                  pattern="#[0-9a-fA-F]{6}"
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "grid", gap: 7 }}>
                <span>Accent Color</span>
                <input
                  name="accentColor"
                  type="text"
                  defaultValue={values.accentColor ?? "#22d3ee"}
                  placeholder="#22d3ee"
                  pattern="#[0-9a-fA-F]{6}"
                  style={inputStyle}
                />
              </label>

              <label style={{ display: "grid", gap: 7 }}>
                <span>Footer Text</span>
                <textarea
                  name="footerText"
                  defaultValue={values.footerText ?? ""}
                  placeholder="Website footer text"
                  rows={3}
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </label>

              <button type="submit" style={{
                border: 0,
                borderRadius: 11,
                padding: "13px 18px",
                background: "#22d3ee",
                color: "#061525",
                fontWeight: 800,
                cursor: "pointer"
              }}>
                Save Appearance Settings
              </button>
            </div>
          </form>
        </section>

        <section style={{
          padding: 18,
          borderRadius: 15,
          background: "#0c1b2d",
          border: "1px solid #243951"
        }}>
          <h3 style={{ marginTop: 0 }}>Current Configuration</h3>
          <p style={{ color: "#91a8c2", fontSize: 13 }}>
            Website settings are stored in the SiteSetting database table.
            Public website components must read these settings to display
            the saved changes.
          </p>
        </section>
      </main>
    </AdminShell>
  );
}

const inputStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "12px 13px",
  borderRadius: 10,
  border: "1px solid #29435d",
  background: "#091729",
  color: "#eaf4ff",
  outline: "none",
  fontSize: 14,
};
