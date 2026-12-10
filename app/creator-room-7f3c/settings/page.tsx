import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

async function verifyAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("dimension_admin_session")?.value;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!token || !secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest("hex");

  try {
    return (
      signature.length === expected.length &&
      timingSafeEqual(
        Buffer.from(signature, "hex"),
        Buffer.from(expected, "hex")
      )
    );
  } catch {
    return false;
  }
}

const settingsModules = [
  {
    number: "01",
    title: "Security Center",
    description: "Admin security, environment checks and security events.",
    href: "/creator-room-7f3c/settings/security",
    icon: "🔐",
  },
  {
    number: "02",
    title: "SEO Management",
    description: "Manage product and content page SEO information.",
    href: "/creator-room-7f3c/settings/seo",
    icon: "🔎",
  },
  {
    number: "03",
    title: "Analytics & Statistics",
    description: "View recorded traffic, downloads and activity statistics.",
    href: "/creator-room-7f3c/settings/analytics",
    icon: "📊",
  },
  {
    number: "04",
    title: "Announcements",
    description: "Create and manage global and product announcements.",
    href: "/creator-room-7f3c/settings/announcements",
    icon: "📢",
  },
  {
    number: "05",
    title: "Notifications",
    description: "Manage admin notification records and their status.",
    href: "/creator-room-7f3c/settings/notifications",
    icon: "🔔",
  },
  {
    number: "06",
    title: "Global Settings",
    description: "Configure general platform preferences.",
    href: "/creator-room-7f3c/settings/global",
    icon: "⚙️",
  },
  {
    number: "07",
    title: "Activity Logs",
    description: "Review saved admin audit and activity records.",
    href: "/creator-room-7f3c/settings/activity-logs",
    icon: "📋",
  },
  {
    number: "08",
    title: "Backup & Restore",
    description: "Manage backup records and review restore protection.",
    href: "/creator-room-7f3c/settings/backup",
    icon: "💾",
  },
];

export default async function SettingsPage() {
  if (!(await verifyAdmin())) {
    redirect("/creator-room-7f3c");
  }

  return (
    <AdminShell
      activeGroup="settings"
      title="Settings"
      description="Platform configuration, security and administration."
    >
      <main className="space-y-5">
        <section className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-5">
          <p className="text-sm font-semibold text-cyan-300">
            DIMENSION NEXUS
          </p>
          <h2 className="mt-2 text-xl font-bold text-white">
            Platform Settings Center
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            এখান থেকে নিরাপত্তা, SEO, Analytics, Notifications,
            Global Settings, Activity Logs এবং Backup Management
            আলাদাভাবে পরিচালনা করতে পারবেন।
          </p>
          <p className="mt-4 text-sm text-slate-300">
            8 Settings Modules
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          {settingsModules.map((item) => (
            <Link
              key={item.number}
              href={item.href}
              className="group rounded-2xl border border-slate-800 bg-slate-900 p-4 transition hover:border-cyan-500/70 hover:bg-slate-800"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-2xl">{item.icon}</span>
                <span className="text-xs text-slate-500">
                  MODULE {item.number}
                </span>
              </div>

              <h3 className="mt-4 font-semibold text-white group-hover:text-cyan-300">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                {item.description}
              </p>

              <p className="mt-4 text-sm font-semibold text-cyan-400">
                Open Module →
              </p>
            </Link>
          ))}
        </section>
      </main>
    </AdminShell>
  );
}
