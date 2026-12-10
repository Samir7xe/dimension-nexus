
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");

  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer)
  );
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }
}

async function createAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const type = String(formData.get("type") || "INFO");
  const scope = String(formData.get("scope") || "GLOBAL");
  const productId = String(formData.get("productId") || "").trim();
  const startsValue = String(formData.get("startsAt") || "").trim();
  const endsValue = String(formData.get("endsAt") || "").trim();

  if (
    !title ||
    title.length > 150 ||
    !description ||
    description.length > 5000
  ) {
    throw new Error("Title অথবা Description সঠিক নয়।");
  }

  if (!["INFO", "SUCCESS", "WARNING", "IMPORTANT"].includes(type)) {
    throw new Error("Announcement type সঠিক নয়।");
  }

  if (!["GLOBAL", "PRODUCT"].includes(scope)) {
    throw new Error("Announcement scope সঠিক নয়।");
  }

  if (scope === "PRODUCT" && !productId) {
    throw new Error("একটি Product নির্বাচন করুন।");
  }

  if (scope === "GLOBAL" && productId) {
    throw new Error("Global Announcement-এর জন্য Product নির্বাচন করবেন না।");
  }

  const startsAt = startsValue ? new Date(startsValue) : null;
  const endsAt = endsValue ? new Date(endsValue) : null;

  if (
    (startsAt && Number.isNaN(startsAt.getTime())) ||
    (endsAt && Number.isNaN(endsAt.getTime()))
  ) {
    throw new Error("তারিখ সঠিক নয়।");
  }

  if (startsAt && endsAt && endsAt <= startsAt) {
    throw new Error("End date অবশ্যই Start date-এর পরে হতে হবে।");
  }

  if (productId) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      throw new Error("নির্বাচিত Product পাওয়া যায়নি।");
    }
  }

  await prisma.announcement.create({
    data: {
      title,
      description,
      type: type as "INFO" | "SUCCESS" | "WARNING" | "IMPORTANT",
      isGlobal: scope === "GLOBAL",
      productId: scope === "PRODUCT" ? productId : null,
      startsAt,
      endsAt,
      isActive: true,
      isVisible: true,
    },
  });

  redirect("/creator-room-7f3c/settings/announcements");
}

async function updateAnnouncementState(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = String(formData.get("id") || "");
  const field = String(formData.get("field") || "");
  const value = String(formData.get("value") || "");

  if (
    !id ||
    !["active", "visible"].includes(field) ||
    !["true", "false"].includes(value)
  ) {
    throw new Error("Invalid update request.");
  }

  await prisma.announcement.update({
    where: { id },
    data:
      field === "active"
        ? { isActive: value === "true" }
        : { isVisible: value === "true" },
  });

  redirect("/creator-room-7f3c/settings/announcements");
}

async function deleteAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = String(formData.get("id") || "");

  if (!id) {
    throw new Error("Announcement ID পাওয়া যায়নি।");
  }

  await prisma.announcement.delete({ where: { id } });

  redirect("/creator-room-7f3c/settings/announcements");
}

