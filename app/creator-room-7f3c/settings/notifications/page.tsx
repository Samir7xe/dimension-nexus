import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");
  if (!expiry || !signature || !/^\d+$/.test(expiry) ||
      Number(expiry) <= Math.floor(Date.now() / 1000)) return false;

  const expected = createHmac("sha256", secret).update(expiry).digest("hex");
  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer);
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";
  if (!secret || !verifyToken(token, secret)) redirect("/creator-room-7f3c");
}

async function createNotification(formData: FormData) {
  "use server";
  await requireAdmin();

  const title = String(formData.get("title") || "").trim();
  const message = String(formData.get("message") || "").trim();
  const type = String(formData.get("type") || "INFO");
  const expiresValue = String(formData.get("expiresAt") || "").trim();

  if (!title || title.length > 150 || !message || message.length > 5000) {
    throw new Error("Title অথবা Message সঠিক নয়।");
  }

  if (!["INFO", "SUCCESS", "WARNING", "IMPORTANT"].includes(type)) {
    throw new Error("Notification type সঠিক নয়।");
  }

  const expiresAt = expiresValue ? new Date(expiresValue) : null;

  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    throw new Error("Expiry date সঠিক নয়।");
  }

  if (expiresAt && expiresAt <= new Date()) {
    throw new Error("Expiry date ভবিষ্যতের হতে হবে।");
  }

  await prisma.notification.create({
    data: {
      title,
      message,
      type: type as "INFO" | "SUCCESS" | "WARNING" | "IMPORTANT",
      isActive: true,
      isRead: false,
      expiresAt,
    },
  });

  redirect("/creator-room-7f3c/settings/notifications");
}

async function updateNotification(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const field = String(formData.get("field") || "");
  const value = String(formData.get("value") || "");

  if (!id || !["read", "active"].includes(field) ||
      !["true", "false"].includes(value)) {
    throw new Error("Invalid notification update.");
  }

  await prisma.notification.update({
    where: { id },
    data: field === "read"
      ? { isRead: value === "true" }
      : { isActive: value === "true" },
  });

  redirect("/creator-room-7f3c/settings/notifications");
}

async function deleteNotification(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = String(formData.get("id") || "");
  if (!id) throw new Error("Notification ID পাওয়া যায়নি।");

  await prisma.notification.delete({ where: { id } });
  redirect("/creator-room-7f3c/settings/notifications");
}

