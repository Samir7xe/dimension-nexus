
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function formatDate(date: Date) {
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function formatFileSize(size: bigint | null) {
  if (size === null || size === undefined) return "—";

  const bytes = Number(size);

  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusStyle(status: string) {
  switch (status) {
    case "COMPLETED":
      return "border-emerald-700/60 bg-emerald-950/40 text-emerald-300";
    case "FAILED":
      return "border-red-700/60 bg-red-950/40 text-red-300";
    case "RUNNING":
      return "border-amber-700/60 bg-amber-950/40 text-amber-300";
    default:
      return "border-slate-700 bg-slate-800 text-slate-300";
  }
}

export default async function BackupPage() {
  await requireAdmin();

  const [records, total, completed, pending, running, failed] =
    await Promise.all([
      prisma.backupRecord.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.backupRecord.count(),
      prisma.backupRecord.count({
        where: { status: "COMPLETED" },
      }),
      prisma.backupRecord.count({
        where: { status: "PENDING" },
      }),
      prisma.backupRecord.count({
        where: { status: "RUNNING" },
      }),
      prisma.backupRecord.count({
        where: { status: "FAILED" },
      }),
    ]);

  const stats = [
    { label: "Total Records", value: total },
    { label: "Completed", value: completed },
    { label: "Pending", value: pending },
    { label: "Running", value: running },
    { label: "Failed", value: failed },
  ];

  return (
    <AdminShell
      activeGroup="settings"
      title="Backup & Restore"
      description="Database export, backup history and recovery information."
    >
      <main className="space-y-6">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {stats.map((item) => (
            <article
              key={item.label}
              className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-4"
            >
              <p className="text-xs font-medium text-slate-400">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-bold text-cyan-300">
                {item.value}
              </p>
            </article>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-cyan-800/50 bg-slate-900">
          <div className="border-b border-slate-800 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-950 text-xl text-cyan-300">
                <span aria-hidden="true">DB</span>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-white">
                  Database JSON Backup
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Export your application database data.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <p className="text-sm leading-6 text-slate-300">
                Dimension Nexus-এর গুরুত্বপূর্ণ database records একটি
                JSON ফাইলে export করতে পারবেন। Export তৈরি হলে
                সেটি আপনার ডিভাইসে download হবে এবং Backup History-তে
                একটি record সংরক্ষিত হবে।
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs font-medium text-slate-400">
                  Export format
                </p>
                <p className="mt-1 font-semibold text-white">JSON</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs font-medium text-slate-400">
                  Export protection
                </p>
                <p className="mt-1 font-semibold text-emerald-300">
                  Admin authentication
                </p>
              </div>
            </div>

            <a
              href="/api/admin/backup"
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-cyan-500 px-5 py-3 text-center text-sm font-bold text-slate-950 transition hover:bg-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-900"
            >
              Download Database Backup
            </a>

            <p className="text-xs leading-5 text-slate-400">
              Backup তৈরি করতে কিছুটা সময় লাগতে পারে। Download
              চলাকালীন পেজ বন্ধ করবেন না।
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Backup History
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                সর্বশেষ ১০০টি backup record
              </p>
            </div>

            <span className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
              {total} Records
            </span>
          </div>

          {records.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 text-center">
              <p className="font-medium text-white">
                No backup records yet
              </p>
              <p className="mt-2 text-sm text-slate-400">
                প্রথম Database Backup তৈরি করলে এখানে তার তথ্য
                দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => (
                <article
                  key={record.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="break-all text-sm font-semibold text-white">
                        {record.fileName || "Unnamed Backup"}
                      </h3>

                      <p className="mt-2 text-xs text-cyan-300">
                        Type: {record.backupType}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Created: {formatDate(record.createdAt)}
                      </p>

                      {record.completedAt && (
                        <p className="mt-1 text-xs text-slate-400">
                          Completed: {formatDate(record.completedAt)}
                        </p>
                      )}
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle(record.status)}`}
                    >
                      {record.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 border-t border-slate-800 pt-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        File Size
                      </p>
                      <p className="mt-1 text-sm text-slate-200">
                        {formatFileSize(record.fileSize)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Checksum
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-slate-300">
                        {record.checksum || "Not available"}
                      </p>
                    </div>
                  </div>

                  {record.errorMessage && (
                    <p className="mt-3 break-words rounded-lg bg-red-950/30 p-3 text-xs text-red-300">
                      {record.errorMessage}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-amber-800/50 bg-amber-950/20 p-5">
          <h2 className="font-semibold text-amber-300">
            Backup & Restore Limitations
          </h2>

          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-300">
            <li>
              Uploaded media files-এর binary data এই JSON export-এ
              অন্তর্ভুক্ত নয়। শুধু database metadata এবং URLs
              export করা হয়।
            </li>
            <li>
              Admin password hashes এবং session secrets নিরাপত্তার
              জন্য export থেকে বাদ রাখা হয়েছে।
            </li>
            <li>
              এটি database data export; সম্পূর্ণ PostgreSQL physical
              backup নয়।
            </li>
            <li>
              Automated restore functionality এখনো যুক্ত করা হয়নি।
            </li>
          </ul>
        </section>
      </main>
    </AdminShell>
  );
}
