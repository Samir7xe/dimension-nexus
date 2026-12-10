
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/content";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function parseDate(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function validAnnouncement(
  title: string,
  description: string,
  type: string,
  scope: string,
  productId: string,
  startsAt: Date | null | undefined,
  endsAt: Date | null | undefined
) {
  const validTypes = ["INFO", "SUCCESS", "WARNING", "IMPORTANT"];

  if (
    !title ||
    title.length > 160 ||
    !description ||
    description.length > 5000 ||
    !validTypes.includes(type) ||
    (scope !== "GLOBAL" && scope !== "PRODUCT") ||
    startsAt === undefined ||
    endsAt === undefined ||
    (startsAt && endsAt && endsAt <= startsAt)
  ) {
    return false;
  }

  if (scope === "PRODUCT" && !productId) return false;
  if (scope === "GLOBAL" && productId) return false;

  return true;
}

async function validateProduct(scope: string, productId: string) {
  if (scope === "GLOBAL") return true;
  if (!productId) return false;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  return Boolean(product);
}

async function createAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = getText(formData.get("title"));
  const description = getText(formData.get("description"));
  const type = getText(formData.get("type"));
  const scope = getText(formData.get("scope"));
  const productId = getText(formData.get("productId"));
  const startsAt = parseDate(getText(formData.get("startsAt")));
  const endsAt = parseDate(getText(formData.get("endsAt")));

  if (!validAnnouncement(title, description, type, scope, productId, startsAt, endsAt)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (!(await validateProduct(scope, productId))) {
    redirect(`${PAGE_PATH}?error=product`);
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

async function updateAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  const title = getText(formData.get("title"));
  const description = getText(formData.get("description"));
  const type = getText(formData.get("type"));
  const scope = getText(formData.get("scope"));
  const productId = getText(formData.get("productId"));
  const startsAt = parseDate(getText(formData.get("startsAt")));
  const endsAt = parseDate(getText(formData.get("endsAt")));

  if (!id) redirect(`${PAGE_PATH}?error=missing`);

  if (!validAnnouncement(title, description, type, scope, productId, startsAt, endsAt)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (!(await validateProduct(scope, productId))) {
    redirect(`${PAGE_PATH}?error=product`);
  }

  const existing = await prisma.announcement.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${PAGE_PATH}?error=missing`);

  await prisma.announcement.update({
    where: { id },
    data: {
      title,
      description,
      type: type as "INFO" | "SUCCESS" | "WARNING" | "IMPORTANT",
      isGlobal: scope === "GLOBAL",
      productId: scope === "PRODUCT" ? productId : null,
      startsAt,
      endsAt,
    },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath("/creator-room-7f3c/settings/announcements");
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  if (!id) redirect(`${PAGE_PATH}?error=missing`);

  const existing = await prisma.announcement.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${PAGE_PATH}?error=missing`);

  await prisma.announcement.delete({
    where: { id },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath("/creator-room-7f3c/settings/announcements");
  redirect(`${PAGE_PATH}?success=deleted`);
}

async function toggleAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    select: { isActive: true },
  });

  if (!announcement) redirect(`${PAGE_PATH}?error=missing`);

  await prisma.announcement.update({
    where: { id },
    data: { isActive: !announcement.isActive },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath("/creator-room-7f3c/settings/announcements");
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

  if (!announcement) redirect(`${PAGE_PATH}?error=missing`);

  await prisma.announcement.update({
    where: { id },
    data: { isVisible: !announcement.isVisible },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath("/creator-room-7f3c/settings/announcements");
  redirect(`${PAGE_PATH}?success=updated`);
}

function toDateTimeLocal(date: Date | null) {
  if (!date) return "";

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

const errors: Record<string, string> = {
  invalid: "Title, Description, Type অথবা Date সঠিক নয়।",
  product: "একটি বৈধ Product নির্বাচন করুন।",
  missing: "Announcement খুঁজে পাওয়া যায়নি।",
};

const successMessages: Record<string, string> = {
  created: "নতুন Announcement তৈরি হয়েছে।",
  updated: "Announcement আপডেট হয়েছে।",
  deleted: "Announcement মুছে ফেলা হয়েছে।",
};

export default async function ContentManagement({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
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

  const activeCount = announcements.filter((item) => item.isActive).length;
  const globalCount = announcements.filter((item) => item.isGlobal).length;
  const visibleCount = announcements.filter((item) => item.isVisible).length;

  return (
    <AdminShell
      activeGroup="information"
      title="Content Management"
      description="Create and manage website announcements and product notices."
    >
      <main className="content">
        <section className="hero">
          <span className="eyebrow">CONTENT CONTROL CENTER</span>
          <h2>Announcements & Notices</h2>
          <p>
            Website-এর Global Notice এবং নির্দিষ্ট Product-এর Announcement
            তৈরি, সম্পাদনা ও পরিচালনা করুন।
          </p>

          <div className="stats">
            <div><strong>{announcements.length}</strong><small>Total Notices</small></div>
            <div><strong>{activeCount}</strong><small>Active</small></div>
            <div><strong>{globalCount}</strong><small>Global</small></div>
            <div><strong>{visibleCount}</strong><small>Visible</small></div>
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

          <form action={createAnnouncement} className="form">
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

            <div className="form-grid">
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
            </div>

            <label>
              Product
              <select name="productId" defaultValue="">
                <option value="">No Product Selected</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {product.slug}
                  </option>
                ))}
              </select>
              <small>
                Product-specific Announcement-এর ক্ষেত্রে Product নির্বাচন করুন।
              </small>
            </label>

            <div className="form-grid">
              <label>
                Start Date (Optional)
                <input name="startsAt" type="datetime-local" />
              </label>

              <label>
                End Date (Optional)
                <input name="endsAt" type="datetime-local" />
              </label>
            </div>

            <button className="primary-button" type="submit">
              Create Announcement
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">02 — SAVED ANNOUNCEMENTS</span>
              <h2>Existing Notices</h2>
            </div>
            <span className="count">{announcements.length} Notices</span>
          </div>

          {announcements.length === 0 ? (
            <div className="empty">এখনো কোনো Announcement তৈরি হয়নি।</div>
          ) : (
            <div className="notice-list">
              {announcements.map((item) => (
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
                        <span>Starts: {item.startsAt.toLocaleString("en-IN")}</span>
                      )}
                      {item.endsAt && (
                        <span>Ends: {item.endsAt.toLocaleString("en-IN")}</span>
                      )}
                    </div>
                  )}

                  <div className="actions">
                    <span className={`visibility ${item.isVisible ? "shown" : "hidden"}`}>
                      {item.isVisible ? "Visible" : "Hidden"}
                    </span>

                    <form action={toggleVisibility}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="secondary-button" type="submit">
                        {item.isVisible ? "Hide" : "Show"}
                      </button>
                    </form>

                    <form action={toggleAnnouncement}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="secondary-button" type="submit">
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                  </div>

                  <details className="edit-details">
                    <summary>Edit Announcement</summary>

                    <form action={updateAnnouncement} className="edit-form">
                      <input type="hidden" name="id" value={item.id} />

                      <label>
                        Announcement Title
                        <input
                          name="title"
                          required
                          maxLength={160}
                          defaultValue={item.title}
                        />
                      </label>

                      <label>
                        Description
                        <textarea
                          name="description"
                          required
                          rows={5}
                          maxLength={5000}
                          defaultValue={item.description}
                        />
                      </label>

                      <div className="form-grid">
                        <label>
                          Announcement Type
                          <select name="type" defaultValue={item.type}>
                            <option value="INFO">Information</option>
                            <option value="SUCCESS">Success</option>
                            <option value="WARNING">Warning</option>
                            <option value="IMPORTANT">Important</option>
                          </select>
                        </label>

                        <label>
                          Announcement Scope
                          <select
                            name="scope"
                            defaultValue={item.isGlobal ? "GLOBAL" : "PRODUCT"}
                          >
                            <option value="GLOBAL">Global Website Notice</option>
                            <option value="PRODUCT">Specific Product</option>
                          </select>
                        </label>
                      </div>

                      <label>
                        Product
                        <select
                          name="productId"
                          defaultValue={item.productId || ""}
                        >
                          <option value="">No Product Selected</option>
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} — {product.slug}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="form-grid">
                        <label>
                          Start Date
                          <input
                            name="startsAt"
                            type="datetime-local"
                            defaultValue={toDateTimeLocal(item.startsAt)}
                          />
                        </label>

                        <label>
                          End Date
                          <input
                            name="endsAt"
                            type="datetime-local"
                            defaultValue={toDateTimeLocal(item.endsAt)}
                          />
                        </label>
                      </div>

                      <button className="primary-button" type="submit">
                        Save Announcement Changes
                      </button>
                    </form>
                  </details>

                  <details className="delete-details">
                    <summary>Delete Announcement</summary>
                    <p>
                      এই Announcement স্থায়ীভাবে মুছে যাবে। এই কাজটি ফিরিয়ে
                      আনা যাবে না।
                    </p>
                    <form action={deleteAnnouncement}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="danger-button" type="submit">
                        Confirm Delete
                      </button>
                    </form>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="footnote">
          Announcement Database-এ সংরক্ষিত হচ্ছে। Public Website ও Product
          Details Page-এ প্রদর্শনের জন্য Frontend Integration প্রয়োজন।
        </p>
      </main>

      <style>{`
        .content { max-width:1000px; margin:0 auto; padding-bottom:24px; color:#eaf4ff; }
        .hero,.panel { padding:20px; margin-bottom:18px; border:1px solid #243951; border-radius:17px; background:#0d1c30; }
        .hero { background:linear-gradient(125deg,#102943,#0b182b); }
        .eyebrow { color:#22d3ee; font-size:10px; font-weight:800; letter-spacing:1.4px; }
        h2 { margin:9px 0 15px; font-size:19px; }
        .hero p { color:#91a8c2; font-size:12px; line-height:1.7; }
        .stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:9px; margin-top:18px; }
        .stats div { display:grid; gap:5px; padding:12px; border:1px solid #29445d; border-radius:11px; background:#09182a; }
        .stats strong { color:#22d3ee; font-size:21px; }
        .stats small { color:#91a8c2; font-size:10px; }
        .form,.edit-form { display:grid; gap:13px; margin-top:16px; }
        .form-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        label { display:grid; gap:7px; color:#b7c8dc; font-size:12px; }
        input,textarea,select { box-sizing:border-box; width:100%; min-height:43px; padding:12px; border:1px solid #304761; border-radius:10px; outline:none; background:#081629; color:#edf5ff; font:inherit; font-size:13px; }
        input:focus,textarea:focus,select:focus { border-color:#22d3ee; }
        textarea { resize:vertical; line-height:1.6; }
        label small { color:#8199b4; font-size:10px; line-height:1.6; }
        button { min-height:42px; padding:0 13px; border-radius:9px; font:inherit; font-size:11px; font-weight:800; cursor:pointer; }
        .primary-button { min-height:45px; border:0; background:linear-gradient(110deg,#70e8dc,#75a8ff); color:#061526; }
        .secondary-button { border:1px solid #35516d; background:#132b44; color:#b9d6ef; }
        .danger-button { width:100%; border:1px solid #8c4554; background:#4b1e2a; color:#ffb3bd; }
        .notice { padding:13px; margin-bottom:15px; border-radius:10px; font-size:12px; }
        .notice.error { color:#ffb3bd; background:#4b1e2a; border:1px solid #8c4554; }
        .notice.success { color:#8af0c9; background:#10372f; border:1px solid #286b5b; }
        .empty { padding:17px; border:1px dashed #38516a; border-radius:12px; color:#91a8c2; font-size:12px; text-align:center; }
        .section-heading { display:flex; justify-content:space-between; align-items:center; gap:12px; }
        .count { padding:7px 10px; border-radius:20px; background:#123448; color:#8be7f4; font-size:10px; white-space:nowrap; }
        .notice-list { display:grid; gap:13px; margin-top:15px; }
        .notice-card { padding:15px; border:1px solid #29445d; border-radius:13px; background:#09182a; }
        .notice-heading { display:flex; justify-content:space-between; gap:10px; }
        .notice-heading h3 { margin:8px 0 0; font-size:14px; overflow-wrap:anywhere; }
        .type,.status,.visibility { display:inline-block; padding:5px 8px; border-radius:20px; font-size:9px; font-weight:800; }
        .type.info { color:#9edbff; background:#153653; }
        .type.success,.active,.shown { color:#8af0c9; background:#10372f; }
        .type.warning { color:#f4d58a; background:#493b20; }
        .type.important,.inactive,.hidden { color:#ffb3bd; background:#4b1e2a; }
        .description { margin:13px 0; color:#b7c8dc; font-size:12px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; }
        .metadata { display:flex; flex-wrap:wrap; gap:8px 14px; margin-top:8px; color:#8199b4; font-size:10px; }
        .actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin-top:14px; }
        .actions form { margin:0; }
        .edit-details,.delete-details { margin-top:12px; border:1px solid #29445d; border-radius:9px; background:#0d2035; }
        .edit-details summary,.delete-details summary { padding:11px 12px; color:#8be7f4; font-size:11px; font-weight:800; cursor:pointer; }
        .edit-form { padding:0 12px 13px; }
        .delete-details { border-color:#74404c; background:#281b29; }
        .delete-details summary { color:#ffabb8; }
        .delete-details p { padding:0 12px; color:#c99ba5; font-size:11px; line-height:1.6; }
        .delete-details form { padding:0 12px 12px; margin:0; }
        .footnote { padding:12px 4px; color:#8199b4; font-size:10px; line-height:1.7; }
        @media(max-width:560px) {
          .hero,.panel { padding:16px; }
          .stats { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .form-grid { grid-template-columns:1fr; }
          .section-heading { align-items:flex-start; }
          .notice-heading { align-items:flex-start; }
        }
      `}</style>
    </AdminShell>
  );
}