function dateLabel(date: Date | null) {
  if (!date) return "No expiry";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function NotificationsPage() {
  await requireAdmin();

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
            Admin Notification তৈরি করুন এবং Read/Unread,
            Active/Inactive ও Expiry নিয়ন্ত্রণ করুন।
          </p>

          <div className="stats">
            <div><strong>{notifications.length}</strong><span>Total</span></div>
            <div><strong>{unreadCount}</strong><span>Unread</span></div>
            <div><strong>{activeCount}</strong><span>Active</span></div>
            <div><strong>{expiredCount}</strong><span>Expired</span></div>
          </div>
        </section>

        <section className="panel">
          <div className="heading">
            <span className="eyebrow">CREATE NOTIFICATION</span>
            <h2>New Notification</h2>
          </div>

          <form action={createNotification} className="create-form">
            <label>
              Notification Title
              <input name="title" required maxLength={150}
                placeholder="Enter notification title" />
            </label>

            <label>
              Message
              <textarea name="message" required maxLength={5000}
                rows={5} placeholder="Write notification message..." />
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
              Expiry Date & Time (Optional)
              <input name="expiresAt" type="datetime-local" />
            </label>

            <p className="hint">
              Expiry date ফাঁকা রাখলে Notification-এর কোনো নির্দিষ্ট
              মেয়াদ থাকবে না।
            </p>

            <button type="submit">Create Notification</button>
          </form>
        </section>

        <section className="panel">
          <div className="heading">
            <span className="eyebrow">ALL RECORDS</span>
            <h2>Notification History</h2>
            <p>সর্বশেষ ২০০টি Notification এখানে দেখানো হচ্ছে।</p>
          </div>

          {notifications.length === 0 ? (
            <div className="empty">এখনো কোনো Notification তৈরি হয়নি।</div>
          ) : (
            <div className="notification-list">
              {notifications.map((item) => {
                const expired = item.expiresAt
                  ? item.expiresAt <= now
                  : false;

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
                      <span className={item.isActive && !expired ? "active" : "inactive"}>
                        {expired ? "EXPIRED" : item.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </div>

                    <div className="actions">
                      <form action={updateNotification}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="field" value="read" />
                        <input type="hidden" name="value" value={String(!item.isRead)} />
                        <button className="secondary" type="submit">
                          Mark as {item.isRead ? "Unread" : "Read"}
                        </button>
                      </form>

                      <form action={updateNotification}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="field" value="active" />
                        <input type="hidden" name="value" value={String(!item.isActive)} />
                        <button className="secondary" type="submit">
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </form>

                      <form action={deleteNotification}>
                        <input type="hidden" name="id" value={item.id} />
                        <button className="danger" type="submit">Delete</button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="notice">
          <strong>Notification Integration Notice</strong>
          <p>
            এই মডিউল Notification ডেটাবেসে সংরক্ষণ ও পরিচালনা করে।
            Admin Dashboard-এর Bell Icon, unread badge, real-time
            updates, push notification বা email delivery এখনো
            আলাদাভাবে integrate করতে হবে।
          </p>
        </section>
      </main>

      <style jsx>{`
        .notification-page { max-width: 1000px; margin: 0 auto; color: #eaf4ff; }
        .hero, .panel, .notice {
          padding: 20px; border: 1px solid #243951;
          border-radius: 17px; background: #0d1c30;
        }
        .hero { background: linear-gradient(125deg,#10243e,#0b182b); }
        .eyebrow { color: #22d3ee; font-size: 10px; font-weight: 800; letter-spacing: 1.4px; }
        h2 { margin: 9px 0; font-size: 20px; }
        .hero p, .heading p { color: #91a8c2; font-size: 12px; line-height: 1.7; }
        .stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; margin-top: 18px; }
        .stats div { display: grid; gap: 5px; padding: 12px 8px; background: #09182a; border: 1px solid #29445d; border-radius: 10px; }
        .stats strong { color: #22d3ee; font-size: 20px; }
        .stats span { color: #91a8c2; font-size: 10px; }
        .panel { margin-top: 18px; }
        .heading { margin-bottom: 16px; }
        .heading p { margin: 5px 0 0; }
        .create-form { display: grid; gap: 14px; }
        label { display: grid; gap: 7px; color: #c8d8e9; font-size: 11px; font-weight: 700; }
        input, textarea, select {
          width: 100%; box-sizing: border-box; padding: 12px;
          border: 1px solid #304963; border-radius: 9px;
          background: #081729; color: #eaf4ff; font: inherit; font-size: 12px;
        }
        textarea { resize: vertical; line-height: 1.6; }
        input:focus, textarea:focus, select:focus { outline: 1px solid #22d3ee; border-color: #22d3ee; }
        .hint { margin: -4px 0 0; color: #8ca4bd; font-size: 10px; line-height: 1.6; }
        button { border: 0; border-radius: 9px; padding: 11px; background: #0891b2; color: white; font-size: 11px; font-weight: 800; cursor: pointer; }
        .create-form > button { min-height: 43px; }
        .notification-list { display: grid; gap: 12px; }
        .notification-card { padding: 15px; border: 1px solid #29445d; border-radius: 12px; background: #09182a; }
        .top-row, .status-row, .actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
        .type, .read, .unread, .active, .inactive { padding: 5px 8px; border-radius: 6px; font-size: 9px; font-weight: 800; }
        .type { background: #17344d; color: #8bdcff; }
        .type.success { background: #12382f; color: #8af0c9; }
        .type.warning { background: #3a2e19; color: #f7ce7e; }
        .type.important { background: #42232b; color: #ffabb9; }
        .read { background: #12382f; color: #8af0c9; }
        .unread { background: #17344d; color: #8bdcff; }
        h3 { margin: 13px 0 7px; font-size: 15px; overflow-wrap: anywhere; }
        .message { color: #a8bad0; font-size: 11px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; }
        .details { display: grid; gap: 6px; margin-top: 12px; color: #819ab4; font-size: 10px; }
        .status-row { margin-top: 12px; }
        .active { background: #12382f; color: #8af0c9; }
        .inactive { background: #39252a; color: #ffabb9; }
        .actions { margin-top: 13px; }
        .actions form { flex: 1; min-width: 90px; }
        .actions button { width: 100%; padding: 10px 7px; }
        .secondary { background: #183852; color: #bdeaff; border: 1px solid #315b78; }
        .danger { background: #49252d; color: #ffb3bf; border: 1px solid #793744; }
        .empty { padding: 20px; border: 1px dashed #38516a; border-radius: 12px; color: #91a8c2; text-align: center; font-size: 12px; }
        .notice { margin-top: 18px; border-color: #6b5230; background: #292317; }
        .notice strong { color: #f5c875; font-size: 11px; }
        .notice p { color: #d2c2a5; font-size: 11px; line-height: 1.8; }
        @media(max-width: 480px) {
          .hero, .panel, .notice { padding: 15px; }
          .stats { grid-template-columns: repeat(2,1fr); }
          .actions { display: grid; grid-template-columns: 1fr 1fr; }
          .actions form:last-child { grid-column: 1 / -1; }
        }
      `}</style>
    </AdminShell>
  );
            }