function dateLabel(date: Date | null) {
  if (!date) return "Not scheduled";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function AnnouncementsPage() {
  await requireAdmin();

  const [announcements, products] = await Promise.all([
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { name: true, slug: true } },
      },
    }),
    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const now = new Date();

  const activeCount = announcements.filter(
    (item) => item.isActive
  ).length;

  const scheduledCount = announcements.filter(
    (item) => item.startsAt && item.startsAt > now
  ).length;

  const globalCount = announcements.filter(
    (item) => item.isGlobal
  ).length;

  return (
    <AdminShell
      activeGroup="settings"
      title="Announcements"
      description="Create, schedule and manage platform announcements."
    >
      <main className="ann-page">
        <section className="hero">
          <span className="eyebrow">ANNOUNCEMENT CONTROL CENTER</span>
          <h2>Platform Communication</h2>
          <p>
            Global অথবা নির্দিষ্ট Product-এর জন্য Announcement তৈরি
            এবং তার প্রকাশের অবস্থা নিয়ন্ত্রণ করুন।
          </p>

          <div className="stats">
            <div><strong>{announcements.length}</strong><span>Total</span></div>
            <div><strong>{activeCount}</strong><span>Active</span></div>
            <div><strong>{scheduledCount}</strong><span>Scheduled</span></div>
            <div><strong>{globalCount}</strong><span>Global</span></div>
          </div>
        </section>

        <section className="panel">
          <div className="heading">
            <span className="eyebrow">CREATE NEW</span>
            <h2>New Announcement</h2>
          </div>

          <form action={createAnnouncement} className="create-form">
            <label>
              Announcement Title
              <input
                name="title"
                required
                maxLength={150}
                placeholder="Enter announcement title"
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                required
                maxLength={5000}
                rows={5}
                placeholder="Write announcement details..."
              />
            </label>

            <div className="two">
              <label>
                Announcement Type
                <select name="type" defaultValue="INFO">
                  <option value="INFO">Information</option>
                  <option value="SUCCESS">Success</option>
                  <option value="WARNING">Warning</option>
                  <option value="IMPORTANT">Important</option>
                </select>
              </label>

              <label>
                Announcement Scope
                <select name="scope" defaultValue="GLOBAL">
                  <option value="GLOBAL">Global</option>
                  <option value="PRODUCT">Specific Product</option>
                </select>
              </label>
            </div>

            <label>
              Product
              <select name="productId" defaultValue="">
                <option value="">No product selected</option>
                {products.map((product) => (
                  <option value={product.id} key={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
              <small>
                Product-specific Announcement হলে Product নির্বাচন করুন।
              </small>
            </label>

            <div className="two">
              <label>
                Start Date &amp; Time
                <input name="startsAt" type="datetime-local" />
              </label>

              <label>
                End Date &amp; Time
                <input name="endsAt" type="datetime-local" />
              </label>
            </div>

            <p className="hint">
              তারিখ ফাঁকা রাখলে সেই সীমা নির্ধারিত হবে না।
              End date-এর আগে Start date হতে হবে।
            </p>

            <button type="submit">Create Announcement</button>
          </form>
        </section>

        <section className="panel">
          <div className="heading">
            <span className="eyebrow">MANAGEMENT</span>
            <h2>All Announcements</h2>
            <p>
              প্রতিটি Announcement-এর Active এবং Visibility নিয়ন্ত্রণ করুন।
            </p>
          </div>

          {announcements.length === 0 ? (
            <div className="empty">
              এখনো কোনো Announcement তৈরি করা হয়নি।
            </div>
          ) : (
            <div className="announcement-list">
              {announcements.map((item) => {
                const expired = item.endsAt ? item.endsAt < now : false;
                const scheduled = item.startsAt ? item.startsAt > now : false;

                return (
                  <article className="announcement" key={item.id}>
                    <div className="item-top">
                      <span className={`type ${item.type.toLowerCase()}`}>
                        {item.type}
                      </span>
                      <span className="scope">
                        {item.isGlobal ? "GLOBAL" : "PRODUCT"}
                      </span>
                    </div>

                    <h3>{item.title}</h3>
                    <p className="description">{item.description}</p>

                    <div className="details">
                      <span>
                        Product:{" "}
                        {item.product?.name ||
                          (item.isGlobal ? "All visitors" : "Not assigned")}
                      </span>
                      <span>Start: {dateLabel(item.startsAt)}</span>
                      <span>End: {dateLabel(item.endsAt)}</span>
                      <span>Created: {dateLabel(item.createdAt)}</span>
                    </div>

                    <div className="state-row">
                      <span
                        className={
                          expired
                            ? "state expired"
                            : scheduled
                              ? "state scheduled"
                              : item.isActive
                                ? "state active"
                                : "state inactive"
                        }
                      >
                        {expired
                          ? "EXPIRED"
                          : scheduled
                            ? "SCHEDULED"
                            : item.isActive
                              ? "ACTIVE"
                              : "INACTIVE"}
                      </span>

                      <span className={item.isVisible ? "visible" : "hidden"}>
                        {item.isVisible ? "VISIBLE" : "HIDDEN"}
                      </span>
                    </div>

                    <div className="actions">
                      <form action={updateAnnouncementState}>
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

                      <form action={updateAnnouncementState}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="field" value="visible" />
                        <input
                          type="hidden"
                          name="value"
                          value={String(!item.isVisible)}
                        />
                        <button className="secondary" type="submit">
                          {item.isVisible ? "Hide" : "Show"}
                        </button>
                      </form>

                      <form action={deleteAnnouncement}>
                        <input type="hidden" name="id" value={item.id} />
                        <button className="danger" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="notice">
          <strong>Publishing Integration Notice</strong>
          <p>
            এখানে Announcement তৈরি ও নিয়ন্ত্রণ করা যাবে। Public Website,
            Product Details এবং Notification UI-তে এগুলো দেখানোর জন্য
            সংশ্লিষ্ট Frontend Integration আলাদাভাবে সম্পন্ন করতে হবে।
            Schedule অনুযায়ী প্রকাশ নিশ্চিত করতে Public API-তেও
            Start ও End Date যাচাই করতে হবে।
          </p>
        </section>
      </main>

      <style>{`
        .ann-page { max-width: 1000px; margin: 0 auto; color: #eaf4ff; }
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
        label small { color: #7892ad; font-weight: 400; }
        .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .hint { margin: -4px 0 0; color: #8ca4bd; font-size: 10px; line-height: 1.6; }
        button { border: 0; border-radius: 9px; padding: 12px 15px; background: #0891b2; color: white; font-size: 11px; font-weight: 800; cursor: pointer; }
        .create-form > button { min-height: 43px; }
        .announcement-list { display: grid; gap: 12px; }
        .announcement { padding: 15px; border: 1px solid #29445d; border-radius: 12px; background: #09182a; }
        .item-top, .state-row, .actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
        .type, .scope, .state, .visible, .hidden { padding: 5px 8px; border-radius: 6px; font-size: 9px; font-weight: 800; }
        .type { background: #17344d; color: #8bdcff; }
        .type.success { background: #12382f; color: #8af0c9; }
        .type.warning { background: #3a2e19; color: #f7ce7e; }
        .type.important { background: #42232b; color: #ffabb9; }
        .scope { background: #202c40; color: #b5c8df; }
        h3 { margin: 13px 0 7px; font-size: 15px; overflow-wrap: anywhere; }
        .description { color: #a8bad0; font-size: 11px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; }
        .details { display: grid; gap: 6px; margin-top: 12px; color: #819ab4; font-size: 10px; }
        .state-row { margin-top: 13px; }
        .state.active { background: #12382f; color: #8af0c9; }
        .state.inactive { background: #39252a; color: #ffabb9; }
        .state.scheduled { background: #17344d; color: #8bdcff; }
        .state.expired { background: #39252a; color: #ffabb9; }
        .visible { background: #12382f; color: #8af0c9; }
        .hidden { background: #39252a; color: #ffabb9; }
        .actions { margin-top: 13px; }
        .actions form { flex: 1; min-width: 80px; }
        .actions button { width: 100%; padding: 10px 8px; }
        .secondary { background: #183852; color: #bdeaff; border: 1px solid #315b78; }
        .danger { background: #49252d; color: #ffb3bf; border: 1px solid #793744; }
        .empty { padding: 20px; border: 1px dashed #38516a; border-radius: 12px; color: #91a8c2; text-align: center; font-size: 12px; }
        .notice { margin-top: 18px; border-color: #6b5230; background: #292317; }
        .notice strong { color: #f5c875; font-size: 11px; }
        .notice p { color: #d2c2a5; font-size: 11px; line-height: 1.8; }
        @media(max-width: 480px) {
          .hero, .panel, .notice { padding: 15px; }
          .stats { grid-template-columns: repeat(2,1fr); }
          .two { grid-template-columns: 1fr; }
          .actions { display: grid; grid-template-columns: 1fr 1fr; }
          .actions form:last-child { grid-column: 1 / -1; }
        }
      `}</style>
    </AdminShell>
  );
}
