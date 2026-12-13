
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const PAGE_PATH = "/creator-room-7f3c/settings/notifications";
const TYPES = ["INFO", "SUCCESS", "WARNING", "IMPORTANT"] as const;

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function readField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function createNotification(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = readField(formData, "title");
  const message = readField(formData, "message");
  const type = readField(formData, "type");
  const expiresValue = readField(formData, "expiresAt");

  if (
    !title ||
    title.length > 150 ||
    !message ||
    message.length > 5000 ||
    !TYPES.includes(type as (typeof TYPES)[number])
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const expiresAt = expiresValue ? new Date(expiresValue) : null;

  if (
    expiresAt &&
    (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date())
  ) {
    redirect(`${PAGE_PATH}?error=expiry`);
  }

  try {
    await prisma.notification.create({
      data: {
        title,
        message,
        type: type as (typeof TYPES)[number],
        isActive: true,
        isRead: false,
        expiresAt,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=save-failed`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=created`);
}

async function updateNotification(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = readField(formData, "id");
  const field = readField(formData, "field");
  const value = readField(formData, "value");

  if (
    !id ||
    !["read", "active"].includes(field) ||
    !["true", "false"].includes(value)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  try {
    const existing = await prisma.notification.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) redirect(`${PAGE_PATH}?error=notfound`);

    await prisma.notification.update({
      where: { id },
      data:
        field === "read"
          ? { isRead: value === "true" }
          : { isActive: value === "true" },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=update-failed`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteNotification(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = readField(formData, "id");
  const confirmation = readField(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${PAGE_PATH}?error=confirmation`);
  }

  try {
    const existing = await prisma.notification.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) redirect(`${PAGE_PATH}?error=notfound`);

    await prisma.notification.delete({ where: { id } });
  } catch {
    redirect(`${PAGE_PATH}?error=delete-failed`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=deleted`);
}

function dateLabel(date: Date | null) {
  if (!date) return "No expiry";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const now = new Date();

  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const activeCount = notifications.filter((item) => item.isActive).length;
  const expiredCount = notifications.filter(
    (item) => item.expiresAt && item.expiresAt <= now
  ).length;

  const errors: Record<string, string> = {
    invalid: "Notification-এর তথ্য সঠিকভাবে পূরণ করুন।",
    expiry: "Expiry Date অবশ্যই ভবিষ্যতের হতে হবে।",
    notfound: "Notification-টি পাওয়া যায়নি।",
    confirmation: "মুছে ফেলার নিশ্চিতকরণ সঠিক নয়।",
    "save-failed": "Notification তৈরি করা যায়নি।",
    "update-failed": "Notification আপডেট করা যায়নি।",
    "delete-failed": "Notification মুছে ফেলা যায়নি।",
  };

  const successes: Record<string, string> = {
    created: "নতুন Notification তৈরি হয়েছে।",
    updated: "Notification-এর পরিবর্তন সংরক্ষণ হয়েছে।",
    deleted: "Notification মুছে ফেলা হয়েছে।",
  };

  return (
    <AdminShell
      activeGroup="settings"
      title="Notifications"
      description="Create and manage admin notifications."
    >
      <main className="notification-page">
        <section className="hero">
          <span className="eyebrow">NOTIFICATION CENTER</span>
          <h2>Notification Management</h2>
          <p>
            Notification তৈরি করুন, Read/Unread এবং Active/Inactive
            নিয়ন্ত্রণ করুন, প্রয়োজনে Expiry নির্ধারণ করুন।
          </p>

          <div className="stats">
            <div><strong>{notifications.length}</strong><span>Total</span></div>
            <div><strong>{unreadCount}</strong><span>Unread</span></div>
            <div><strong>{activeCount}</strong><span>Active</span></div>
            <div><strong>{expiredCount}</strong><span>Expired</span></div>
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

        <section className="panel">
          <div className="heading">
            <span className="eyebrow">CREATE NOTIFICATION</span>
            <h2>New Notification</h2>
            <p>নতুন Admin Notification তৈরি করুন।</p>
          </div>

          <form action={createNotification} className="create-form">
            <label>
              Notification Title
              <input
                name="title"
                required
                maxLength={150}
                placeholder="Enter notification title"
              />
            </label>

            <label>
              Message
              <textarea
                name="message"
                required
                maxLength={5000}
                rows={5}
                placeholder="Write notification message..."
              />
            </label>

            <label>
              Notification Type
              <select name="type" defaultValue="INFO">
                <option value="INFO">Information</option>
                <option value="SUCCESS">Success</option>
                <option value="WARNING">Warning</option>
                <option value="IMPORTANT">Important</option>
              </select>
            </label>

            <label>
              Expiry Date &amp; Time (Optional)
              <input name="expiresAt" type="datetime-local" />
            </label>

            <p className="hint">
              Expiry Date ফাঁকা রাখলে Notification-এর নির্দিষ্ট মেয়াদ থাকবে না।
            </p>

            <button type="submit" className="primary">
              Create Notification
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="heading">
            <span className="eyebrow">ALL RECORDS</span>
            <h2>Notification History</h2>
            <p>সর্বশেষ ২০০টি Notification দেখানো হচ্ছে।</p>
          </div>

          {notifications.length === 0 ? (
            <div className="empty">
              এখনো কোনো Notification তৈরি হয়নি।
            </div>
          ) : (
            <div className="notification-list">
              {notifications.map((item) => {
                const expired = Boolean(
                  item.expiresAt && item.expiresAt <= now
                );

                return (
                  <article className="notification-card" key={item.id}>
                    <div className="top-row">
                      <span className={`type ${item.type.toLowerCase()}`}>
                        {item.type}
                      </span>
                      <span className={item.isRead ? "read" : "unread"}>
                        {item.isRead ? "READ" : "UNREAD"}
                      </span>
                    </div>

                    <h3>{item.title}</h3>
                    <p className="message">{item.message}</p>

                    <div className="details">
                      <span>Created: {dateLabel(item.createdAt)}</span>
                      <span>Expires: {dateLabel(item.expiresAt)}</span>
                    </div>

                    <div className="status-row">
                      <span className={
                        expired
                          ? "expired"
                          : item.isActive
                            ? "active"
                            : "inactive"
                      }>
                        {expired
                          ? "EXPIRED"
                          : item.isActive
                            ? "ACTIVE"
                            : "INACTIVE"}
                      </span>
                    </div>

                    <div className="actions">
                      <form action={updateNotification}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="field" value="read" />
                        <input
                          type="hidden"
                          name="value"
                          value={String(!item.isRead)}
                        />
                        <button className="secondary" type="submit">
                          Mark as {item.isRead ? "Unread" : "Read"}
                        </button>
                      </form>

                      <form action={updateNotification}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="field" value="active" />
                        <input
                          type="hidden"
                          name="value"
                          value={String(!item.isActive)}
                        />
                        <button className="secondary" type="submit">
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    </div>

                    <details className="delete-panel">
                      <summary>Delete Notification</summary>
                      <div className="delete-content">
                        <strong>এই Notification স্থায়ীভাবে মুছে যাবে।</strong>
                        <p>এই কাজটি ফিরিয়ে নেওয়া যাবে না।</p>

                        <form action={deleteNotification} className="delete-form">
                          <input type="hidden" name="id" value={item.id} />
                          <label>
                            নিশ্চিত করতে DELETE লিখুন
                            <input
                              name="confirmation"
                              required
                              pattern="DELETE"
                              autoComplete="off"
                              placeholder="DELETE"
                            />
                          </label>
                          <button type="submit" className="danger">
                            Permanently Delete
                          </button>
                        </form>
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="integration-note">
          <strong>Notification Integration Status</strong>
          <p>
            এই মডিউল Notification ডেটাবেসে সংরক্ষণ ও পরিচালনা করে।
            Website-এর Bell Icon, unread badge, real-time updates,
            push notification এবং email delivery এখনো আলাদাভাবে
            সংযুক্ত করতে হবে।
          </p>
        </section>
      </main>

      <style>{`
        .notification-page{max-width:1000px;margin:0 auto;color:#eaf4ff}
        .hero,.panel,.integration-note{padding:20px;border:1px solid #243951;border-radius:17px;background:#0d1c30}
        .hero{background:linear-gradient(125deg,#10243e,#0b182b)}
        .eyebrow{color:#22d3ee;font-size:10px;font-weight:800;letter-spacing:1.4px}
        h2{margin:9px 0;font-size:20px}
        .hero p,.heading p{color:#91a8c2;font-size:12px;line-height:1.7}
        .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:18px}
        .stats div{display:grid;gap:5px;padding:12px 8px;background:#09182a;border:1px solid #29445d;border-radius:10px}
        .stats strong{color:#22d3ee;font-size:20px}
        .stats span{color:#91a8c2;font-size:10px}
        .panel{margin-top:18px}
        .heading{margin-bottom:16px}
        .heading p{margin:5px 0 0}
        .create-form,.delete-form{display:grid;gap:14px}
        label{display:grid;gap:7px;color:#c8d8e9;font-size:11px;font-weight:700}
        input,textarea,select{width:100%;box-sizing:border-box;padding:12px;border:1px solid #304963;border-radius:9px;background:#081729;color:#eaf4ff;font:inherit;font-size:12px}
        textarea{resize:vertical;line-height:1.6}
        input:focus,textarea:focus,select:focus{outline:1px solid #22d3ee;border-color:#22d3ee}
        .hint{margin:-4px 0 0;color:#8ca4bd;font-size:10px;line-height:1.6}
        button{border:0;border-radius:9px;padding:11px;font-size:11px;font-weight:800;cursor:pointer}
        .primary{min-height:43px;background:linear-gradient(110deg,#70e8dc,#75a8ff);color:#061526}
        .notification-list{display:grid;gap:12px}
        .notification-card{padding:15px;border:1px solid #29445d;border-radius:12px;background:#09182a}
        .top-row,.status-row,.actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
        .type,.read,.unread,.active,.inactive,.expired{padding:5px 8px;border-radius:6px;font-size:9px;font-weight:800}
        .type{background:#17344d;color:#8bdcff}
        .type.success{background:#12382f;color:#8af0c9}
        .type.warning{background:#3a2e19;color:#f7ce7e}
        .type.important{background:#42232b;color:#ffabb9}
        .read,.active{background:#12382f;color:#8af0c9}
        .unread{background:#17344d;color:#8bdcff}
        .inactive,.expired{background:#39252a;color:#ffabb9}
        h3{margin:13px 0 7px;font-size:15px;overflow-wrap:anywhere}
        .message{color:#a8bad0;font-size:11px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}
        .details{display:grid;gap:6px;margin-top:12px;color:#819ab4;font-size:10px}
        .status-row{margin-top:12px}
        .actions{margin-top:13px}
        .actions form{flex:1;min-width:110px}
        .actions button{width:100%;padding:10px 7px}
        .secondary{background:#183852;color:#bdeaff;border:1px solid #315b78}
        .delete-panel{margin-top:12px;border:1px solid #793744;border-radius:10px;background:#211923;overflow:hidden}
        .delete-panel summary{padding:13px;color:#ffb3bf;font-size:11px;font-weight:800;cursor:pointer}
        .delete-content{padding:13px;border-top:1px solid #793744}
        .delete-content strong{color:#ffb6bd;font-size:11px}
        .delete-content p{color:#c6a6ad;font-size:10px}
        .danger{background:#542632;border:1px solid #a34c58;color:#ffe2e5}
        .empty{padding:20px;border:1px dashed #38516a;border-radius:12px;color:#91a8c2;text-align:center;font-size:12px}
        .notice{margin-top:14px;padding:13px;border-radius:10px;font-size:12px;line-height:1.7}
        .error{border:1px solid #87434c;background:#321c2a;color:#ffb9c2}
        .success{border:1px solid #286b61;background:#102e30;color:#8ce8d7}
        .integration-note{margin-top:18px;border-color:#6b5230;background:#292317}
        .integration-note strong{color:#f5c875;font-size:11px}
        .integration-note p{color:#d2c2a5;font-size:11px;line-height:1.8}
        @media(max-width:480px){.hero,.panel,.integration-note{padding:15px}.stats{grid-template-columns:repeat(2,1fr)}.actions{display:grid;grid-template-columns:1fr 1fr}}
      `}</style>
    </AdminShell>
  );
}
