import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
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
  const expected = createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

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

export default async function ActivityLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string; action?: string }>;
}) {
  if (!(await verifyAdmin())) {
    redirect("/creator-room-7f3c");
  }

  const params = await searchParams;
  const selectedModule = params.module?.trim() || "";
  const selectedAction = params.action?.trim() || "";

  const where = {
    ...(selectedModule ? { module: selectedModule } : {}),
    ...(selectedAction ? { action: selectedAction } : {}),
  };

  const [logs, total, modules, actions] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        module: true,
        description: true,
        targetId: true,
        ipAddress: true,
        userAgent: true,
        metadata: true,
        createdAt: true,
        adminId: true,
      },
    }),
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({
      distinct: ["module"],
      select: { module: true },
      orderBy: { module: "asc" },
    }),
    prisma.activityLog.findMany({
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
    }),
  ]);

  return (
    <AdminShell
      activeGroup="settings"
      title="Activity Logs"
      description="Admin activity history and audit records."
    >
      <main className="space-y-5">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Matching Records</p>
            <p className="mt-2 text-3xl font-bold text-cyan-300">{total}</p>
          </div>
          <div className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Displayed Records</p>
            <p className="mt-2 text-3xl font-bold text-white">{logs.length}</p>
            <p className="mt-1 text-xs text-slate-500">
              সর্বশেষ ১০০টি রেকর্ড পর্যন্ত দেখানো হচ্ছে।
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-5">
          <h2 className="mb-4 text-lg font-semibold text-white">Filter Logs</h2>

          <form method="GET" className="grid gap-3 sm:grid-cols-3">
            <select
              name="module"
              defaultValue={selectedModule}
              className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="">All Modules</option>
              {modules.map((item) => (
                <option key={item.module} value={item.module}>
                  {item.module}
                </option>
              ))}
            </select>

            <select
              name="action"
              defaultValue={selectedAction}
              className="rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="">All Actions</option>
              {actions.map((item) => (
                <option key={item.action} value={item.action}>
                  {item.action}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950"
              >
                Apply Filter
              </button>
              <Link
                href="/creator-room-7f3c/settings/activity-logs"
                className="rounded-xl border border-slate-700 px-4 py-3 text-center text-white"
              >
                Reset
              </Link>
            </div>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Activity History</h2>

          {logs.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
              <p className="font-medium text-white">No Activity Records Found</p>
              <p className="mt-2 text-sm text-slate-400">
                নতুন audit events সংরক্ষিত হলে এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            logs.map((log) => (
              <article
                key={log.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-cyan-300">{log.action}</p>
                    <p className="mt-1 text-sm text-slate-400">
                      Module: {log.module}
                    </p>
                  </div>
                  <time className="text-xs text-slate-500">
                    {log.createdAt.toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Kolkata",
                    })}
                  </time>
                </div>

                {log.description && (
                  <p className="mt-3 text-sm text-slate-200">
                    {log.description}
                  </p>
                )}

                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  {log.adminId && <p>Admin ID: {log.adminId}</p>}
                  {log.targetId && <p>Target ID: {log.targetId}</p>}
                  {log.ipAddress && <p>IP Address: {log.ipAddress}</p>}
                  {log.userAgent && (
                    <p className="break-all">User Agent: {log.userAgent}</p>
                  )}
                  {log.metadata !== null && (
                    <details className="pt-2">
                      <summary className="cursor-pointer text-cyan-400">
                        View Metadata
                      </summary>
                      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-3 text-slate-300">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </article>
            ))
          )}
        </section>

        <p className="text-xs leading-6 text-slate-500">
          Security note: এই পেজ শুধু সংরক্ষিত ActivityLog records দেখায়।
          অন্যান্য Admin actions-এর সঙ্গে audit logging integration না হওয়া
          পর্যন্ত সব কাজ এখানে স্বয়ংক্রিয়ভাবে রেকর্ড হবে না।
        </p>
      </main>
    </AdminShell>
  );
      }
