
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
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

async function createBackupRecord(formData: FormData) {
  "use server";

  if (!(await verifyAdmin())) {
    redirect("/creator-room-7f3c");
  }

  const fileName = String(formData.get("fileName") || "").trim();
  const backupType = String(formData.get("backupType") || "").trim();

  if (!fileName || fileName.length > 120) {
    throw new Error("Backup name must be between 1 and 120 characters.");
  }

  if (!["DATABASE", "MEDIA", "FULL"].includes(backupType)) {
    throw new Error("Invalid backup type.");
  }

  await prisma.backupRecord.create({
    data: {
      fileName,
      backupType,
      status: "PENDING",
    },
  });

  redirect("/creator-room-7f3c/settings/backup");
}

async function updateBackupStatus(formData: FormData) {
  "use server";

  if (!(await verifyAdmin())) {
    redirect("/creator-room-7f3c");
  }

  const id = String(formData.get("id") || "").trim();
  const status = String(formData.get("status") || "").trim();

  if (
    !id ||
    !["PENDING", "RUNNING", "COMPLETED", "FAILED"].includes(status)
  ) {
    throw new Error("Invalid backup update.");
  }

  await prisma.backupRecord.updateMany({
    where: { id },
    data: {
      status: status as "PENDING" | "RUNNING" | "COMPLETED" | "FAILED",
      ...(status === "COMPLETED"
        ? { completedAt: new Date() }
        : {}),
    },
  });

  redirect("/creator-room-7f3c/settings/backup");
}

export default async function BackupPage() {
  if (!(await verifyAdmin())) {
    redirect("/creator-room-7f3c");
  }

  const [records, total, completed, pending, running, failed] =
    await Promise.all([
      prisma.backupRecord.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.backupRecord.count(),
      prisma.backupRecord.count({ where: { status: "COMPLETED" } }),
      prisma.backupRecord.count({ where: { status: "PENDING" } }),
      prisma.backupRecord.count({ where: { status: "RUNNING" } }),
      prisma.backupRecord.count({ where: { status: "FAILED" } }),
    ]);

  return (
    <AdminShell
      activeGroup="settings"
      title="Backup & Restore"
      description="Backup record management and recovery overview."
    >
      <main className="space-y-5">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            ["Total Records", total],
            ["Completed", completed],
            ["Pending", pending],
            ["Running", running],
            ["Failed", failed],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-4"
            >
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-2 text-2xl font-bold text-cyan-300">
                {value}
              </p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-5">
          <h2 className="text-lg font-semibold text-white">
            Register Backup Job
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            এখানে backup record তৈরি হবে। এটি নিজে থেকে database
            বা media files কপি করবে না।
          </p>

          <form action={createBackupRecord} className="mt-4 space-y-3">
            <input
              name="fileName"
              required
              maxLength={120}
              placeholder="Backup name or file name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
            />

            <select
              name="backupType"
              required
              defaultValue="DATABASE"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
            >
              <option value="DATABASE">Database Backup</option>
              <option value="MEDIA">Media Backup</option>
              <option value="FULL">Full Backup</option>
            </select>

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-500 p-3 font-semibold text-slate-950"
            >
              Create Backup Record
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            Backup History
          </h2>

          {records.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 text-center text-slate-400">
              No backup records found.
            </div>
          ) : (
            records.map((record) => (
              <article
                key={record.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-all font-semibold text-white">
                      {record.fileName || "Unnamed Backup"}
                    </h3>

                    <p className="mt-1 text-xs text-cyan-300">
                      Type: {record.backupType}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Created:{" "}
                      {record.createdAt.toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })}
                    </p>

                    {record.completedAt && (
                      <p className="mt-1 text-xs text-slate-500">
                        Completed:{" "}
                        {record.completedAt.toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Kolkata",
                        })}
                      </p>
                    )}

                    {record.errorMessage && (
                      <p className="mt-2 break-words text-xs text-red-400">
                        {record.errorMessage}
                      </p>
                    )}
                  </div>

                  <span className="rounded-full border border-cyan-900 px-3 py-1 text-xs text-cyan-300">
                    {record.status}
                  </span>
                </div>

                <form
                  action={updateBackupStatus}
                  className="mt-4 flex flex-wrap gap-2"
                >
                  <input type="hidden" name="id" value={record.id} />

                  <select
                    name="status"
                    defaultValue={record.status}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm text-white"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="RUNNING">Running</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="FAILED">Failed</option>
                  </select>

                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950"
                  >
                    Update Status
                  </button>
                </form>
              </article>
            ))
          )}
        </section>

        <section className="rounded-2xl border border-amber-800/50 bg-amber-950/20 p-4">
          <h3 className="font-semibold text-amber-300">
            Restore Protection
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            প্রকৃত backup file তৈরি, storage verification এবং
            নিরাপদ restore ব্যবস্থা এখনো সংযুক্ত হয়নি। তাই এই পেজ
            থেকে কোনো database restore করা সম্ভব নয়।
          </p>
        </section>
      </main>
    </AdminShell>
  );
}
