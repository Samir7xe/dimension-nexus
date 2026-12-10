import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/information/content";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");
  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) return false;

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer);
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

async function createAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = getText(formData.get("title"));
  const description = getText(formData.get("description"));
  const type = getText(formData.get("type"));
  const scope = getText(formData.get("scope"));
  const productId = getText(formData.get("productId"));
  const startsAtText = getText(formData.get("startsAt"));
  const endsAtText = getText(formData.get("endsAt"));

  const validTypes = ["INFO", "SUCCESS", "WARNING", "IMPORTANT"];

  if (
    !title ||
    title.length > 160 ||
    !description ||
    description.length > 5000 ||
    !validTypes.includes(type) ||
    (scope !== "GLOBAL" && scope !== "PRODUCT")
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (scope === "PRODUCT" && !productId) {
    redirect(`${PAGE_PATH}?error=product`);
  }

  if (scope === "GLOBAL" && productId) {
    redirect(`${PAGE_PATH}?error=scope`);
  }

  const startsAt = startsAtText ? new Date(startsAtText) : null;
  const endsAt = endsAtText ? new Date(endsAtText) : null;

  if (
    (startsAt && Number.isNaN(startsAt.getTime())) ||
    (endsAt && Number.isNaN(endsAt.getTime())) ||
    (startsAt && endsAt && endsAt <= startsAt)
  ) {
    redirect(`${PAGE_PATH}?error=date`);
  }

  if (scope === "PRODUCT") {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      redirect(`${PAGE_PATH}?error=product`);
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

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=created`);
}

async function toggleAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    select: { isActive: true },
  });

  if (!announcement) {
    redirect(`${PAGE_PATH}?error=missing`);
  }

  await prisma.announcement.update({
    where: { id },
    data: { isActive: !announcement.isActive },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function toggleVisibility(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    select: { isVisible: true },
  });

  if (!announcement) {
    redirect(`${PAGE_PATH}?error=missing`);
  }

  await prisma.announcement.update({
    where: { id },
    data: { isVisible: !announcement.isVisible },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

const errors: Record<string, string> = {
  invalid: "Title, Description অথবা Type সঠিক নয়।",
  product: "একটি বৈধ Product নির্বাচন করুন।",
  scope: "Global Announcement-এর জন্য Product নির্বাচন করা যাবে না।",
  date: "Start Date এবং End Date সঠিকভাবে দিন।",
  missing: "Announcement খুঁজে পাওয়া যায়নি।",
};

export default async function ContentManagement({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const [products, announcements] = await Promise.all([
    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: { name: true, slug: true },
        },
      },
    }),
  ]);

  const activeCount = announcements.filter(a => a.isActive).length;
  const globalCount = announcements.filter(a => a.isGlobal).length;

  const successMessages: Record<string, string> = {
    created: "নতুন Announcement তৈরি হয়েছে।",
    updated: "Announcement Settings আপডেট হয়েছে।",
  };

  return (
    <AdminShell
      activeGroup="information"
      title="Content Management"
      description="Manage global announcements and product-specific notices."
    >
      <main className="content">
        <section className="hero">
          <span className="eyebrow">CONTENT CONTROL CENTER</span>
          <h2>Announcements & Notices</h2>
          <p>
            Website-এর Global Notice এবং নির্দিষ্ট Product-এর
            Announcement এখান থেকে তৈরি ও পরিচালনা করুন।
          </p>

          <div className="stats">
            <div>
              <strong>{announcements.length}</strong>
              <small>Total Notices</small>
            </div>
            <div>
              <strong>{activeCount}</strong>
              <small>Active</small>
            </div>
            <div>
              <strong>{globalCount}</strong>
              <small>Global</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] || "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">01 — ANNOUNCEMENT CREATOR</span>
          <h2>Create Announcement</h2>

          <form action={createAnnouncement}>
            <label>
              Announcement Title
              <input
                name="title"
                required
                maxLength={160}
                placeholder="e.g. New Update Available"
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                required
                rows={5}
                maxLength={5000}
                placeholder="Write your announcement..."
              />
            </label>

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
                <option value="GLOBAL">Global Website Notice</option>
                <option value="PRODUCT">Specific Product</option>
              </select>
            </label>

            <label>
              Product
              <select name="productId" defaultValue="">
                <option value="">No Product Selected</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {product.slug}
                  </option>
                ))}
              </select>
              <small>
                Product-specific Announcement-এর ক্ষেত্রে Product নির্বাচন করুন।
              </small>
            </label>

            <label>
              Start Date (Optional)
              <input name="startsAt" type="datetime-local" />
            </label>

            <label>
              End Date (Optional)
              <input name="endsAt" type="datetime-local" />
            </label>

            <button type="submit">+ Create Announcement</button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">02 — SAVED ANNOUNCEMENTS</span>
          <h2>Existing Notices</h2>

          {announcements.length === 0 ? (
            <div className="empty">
              এখনো কোনো Announcement তৈরি হয়নি।
            </div>
          ) : (
            <div className="notice-list">
              {announcements.map(item => (
                <article className="notice-card" key={item.id}>
                  <div className="notice-heading">
                    <div>
                      <span className={`type ${item.type.toLowerCase()}`}>
                        {item.type}
                      </span>
                      <h3>{item.title}</h3>
                    </div>
                    <span className={`status ${item.isActive ? "active" : "inactive"}`}>
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <p className="description">{item.description}</p>

                  <div className="metadata">
                    <span>
                      {item.isGlobal
                        ? "Global Website"
                        : `Product: ${item.product?.name || "Unknown"}`}
                    </span>
                    <span>
                      Created: {item.createdAt.toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  {(item.startsAt || item.endsAt) && (
                    <div className="metadata">
                      {item.startsAt && (
                        <span>
                          Starts: {item.startsAt.toLocaleString("en-IN")}
                        </span>
                      )}
                      {item.endsAt && (
                        <span>
                          Ends: {item.endsAt.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="actions">
                    <span className={`visibility ${item.isVisible ? "shown" : "hidden"}`}>
                      {item.isVisible ? "Visible" : "Hidden"}
                    </span>

                    <form action={toggleVisibility}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="small-button" type="submit">
                        {item.isVisible ? "Hide" : "Show"}
                      </button>
                    </form>

                    <form action={toggleAnnouncement}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="small-button" type="submit">
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="footnote">
          Announcement Database-এ সংরক্ষিত হচ্ছে। Public Website
          ও Product Details Page-এ প্রদর্শনের Frontend Integration
          পরবর্তী ধাপে করতে হবে।
        </p>
      </main>

      <style jsx>{`
        .content {
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }
        .hero, .panel {
          padding: 20px;
          margin-bottom: 18px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }
        .hero {
          background: linear-gradient(125deg,#10243e,#0b182b);
        }
        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }
        h2 {
          margin: 9px 0 15px;
          font-size: 19px;
        }
        .hero p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }
        .stats {
          display: flex;
          gap: 9px;
          margin-top: 18px;
        }
        .stats div {
          flex: 1;
          display: grid;
          gap: 5px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #09182a;
        }
        .stats strong {
          color: #22d3ee;
          font-size: 21px;
        }
        .stats small {
          color: #91a8c2;
          font-size: 10px;
        }
        form {
          display: grid;
          gap: 13px;
          margin-top: 16px;
        }
        label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 12px;
        }
        input, textarea, select {
          box-sizing: border-box;
          width: 100%;
          min-height: 43px;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 13px;
        }
        input:focus, textarea:focus, select:focus {
          border-color: #22d3ee;
        }
        textarea {
          resize: vertical;
          line-height: 1.6;
        }
        label small {
          color: #8199b4;
          font-size: 10px;
          line-height: 1.6;
        }
        button {
          min-height: 44px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
          font-weight: 800;
          cursor: pointer;
        }
        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
        }
        .notice.error {
          color: #ffb3bd;
          background: #4b1e2a;
          border: 1px solid #8c4554;
        }
        .notice.success {
          color: #8af0c9;
          background: #10372f;
          border: 1px solid #286b5b;
        }
        .empty {
          padding: 17px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 12px;
          text-align: center;
        }
        .notice-list {
          display: grid;
          gap: 13px;
          margin-top: 15px;
        }
        .notice-card {
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #09182a;
        }
        .notice-heading {
          display: flex;
          justify-content: space-between;
          gap: 10px;
        }
        .notice-heading h3 {
          margin: 8px 0 0;
          font-size: 14px;
          overflow-wrap: anywhere;
        }
        .type, .status, .visibility {
          display: inline-block;
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }
        .type.info {
          color: #9edbff;
          background: #153653;
        }
        .type.success, .active, .shown {
          color: #8af0c9;
          background: #10372f;
        }
        .type.warning {
          color: #f4d58a;
          background: #493b20;
        }
        .type.important, .inactive, .hidden {
          color: #ffb3bd;
          background: #4b1e2a;
        }
        .description {
          margin: 13px 0;
          color: #b7c8dc;
          font-size: 12px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        .metadata {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 14px;
          margin-top: 8px;
          color: #8199b4;
          font-size: 10px;
        }
        .actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 14px;
        }
        .actions form {
          display: block;
          margin: 0;
        }
        .small-button {
          min-height: 32px;
          padding: 0 11px;
          border: 1px solid #35516d;
          border-radius: 8px;
          background: #132b44;
          color: #b9d6ef;
          font-size: 10px;
          font-weight: 700;
        }
        .footnote {
          padding: 12px 4px;
          color: #8199b4;
          font-size: 10px;
          line-height: 1.7;
        }
        @media(max-width:430px) {
          .hero, .panel { padding: 16px; }
          .stats { gap: 6px; }
          .stats div { padding: 9px; }
        }
      `}</style>
    </AdminShell>
  );
}
  
