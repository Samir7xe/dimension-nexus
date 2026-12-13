
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const SUPPORT_PATH = "/creator-room-7f3c/information/support";
const VALID_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function safeStatus(value: string) {
  return VALID_STATUSES.includes(value as (typeof VALID_STATUSES)[number]);
}

async function updateSupportMessage(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = field(formData, "id");
  const status = field(formData, "status");
  const reply = field(formData, "reply");

  if (!id || !safeStatus(status) || reply.length > 10000) {
    redirect(`${SUPPORT_PATH}?error=invalid`);
  }

  const existing = await prisma.supportMessage.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${SUPPORT_PATH}?error=notfound`);

  await prisma.supportMessage.update({
    where: { id },
    data: {
      status: status as (typeof VALID_STATUSES)[number],
      adminReply: reply || null,
      repliedAt: reply ? new Date() : null,
    },
  });

  revalidatePath(SUPPORT_PATH);
  redirect(`${SUPPORT_PATH}?success=updated`);
}

async function deleteSupportMessage(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = field(formData, "id");
  const confirmation = field(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${SUPPORT_PATH}?error=confirmation`);
  }

  const existing = await prisma.supportMessage.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${SUPPORT_PATH}?error=notfound`);

  await prisma.supportMessage.delete({ where: { id } });

  revalidatePath(SUPPORT_PATH);
  redirect(`${SUPPORT_PATH}?success=deleted`);
}

function dateLabel(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";

  const statusFilter =
    typeof params.status === "string" && safeStatus(params.status)
      ? params.status
      : "";

  const where = {
    ...(statusFilter
      ? { status: statusFilter as (typeof VALID_STATUSES)[number] }
      : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { email: { contains: query, mode: "insensitive" as const } },
            { subject: { contains: query, mode: "insensitive" as const } },
            { message: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [messages, total, open, inProgress, resolved, closed, matching] =
    await Promise.all([
      prisma.supportMessage.findMany({
        where,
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
          updatedAt: true,
        },
      }),
      prisma.supportMessage.count(),
      prisma.supportMessage.count({ where: { status: "OPEN" } }),
      prisma.supportMessage.count({ where: { status: "IN_PROGRESS" } }),
      prisma.supportMessage.count({ where: { status: "RESOLVED" } }),
      prisma.supportMessage.count({ where: { status: "CLOSED" } }),
      prisma.supportMessage.count({ where }),
    ]);

  const errors: Record<string, string> = {
    invalid: "তথ্য সঠিকভাবে পূরণ করুন।",
    notfound: "মেসেজটি পাওয়া যায়নি।",
    confirmation: "মুছে ফেলার নিশ্চিতকরণ সঠিক নয়।",
  };

  const successes: Record<string, string> = {
    updated: "Support Message সফলভাবে আপডেট হয়েছে।",
    deleted: "Support Message মুছে ফেলা হয়েছে।",
  };

  return (
    <AdminShell
      activeGroup="information"
      title="Messages & Support"
      description="Manage customer messages, support requests and replies."
    >
      <main className="support-page">
        <section className="hero">
          <span className="eyebrow">CUSTOMER SUPPORT</span>
          <h2>Support Inbox</h2>
          <p>
            ইউজারদের পাঠানো মেসেজ দেখুন, উত্তর দিন এবং Support Status পরিচালনা করুন।
          </p>

          <div className="stats">
            <div><strong>{total}</strong><span>Total</span></div>
            <div><strong>{open}</strong><span>Open</span></div>
            <div><strong>{inProgress}</strong><span>In Progress</span></div>
            <div><strong>{resolved}</strong><span>Resolved</span></div>
            <div><strong>{closed}</strong><span>Closed</span></div>
          </div>
        </section>

        {params.error && errors[params.error] && (
          <div className="notice error" role="alert">
            {errors[params.error]}
          </div>
        )}

        {params.success && successes[params.success] && (
          <div className="notice success" role="status">
            {successes[params.success]}
          </div>
        )}

        <section className="filter-panel">
          <span className="eyebrow">MESSAGE FILTERS</span>
          <h2>Find a Message</h2>

          <form method="GET" className="filter-form">
            <input
              name="q"
              type="search"
              defaultValue={query}
              maxLength={100}
              placeholder="Search name, email, subject or message..."
            />

            <select name="status" defaultValue={statusFilter}>
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

            <button type="submit">Apply Filters</button>
            {(query || statusFilter) && <a href={SUPPORT_PATH}>Clear</a>}
          </form>

          <p className="result-count">
            {matching.toLocaleString("en-IN")} matching messages
          </p>
        </section>

        <section className="inbox">
          <div className="section-heading">
            <span className="eyebrow">SUPPORT RECORDS</span>
            <h2>Messages</h2>
          </div>

          {messages.length === 0 ? (
            <div className="empty">
              এই ফিল্টারে কোনো Support Message পাওয়া যায়নি।
            </div>
          ) : (
            <div className="message-list">
              {messages.map((item) => (
                <article className="message-card" key={item.id}>
                  <div className="message-heading">
                    <div className="sender">
                      <h3>{item.subject}</h3>
                      <strong>{item.name || "Unknown Sender"}</strong>
                      <a href={`mailto:${encodeURIComponent(item.email)}`}>
                        {item.email}
                      </a>
                    </div>

                    <span className={`status status-${item.status.toLowerCase()}`}>
                      {item.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="message-body">
                    <span className="eyebrow">CUSTOMER MESSAGE</span>
                    <p>{item.message}</p>
                  </div>

                  <div className="timestamps">
                    <span>Received: {dateLabel(item.createdAt)}</span>
                    <span>Updated: {dateLabel(item.updatedAt)}</span>
                  </div>

                  {item.adminReply && (
                    <div className="saved-reply">
                      <span className="eyebrow">SAVED ADMIN REPLY</span>
                      <p>{item.adminReply}</p>
                      {item.repliedAt && (
                        <small>Replied: {dateLabel(item.repliedAt)}</small>
                      )}
                    </div>
                  )}

                  <details className="manage-panel">
                    <summary>Manage Message & Reply</summary>

                    <form action={updateSupportMessage} className="manage-form">
                      <input type="hidden" name="id" value={item.id} />

                      <label>
                        Support Status
                        <select name="status" defaultValue={item.status}>
                          <option value="OPEN">Open</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="CLOSED">Closed</option>
                        </select>
                      </label>

                      <label>
                        Admin Reply
                        <textarea
                          name="reply"
                          rows={5}
                          maxLength={10000}
                          defaultValue={item.adminReply || ""}
                          placeholder="Write a reply for this customer..."
                        />
                      </label>

                      <p className="hint">
                        Reply এখানে ডেটাবেসে সংরক্ষিত হবে। Customer-কে Email পাঠানো এখনো সংযুক্ত নয়।
                      </p>

                      <button type="submit">Save Message Changes</button>
                    </form>
                  </details>

                  <details className="delete-panel">
                    <summary>Delete Support Message</summary>

                    <div className="delete-content">
                      <strong>এই মেসেজটি স্থায়ীভাবে মুছে যাবে।</strong>
                      <p>এই কাজটি ফিরিয়ে নেওয়া যাবে না।</p>

                      <form action={deleteSupportMessage} className="delete-form">
                        <input type="hidden" name="id" value={item.id} />

                        <label>
                          নিশ্চিত করতে DELETE লিখুন
                          <input
                            name="confirmation"
                            required
                            pattern="DELETE"
                            autoComplete="off"
                          />
                        </label>

                        <button type="submit" className="delete-button">
                          Permanently Delete Message
                        </button>
                      </form>
                    </div>
                  </details>
                </article>
              ))}
            </div>
          )}

          {matching > 100 && (
            <p className="limit-note">
              সর্বোচ্চ ১০০টি মেসেজ দেখানো হচ্ছে। নির্দিষ্ট মেসেজ খুঁজতে Search ব্যবহার করুন।
            </p>
          )}
        </section>

        <section className="integration-note">
          <strong>Support Delivery Status</strong>
          <p>
            Admin Reply ডেটাবেসে সংরক্ষিত হয়। Customer-facing reply notification,
            email delivery এবং live chat integration এখনো আলাদাভাবে যুক্ত করতে হবে।
          </p>
        </section>
      </main>

      <style>{`
        .support-page { max-width: 1000px; margin: 0 auto; color: #eaf4ff; }
        .hero,.filter-panel,.inbox,.integration-note { padding: 20px; border: 1px solid #243951; border-radius: 17px; background: #0d1c30; }
        .hero { background: linear-gradient(125deg,#10243e,#0b182b); border-color: #24445d; }
        .eyebrow { color: #22d3ee; font-size: 10px; font-weight: 800; letter-spacing: 1.4px; }
        h2 { margin: 9px 0; font-size: 20px; }
        .hero>p { color: #91a8c2; font-size: 12px; line-height: 1.7; }
        .stats { display: grid; grid-template-columns: repeat(5,1fr); gap: 8px; margin-top: 18px; }
        .stats div { display: grid; gap: 5px; padding: 12px 9px; border: 1px solid #29445d; border-radius: 10px; background: #09182a; }
        .stats strong { color: #22d3ee; font-size: 21px; }
        .stats span { color: #91a8c2; font-size: 10px; }
        .notice { margin-top: 14px; padding: 13px; border-radius: 10px; font-size: 12px; }
        .error { border: 1px solid #87434c; background: #321c2a; color: #ffb9c2; }
        .success { border: 1px solid #286b61; background: #102e30; color: #8ce8d7; }
        .filter-panel,.inbox { margin-top: 18px; }
        .filter-form { display: grid; grid-template-columns: 2fr 1fr auto auto; gap: 9px; margin-top: 14px; }
        input,textarea,select { width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid #304761; border-radius: 9px; outline: none; background: #081629; color: #edf5ff; font: inherit; font-size: 12px; }
        input:focus,textarea:focus,select:focus { border-color: #22d3ee; }
        button { min-height: 42px; padding: 0 15px; border: 0; border-radius: 9px; background: linear-gradient(110deg,#70e8dc,#75a8ff); color: #061526; font-size: 11px; font-weight: 800; cursor: pointer; }
        .filter-form a { display: flex; align-items: center; color: #22d3ee; font-size: 12px; text-decoration: none; }
        .result-count,.limit-note { margin-top: 12px; color: #91a8c2; font-size: 11px; }
        .section-heading { margin-bottom: 15px; }
        .message-list { display: grid; gap: 13px; }
        .message-card { padding: 16px; border: 1px solid #29445d; border-radius: 13px; background: #09182a; }
        .message-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
        .sender { min-width: 0; display: grid; gap: 5px; }
        .sender h3 { margin: 0 0 5px; color: #f0f7ff; font-size: 15px; overflow-wrap: anywhere; }
        .sender strong { color: #c4d9ed; font-size: 12px; }
        .sender a { color: #71dced; font-size: 11px; overflow-wrap: anywhere; }
        .status { flex-shrink: 0; padding: 6px 9px; border-radius: 7px; font-size: 9px; font-weight: 800; }
        .status-open { background: #3a2e19; color: #f7ce7e; }
        .status-in_progress { background: #17344d; color: #8bdcff; }
        .status-resolved { background: #12382f; color: #8af0c9; }
        .status-closed { background: #342a39; color: #d9b9f4; }
        .message-body { margin-top: 15px; padding: 13px; border-radius: 10px; background: #0d2033; }
        .message-body p,.saved-reply p { margin: 8px 0 0; color: #d2dfed; font-size: 12px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; }
        .timestamps { display: grid; gap: 5px; margin-top: 12px; color: #819ab4; font-size: 10px; }
        .saved-reply { margin-top: 13px; padding: 13px; border: 1px solid #285064; border-radius: 10px; background: #0b2030; }
        .saved-reply small { display: block; margin-top: 9px; color: #819ab4; font-size: 10px; }
        .manage-panel,.delete-panel { margin-top: 11px; border: 1px solid #29445d; border-radius: 10px; background: #0c2033; overflow: hidden; }
        .manage-panel summary,.delete-panel summary { padding: 13px; color: #8ce8ed; font-size: 12px; font-weight: 800; cursor: pointer; }
        .manage-panel[open] summary,.delete-panel[open] summary { border-bottom: 1px solid #29445d; }
        .manage-form,.delete-form { display: grid; gap: 13px; padding: 14px; }
        .manage-form label,.delete-form label { display: grid; gap: 7px; color: #c8d8e9; font-size: 11px; font-weight: 700; }
        textarea { resize: vertical; line-height: 1.7; }
        .hint { margin: -4px 0 0; color: #91a8c2; font-size: 10px; line-height: 1.7; }
        .delete-content { padding: 14px; }
        .delete-content>strong { color: #ffb6bd; font-size: 12px; }
        .delete-content>p { color: #a9bfd3; font-size: 11px; }
        .delete-button { background: #542632; border: 1px solid #a34c58; color: #ffe2e5; }
        .empty { padding: 22px; border: 1px dashed #38516a; border-radius: 12px; color: #91a8c2; text-align: center; font-size: 12px; }
        .integration-note { margin-top: 18px; border-color: #6b5230; background: #292317; }
        .integration-note strong { color: #f5c875; font-size: 11px; }
        .integration-note p { color: #d2c2a5; font-size: 11px; line-height: 1.8; }
        @media(max-width:700px) { .filter-form { grid-template-columns: 1fr 1fr; } .filter-form input { grid-column: 1/-1; } .stats { grid-template-columns: repeat(3,1fr); } }
        @media(max-width:430px) { .hero,.filter-panel,.inbox,.integration-note { padding: 15px; } .stats { grid-template-columns: repeat(2,1fr); } .message-heading { flex-direction: column; } }
      `}</style>
    </AdminShell>
  );
}
