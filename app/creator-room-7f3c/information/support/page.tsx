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

async function updateSupportMessage(formData: FormData) {
  "use server";

  if (!(await verifyAdmin())) redirect("/creator-room-7f3c");

  const id = String(formData.get("id") || "").trim();
  const status = String(formData.get("status") || "").trim();
  const reply = String(formData.get("reply") || "").trim();

  if (!id || !["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status)) {
    throw new Error("Invalid support message update.");
  }

  if (reply.length > 10000) {
    throw new Error("Reply is too long.");
  }

  const existing = await prisma.supportMessage.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) throw new Error("Support message not found.");

  await prisma.supportMessage.update({
    where: { id },
    data: {
      status: status as "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED",
      ...(reply
        ? {
            adminReply: reply,
            repliedAt: new Date(),
          }
        : {}),
    },
  });

  redirect("/creator-room-7f3c/information/support");
}

export default async function SupportPage() {
  if (!(await verifyAdmin())) redirect("/creator-room-7f3c");

  const [messages, total, open, inProgress, resolved, closed] =
    await Promise.all([
      prisma.supportMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          subject: true,
          message: true,
          status: true,
          adminReply: true,
          repliedAt: true,
          createdAt: true,
        },
      }),
      prisma.supportMessage.count(),
      prisma.supportMessage.count({ where: { status: "OPEN" } }),
      prisma.supportMessage.count({ where: { status: "IN_PROGRESS" } }),
      prisma.supportMessage.count({ where: { status: "RESOLVED" } }),
      prisma.supportMessage.count({ where: { status: "CLOSED" } }),
    ]);

  return (
    <AdminShell
      activeGroup="information"
      title="Messages & Support"
      description="Customer messages, support requests and admin replies."
    >
      <main className="space-y-5">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            ["Total", total],
            ["Open", open],
            ["In Progress", inProgress],
            ["Resolved", resolved],
            ["Closed", closed],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-4"
            >
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-2 text-2xl font-bold text-cyan-300">{value}</p>
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            Support Inbox
          </h2>

          {messages.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
              No support messages found.
            </div>
          ) : (
            messages.map((item) => (
              <article
                key={item.id}
                className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-white">
                      {item.subject}
                    </h3>
                    <p className="mt-1 text-sm text-cyan-300">
                      {item.name || "Unknown sender"}
                    </p>
                    <p className="break-all text-xs text-slate-400">
                      {item.email}
                    </p>
                  </div>

                  <span className="rounded-full border border-cyan-900 px-3 py-1 text-xs text-cyan-300">
                    {item.status.replace("_", " ")}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-950 p-3">
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
                    {item.message}
                  </p>
                </div>

                <p className="text-xs text-slate-500">
                  Received:{" "}
                  {item.createdAt.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  })}
                </p>

                {item.adminReply && (
                  <div className="rounded-xl border border-cyan-900/50 bg-cyan-950/20 p-3">
                    <p className="text-xs font-semibold text-cyan-300">
                      Saved Admin Reply
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-200">
                      {item.adminReply}
                    </p>
                    {item.repliedAt && (
                      <p className="mt-2 text-xs text-slate-500">
                        Replied:{" "}
                        {item.repliedAt.toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Kolkata",
                        })}
                      </p>
                    )}
                  </div>
                )}

                <form action={updateSupportMessage} className="space-y-3">
                  <input type="hidden" name="id" value={item.id} />

                  <label className="block text-sm text-slate-300">
                    Update Status
                  </label>
                  <select
                    name="status"
                    defaultValue={item.status}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>

                  <label className="block text-sm text-slate-300">
                    Admin Reply
                  </label>
                  <textarea
                    name="reply"
                    rows={4}
                    maxLength={10000}
                    placeholder="Write or update an admin reply..."
                    defaultValue={item.adminReply || ""}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
                  />

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-cyan-500 p-3 font-semibold text-slate-950"
                  >
                    Save Changes
                  </button>
                </form>
              </article>
            ))
          )}
        </section>

        <p className="text-xs leading-6 text-slate-500">
          Admin replies are saved in the database. Email delivery and
          customer-facing support notifications are not connected yet.
          সর্বশেষ ১০০টি মেসেজ এখানে দেখানো হচ্ছে।
        </p>
      </main>
    </AdminShell>
  );
      }
