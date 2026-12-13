import { redirect } from "next/navigation";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const PAGE_PATH = "/creator-room-7f3c/settings/announcements";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function cleanText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function dateLabel(date: Date | null) {
  if (!date) return "Not scheduled";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

async function createAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = cleanText(formData.get("title"));
  const description = cleanText(formData.get("description"));
  const type = cleanText(formData.get("type"));
  const scope = cleanText(formData.get("scope"));
  const productId = cleanText(formData.get("productId"));
  const startsValue = cleanText(formData.get("startsAt"));
  const endsValue = cleanText(formData.get("endsAt"));

  if (
    !title ||
    title.length > 150 ||
    !description ||
    description.length > 5000
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (!["INFO", "SUCCESS", "WARNING", "IMPORTANT"].includes(type)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (!["GLOBAL", "PRODUCT"].includes(scope)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (scope === "PRODUCT" && !productId) {
    redirect(`${PAGE_PATH}?error=product-required`);
  }

  if (scope === "GLOBAL" && productId) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const startsAt = startsValue ? new Date(startsValue) : null;
  const endsAt = endsValue ? new Date(endsValue) : null;

  if (
    (startsAt && Number.isNaN(startsAt.getTime())) ||
    (endsAt && Number.isNaN(endsAt.getTime())) ||
    (startsAt && endsAt && endsAt <= startsAt)
  ) {
    redirect(`${PAGE_PATH}?error=invalid-date`);
  }

  if (productId) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      redirect(`${PAGE_PATH}?error=product-not-found`);
    }
  }

  try {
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
  } catch {
    redirect(`${PAGE_PATH}?error=create-failed`);
  }

  redirect(`${PAGE_PATH}?success=created`);
}

async function updateAnnouncementState(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = cleanText(formData.get("id"));
  const field = cleanText(formData.get("field"));
  const value = cleanText(formData.get("value"));

  if (
    !id ||
    !["active", "visible"].includes(field) ||
    !["true", "false"].includes(value)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  try {
    await prisma.announcement.update({
      where: { id },
      data:
        field === "active"
          ? { isActive: value === "true" }
          : { isVisible: value === "true" },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=update-failed`);
  }

  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = cleanText(formData.get("id"));

  if (!id) redirect(`${PAGE_PATH}?error=invalid`);

  try {
    await prisma.announcement.delete({
      where: { id },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=delete-failed`);
  }

  redirect(`${PAGE_PATH}?success=deleted`);
}

export default async function AnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    q?: string;
    scope?: string;
    status?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query = (params.q || "").trim().toLowerCase();
  const selectedScope = params.scope || "";
  const selectedStatus = params.status || "";

  const [announcements, products] = await Promise.all([
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),

    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
      },
    }),
  ]);

  const now = new Date();

  const filtered = announcements.filter((item) => {
    const matchesQuery =
      !query ||
      `${item.title} ${item.description} ${item.product?.name || ""}`
        .toLowerCase()
        .includes(query);

    const matchesScope =
      !selectedScope ||
      (selectedScope === "GLOBAL" && item.isGlobal) ||
      (selectedScope === "PRODUCT" && !item.isGlobal);

    const expired = Boolean(item.endsAt && item.endsAt < now);
    const scheduled = Boolean(item.startsAt && item.startsAt > now);

    const matchesStatus =
      !selectedStatus ||
      (selectedStatus === "ACTIVE" &&
        item.isActive &&
        !expired &&
        !scheduled) ||
      (selectedStatus === "INACTIVE" && !item.isActive) ||
      (selectedStatus === "SCHEDULED" && scheduled) ||
      (selectedStatus === "EXPIRED" && expired);

    return matchesQuery && matchesScope && matchesStatus;
  });

  const activeCount = announcements.filter(
    (item) => item.isActive
  ).length;

  const scheduledCount = announcements.filter(
    (item) => item.startsAt && item.startsAt > now
  ).length;

  const visibleCount = announcements.filter(
    (item) => item.isVisible
  ).length;

  const errorMessages: Record<string, string> = {
    invalid: "তথ্য সঠিক নয়। আবার পরীক্ষা করুন।",
    "product-required": "Product Announcement-এর জন্য একটি Product নির্বাচন করুন।",
    "invalid-date": "Start এবং End Date সঠিকভাবে নির্বাচন করুন।",
    "product-not-found": "নির্বাচিত Product পাওয়া যায়নি।",
    "create-failed": "Announcement তৈরি করা যায়নি।",
    "update-failed": "Announcement-এর অবস্থা পরিবর্তন করা যায়নি।",
    "delete-failed": "Announcement মুছে ফেলা যায়নি।",
  };

  const successMessages: Record<string, string> = {
    created: "নতুন Announcement তৈরি হয়েছে।",
    updated: "Announcement-এর অবস্থা আপডেট হয়েছে।",
    deleted: "Announcement মুছে ফেলা হয়েছে।",
  };

  return (
    <AdminShell
      activeGroup="settings"
      title="Announcements"
      description="Create, schedule and manage platform announcements."
    >
      <main className="ann-page">
        <section className="hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">
                DIMENSION NEXUS / COMMUNICATION
              </span>
              <h2>Announcement Center</h2>
              <p>
                Platform অথবা নির্দিষ্ট Product-এর জন্য গুরুত্বপূর্ণ
                Announcement তৈরি ও নিয়ন্ত্রণ করুন।
              </p>
            </div>

            <div className="hero-icon">✦</div>
          </div>

          <div className="stats">
            <div>
              <strong>{announcements.length}</strong>
              <span>Total Announcements</span>
            </div>
            <div>
              <strong>{activeCount}</strong>
              <span>Active</span>
            </div>
            <div>
              <strong>{scheduledCount}</strong>
              <span>Scheduled</span>
            </div>
            <div>
              <strong>{visibleCount}</strong>
              <span>Visible</span>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="message error" role="alert">
            {errorMessages[params.error] || "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।"}
          </div>
        )}

        {params.success && (
          <div className="message success" role="status">
            {successMessages[params.success] || "কাজটি সফলভাবে সম্পন্ন হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CREATE NEW</span>
              <h2>New Announcement</h2>
              <p>নতুন Announcement তৈরির তথ্য পূরণ করুন।</p>
            </div>
            <span className="heading-icon">＋</span>
          </div>

          <form action={createAnnouncement} className="create-form">
            <div className="field">
              <label htmlFor="announcement-title">
                Announcement Title
              </label>
              <input
                id="announcement-title"
                name="title"
                required
                maxLength={150}
                placeholder="Enter announcement title"
              />
              <small>Maximum 150 characters</small>
            </div>

            <div className="field">
              <label htmlFor="announcement-description">
                Description
              </label>
              <textarea
                id="announcement-description"
                name="description"
                required
                maxLength={5000}
                rows={5}
                placeholder="Write announcement details..."
              />
              <small>Maximum 5000 characters</small>
            </div>

            <div className="two">
              <div className="field">
                <label htmlFor="announcement-type">
                  Announcement Type
                </label>
                <select
                  id="announcement-type"
                  name="type"
                  defaultValue="INFO"
                >
                  <option value="INFO">Information</option>
                  <option value="SUCCESS">Success</option>
                  <option value="WARNING">Warning</option>
                  <option value="IMPORTANT">Important</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="announcement-scope">
                  Announcement Scope
                </label>
                <select
                  id="announcement-scope"
                  name="scope"
                  defaultValue="GLOBAL"
                >
                  <option value="GLOBAL">Global</option>
                  <option value="PRODUCT">Specific Product</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="announcement-product">
                Product
              </label>
              <select
                id="announcement-product"
                name="productId"
                defaultValue=""
              >
                <option value="">No product selected</option>
                {products.map((product) => (
                  <option value={product.id} key={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
              <small>
                Specific Product নির্বাচন করলে Product নির্বাচন করুন।
                Global Announcement-এর ক্ষেত্রে Product ফাঁকা রাখুন।
              </small>
            </div>

            <div className="two">
              <div className="field">
                <label htmlFor="announcement-start">
                  Start Date &amp; Time
                </label>
                <input
                  id="announcement-start"
                  name="startsAt"
                  type="datetime-local"
                />
              </div>

              <div className="field">
                <label htmlFor="announcement-end">
                  End Date &amp; Time
                </label>
                <input
                  id="announcement-end"
                  name="endsAt"
                  type="datetime-local"
                />
              </div>
            </div>

            <div className="form-note">
              তারিখ ফাঁকা রাখলে সময়সীমা নির্ধারিত হবে না।
              End Date অবশ্যই Start Date-এর পরে হতে হবে।
            </div>

            <button className="primary-button" type="submit">
              Create Announcement
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MANAGEMENT</span>
              <h2>All Announcements</h2>
              <p>তৈরি করা Announcement খুঁজুন ও পরিচালনা করুন।</p>
            </div>

            <span className="record-count">
              {filtered.length} Records
            </span>
          </div>

          <form method="GET" className="filter-form">
            <div className="field">
              <label htmlFor="announcement-search">Search</label>
              <input
                id="announcement-search"
                type="search"
                name="q"
                defaultValue={params.q || ""}
                placeholder="Search title or description..."
              />
            </div>

            <div className="two">
              <div className="field">
                <label htmlFor="announcement-filter-scope">
                  Scope
                </label>
                <select
                  id="announcement-filter-scope"
                  name="scope"
                  defaultValue={selectedScope}
                >
                  <option value="">All Scopes</option>
                  <option value="GLOBAL">Global</option>
                  <option value="PRODUCT">Product</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="announcement-filter-status">
                  Status
                </label>
                <select
                  id="announcement-filter-status"
                  name="status"
                  defaultValue={selectedStatus}
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="EXPIRED">Expired</option>
                </select>
              </div>
            </div>

            <div className="filter-actions">
              <button type="submit" className="primary-button">
                Apply Filters
              </button>
              <a href={PAGE_PATH} className="reset-button">
                Reset Filters
              </a>
            </div>
          </form>

          {filtered.length === 0 ? (
            <div className="empty">
              <span>✦</span>
              <strong>No Announcements Found</strong>
              <p>
                এই Filter-এর সঙ্গে মেলে এমন Announcement পাওয়া যায়নি।
              </p>
            </div>
          ) : (
            <div className="announcement-list">
              {filtered.map((item) => {
                const expired = Boolean(
                  item.endsAt && item.endsAt < now
                );

                const scheduled = Boolean(
                  item.startsAt && item.startsAt > now
                );

                const status = expired
                  ? "EXPIRED"
                  : scheduled
                    ? "SCHEDULED"
                    : item.isActive
                      ? "ACTIVE"
                      : "INACTIVE";

                return (
                  <article
                    className="announcement-card"
                    key={item.id}
                  >
                    <div className="item-top">
                      <div className="badges">
                        <span
                          className={`type-badge ${item.type.toLowerCase()}`}
                        >
                          {item.type}
                        </span>

                        <span className="scope-badge">
                          {item.isGlobal ? "GLOBAL" : "PRODUCT"}
                        </span>
                      </div>

                      <span
                        className={`status-badge ${status.toLowerCase()}`}
                      >
                        {status}
                      </span>
                    </div>

                    <h3>{item.title}</h3>

                    <p className="announcement-description">
                      {item.description}
                    </p>

                    <div className="metadata-grid">
                      <div>
                        <span>Target</span>
                        <strong>
                          {item.product?.name ||
                            (item.isGlobal
                              ? "All Visitors"
                              : "Not Assigned")}
                        </strong>
                      </div>

                      <div>
                        <span>Start Date</span>
                        <strong>{dateLabel(item.startsAt)}</strong>
                      </div>

                      <div>
                        <span>End Date</span>
                        <strong>{dateLabel(item.endsAt)}</strong>
                      </div>

                      <div>
                        <span>Created</span>
                        <strong>{dateLabel(item.createdAt)}</strong>
                      </div>
                    </div>

                    <div className="visibility-row">
                      <span
                        className={item.isVisible ? "visible" : "hidden"}
                      >
                        {item.isVisible ? "VISIBLE" : "HIDDEN"}
                      </span>

                      <span
                        className={item.isActive ? "active" : "inactive"}
                      >
                        {item.isActive
                          ? "ACTIVE CONTROL ON"
                          : "ACTIVE CONTROL OFF"}
                      </span>
                    </div>

                    <div className="actions">
                      <form action={updateAnnouncementState}>
                        <input
                          type="hidden"
                          name="id"
                          value={item.id}
                        />
                        <input
                          type="hidden"
                          name="field"
                          value="active"
                        />
                        <input
                          type="hidden"
                          name="value"
                          value={String(!item.isActive)}
                        />

                        <button
                          type="submit"
                          className="secondary-button"
                        >
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </form>

                      <form action={updateAnnouncementState}>
                        <input
                          type="hidden"
                          name="id"
                          value={item.id}
                        />
                        <input
                          type="hidden"
                          name="field"
                          value="visible"
                        />
                        <input
                          type="hidden"
                          name="value"
                          value={String(!item.isVisible)}
                        />

                        <button
                          type="submit"
                          className="secondary-button"
                        >
                          {item.isVisible ? "Hide" : "Show"}
                        </button>
                      </form>

                      <details className="delete-control">
                        <summary>Delete</summary>

                        <div className="delete-confirm">
                          <p>
                            এই Announcement স্থায়ীভাবে মুছে ফেলবেন?
                          </p>

                          <form action={deleteAnnouncement}>
                            <input
                              type="hidden"
                              name="id"
                              value={item.id}
                            />
                            <button
                              type="submit"
                              className="danger-button"
                            >
                              Confirm Delete
                            </button>
                          </form>
                        </div>
                      </details>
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
            এই মডিউলে Announcement তৈরি, Schedule, Active এবং Visibility
            পরিচালনা করা যায়। Public Website ও Product Details-এ
            দেখানোর জন্য সংশ্লিষ্ট Frontend Integration প্রয়োজন।
            Public API-তেও Start ও End Date যাচাই করা জরুরি।
          </p>
        </section>
      </main>

      <style>{`
        .ann-page {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero, .panel, .notice {
          padding: 20px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          background: linear-gradient(125deg, #122b48, #0b192c);
          border-color: #28506b;
        }

        .hero-top {
          display: flex;
          justify-content: space-between;
          gap: 15px;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .hero h2 {
          margin: 10px 0 7px;
          font-size: 23px;
        }

        .hero p, .section-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .hero-icon, .heading-icon {
          display: grid;
          place-items: center;
          width: 45px;
          height: 45px;
          flex-shrink: 0;
          border: 1px solid #286078;
          border-radius: 13px;
          background: #102e43;
          color: #36d8e9;
          font-size: 22px;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 9px;
          margin-top: 20px;
        }

        .stats div {
          display: grid;
          gap: 6px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #09182a;
        }

        .stats strong {
          color: #22d3ee;
          font-size: 21px;
        }

        .stats span {
          color: #91a8c2;
          font-size: 9px;
        }

        .panel {
          margin-top: 18px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 18px;
        }

        .section-heading h2 {
          margin: 8px 0 5px;
          font-size: 19px;
        }

        .heading-icon {
          font-size: 25px;
        }

        .record-count {
          flex-shrink: 0;
          padding: 7px 10px;
          border: 1px solid #285064;
          border-radius: 20px;
          background: #0b2030;
          color: #22d3ee;
          font-size: 10px;
          font-weight: 700;
        }

        .create-form, .filter-form {
          display: grid;
          gap: 14px;
        }

        .field {
          display: grid;
          gap: 7px;
        }

        .field label {
          color: #c8d8e9;
          font-size: 11px;
          font-weight: 700;
        }

        .field input, .field textarea, .field select {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #304963;
          border-radius: 9px;
          outline: none;
          background: #081729;
          color: #eaf4ff;
          font: inherit;
          font-size: 12px;
        }

        .field textarea {
          resize: vertical;
          line-height: 1.6;
        }

        .field input:focus,
        .field textarea:focus,
        .field select:focus {
          border-color: #22d3ee;
        }

        .field small {
          color: #7892ad;
          font-size: 9px;
          font-weight: 400;
        }

        .two {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .form-note {
          padding: 11px;
          border: 1px solid #29445d;
          border-radius: 9px;
          background: #0a1c2e;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.7;
        }

        .primary-button {
          display: inline-flex;
          min-height: 43px;
          align-items: center;
          justify-content: center;
          padding: 0 17px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .create-form > .primary-button {
          width: 100%;
        }

        .filter-form {
          margin-bottom: 19px;
          padding-bottom: 18px;
          border-bottom: 1px solid #263b52;
        }

        .filter-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .reset-button {
          display: inline-flex;
          min-height: 43px;
          align-items: center;
          justify-content: center;
          padding: 0 16px;
          border: 1px solid #344a62;
          border-radius: 9px;
          background: #101f33;
          color: #c2d4e8;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        .announcement-list {
          display: grid;
          gap: 13px;
        }

        .announcement-card {
          padding: 17px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #09182a;
        }

        .item-top, .badges, .visibility-row, .actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .item-top {
          justify-content: space-between;
        }

        .type-badge, .scope-badge, .status-badge,
        .visible, .hidden, .active, .inactive {
          display: inline-flex;
          padding: 5px 8px;
          border-radius: 6px;
          font-size: 9px;
          font-weight: 800;
        }

        .type-badge {
          background: #17344d;
          color: #8bdcff;
        }

        .type-badge.success {
          background: #12382f;
          color: #8af0c9;
        }

        .type-badge.warning {
          background: #3a2e19;
          color: #f7ce7e;
        }

        .type-badge.important {
          background: #42232b;
          color: #ffabb9;
        }

        .scope-badge {
          background: #202c40;
          color: #b5c8df;
        }

        .status-badge.active {
          background: #12382f;
          color: #8af0c9;
        }

        .status-badge.inactive,
        .status-badge.expired {
          background: #39252a;
          color: #ffabb9;
        }

        .status-badge.scheduled {
          background: #17344d;
          color: #8bdcff;
        }

        .announcement-card h3 {
          margin: 14px 0 7px;
          color: #eaf4ff;
          font-size: 15px;
          overflow-wrap: anywhere;
        }

        .announcement-description {
          margin: 0;
          color: #a8bad0;
          font-size: 11px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .metadata-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
          margin-top: 15px;
        }

        .metadata-grid div {
          display: grid;
          gap: 5px;
          padding: 10px;
          border: 1px solid #263d55;
          border-radius: 9px;
          background: #0b1c30;
        }

        .metadata-grid span {
          color: #7892ad;
          font-size: 9px;
        }

        .metadata-grid strong {
          color: #c8d8e9;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .visibility-row {
          margin-top: 13px;
        }

        .visible, .active {
          background: #12382f;
          color: #8af0c9;
        }

        .hidden, .inactive {
          background: #39252a;
          color: #ffabb9;
        }

        .actions {
          margin-top: 14px;
          padding-top: 13px;
          border-top: 1px solid #263b52;
        }

        .actions form {
          flex: 1;
          min-width: 85px;
        }

        .actions button {
          width: 100%;
          min-height: 39px;
          padding: 8px;
          border-radius: 9px;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        .secondary-button {
          border: 1px solid #315b78;
          background: #183852;
          color: #bdeaff;
        }

        .delete-control {
          position: relative;
          flex: 1;
          min-width: 85px;
        }

        .delete-control summary {
          display: grid;
          min-height: 39px;
          place-items: center;
          border: 1px solid #793744;
          border-radius: 9px;
          background: #49252d;
          color: #ffb3bf;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
          list-style: none;
        }

        .delete-control summary::-webkit-details-marker {
          display: none;
        }

        .delete-confirm {
          position: absolute;
          z-index: 5;
          right: 0;
          top: 46px;
          width: 220px;
          padding: 13px;
          border: 1px solid #793744;
          border-radius: 10px;
          background: #201725;
          box-shadow: 0 12px 30px #0008;
        }

        .delete-confirm p {
          margin: 0 0 10px;
          color: #f3c4cb;
          font-size: 10px;
          line-height: 1.6;
        }

        .danger-button {
          background: #a33348;
          color: white;
        }

        .empty {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 30px 15px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          text-align: center;
        }

        .empty span {
          color: #22d3ee;
          font-size: 26px;
        }

        .empty strong {
          color: #d9e9f8;
          font-size: 13px;
        }

        .empty p {
          margin: 0;
          font-size: 11px;
        }

        .notice {
          margin-top: 18px;
          border-color: #6b5230;
          background: #292317;
        }

        .notice strong {
          color: #f5c875;
          font-size: 11px;
        }

        .notice p {
          margin: 9px 0 0;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }

        .message {
          margin-top: 14px;
          padding: 13px;
          border-radius: 10px;
          font-size: 12px;
        }

        .message.error {
          border: 1px solid #8c4554;
          background: #4b1e2a;
          color: #ffb3bd;
        }

        .message.success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        @media(max-width: 650px) {
          .stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .two {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 430px) {
          .hero, .panel, .notice {
            padding: 15px;
          }

          .hero h2 {
            font-size: 20px;
          }

          .section-heading h2 {
            font-size: 17px;
          }

          .actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }

          .actions form:last-of-type,
          .delete-control {
            grid-column: 1 / -1;
          }

          .filter-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>
    </AdminShell>
  );
}
