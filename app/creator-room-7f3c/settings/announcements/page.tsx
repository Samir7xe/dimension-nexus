
import { redirect } from "next/navigation";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const PAGE_PATH = "/creator-room-7f3c/settings/announcements";

type AnnouncementType = "INFO" | "SUCCESS" | "WARNING" | "IMPORTANT";
type AnnouncementScope = "GLOBAL" | "PRODUCT";
type AnnouncementStatus =
  | "ACTIVE"
  | "ONGOING"
  | "SCHEDULED"
  | "EXPIRED"
  | "INACTIVE";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function cleanText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function getProductIds(formData: FormData) {
  return [
    ...new Set(
      formData
        .getAll("productIds")
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean)
    ),
  ];
}

function parseDate(value: string): Date | null {
  if (!value) return null;

  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
  );

  if (!match) return null;

  const [, year, month, day, hour, minute] = match;

  const date = new Date(
    `${year}-${month}-${day}T${hour}:${minute}:00+05:30`
  );

  return Number.isNaN(date.getTime()) ? null : date;
}

function validateDates(startsAt: Date | null, endsAt: Date | null) {
  return !(startsAt && endsAt && endsAt <= startsAt);
}

function dateLabel(date: Date | null) {
  if (!date) return "Not set";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function dateInputValue(date: Date | null) {
  if (!date) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function formatDistance(milliseconds: number) {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];

  if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  if (hours) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  if (minutes && parts.length < 2) {
    parts.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
  }

  return parts.length ? parts.join(" ") : "Less than a minute";
}

function getAnnouncementStatus(
  item: {
    isActive: boolean;
    startsAt: Date | null;
    endsAt: Date | null;
  },
  now: Date
): AnnouncementStatus {
  if (!item.isActive) return "INACTIVE";
  if (item.startsAt && item.startsAt > now) return "SCHEDULED";
  if (item.endsAt && item.endsAt < now) return "EXPIRED";
  if (item.startsAt || item.endsAt) return "ONGOING";
  return "ACTIVE";
}

function getStatusLabel(status: AnnouncementStatus) {
  const labels: Record<AnnouncementStatus, string> = {
    ACTIVE: "ACTIVE",
    ONGOING: "ACTIVE / ONGOING",
    SCHEDULED: "SCHEDULED",
    EXPIRED: "EXPIRED",
    INACTIVE: "INACTIVE",
  };

  return labels[status];
}

function getDurationLabel(
  startsAt: Date | null,
  endsAt: Date | null
) {
  if (!startsAt || !endsAt) return "Not fully specified";

  return formatDistance(endsAt.getTime() - startsAt.getTime());
}

function getTimeProgress(
  item: {
    startsAt: Date | null;
    endsAt: Date | null;
    isActive: boolean;
  },
  now: Date
) {
  if (!item.isActive) return "Inactive";

  if (item.startsAt && item.startsAt > now) {
    return `Starts in ${formatDistance(item.startsAt.getTime() - now.getTime())}`;
  }

  if (item.endsAt && item.endsAt < now) {
    return `Ended on ${dateLabel(item.endsAt)}`;
  }

  if (item.endsAt) {
    return `Remaining ${formatDistance(item.endsAt.getTime() - now.getTime())}`;
  }

  return "Ongoing";
}

function redirectError(code: string, field?: string): never {
  redirect(
    `${PAGE_PATH}?error=${encodeURIComponent(code)}${field ? `&field=${encodeURIComponent(field)}` : ""}#${field || "announcement-form"}`
  );
}

async function validateProductIds(productIds: string[]) {
  if (!productIds.length) return false;

  const found = await prisma.product.findMany({
    where: {
      id: { in: productIds },
    },
    select: {
      id: true,
    },
  });

  return found.length === productIds.length;
}

async function createAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = cleanText(formData.get("title"));
  const description = cleanText(formData.get("description"));
  const type = cleanText(formData.get("type"));
  const scope = cleanText(formData.get("scope"));
  const productIds = getProductIds(formData);
  const startsValue = cleanText(formData.get("startsAt"));
  const endsValue = cleanText(formData.get("endsAt"));

  if (!title || title.length > 150) {
    redirectError("invalid-title", "announcement-title");
  }

  if (!description || description.length > 5000) {
    redirectError("invalid-description", "announcement-description");
  }

  if (!["INFO", "SUCCESS", "WARNING", "IMPORTANT"].includes(type)) {
    redirectError("invalid-type", "announcement-type");
  }

  if (!["GLOBAL", "PRODUCT"].includes(scope)) {
    redirectError("invalid-scope", "announcement-scope");
  }

  if (scope === "PRODUCT" && !productIds.length) {
    redirectError("product-required", "announcement-product");
  }

  if (scope === "GLOBAL" && productIds.length) {
    redirectError("invalid-scope", "announcement-scope");
  }

  const startsAt = startsValue ? parseDate(startsValue) : null;
  const endsAt = endsValue ? parseDate(endsValue) : null;

  if (startsValue && !startsAt) {
    redirectError("invalid-start-date", "announcement-start");
  }

  if (endsValue && !endsAt) {
    redirectError("invalid-end-date", "announcement-end");
  }

  if (!validateDates(startsAt, endsAt)) {
    redirectError("invalid-date-range", "announcement-end");
  }

  if (scope === "PRODUCT") {
    const validProducts = await validateProductIds(productIds);

    if (!validProducts) {
      redirectError("product-not-found", "announcement-product");
    }
  }

  try {
    await prisma.announcement.create({
      data: {
        title,
        description,
        type: type as AnnouncementType,
        isGlobal: scope === "GLOBAL",
        startsAt,
        endsAt,
        isActive: true,
        isVisible: true,
        products:
          scope === "PRODUCT"
            ? {
                create: productIds.map((productId) => ({
                  productId,
                })),
              }
            : undefined,
      },
    });
  } catch {
    redirectError("create-failed");
  }

  redirect(`${PAGE_PATH}?view=all&success=created#all-announcements`);
}

async function updateAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = cleanText(formData.get("id"));
  const title = cleanText(formData.get("title"));
  const description = cleanText(formData.get("description"));
  const type = cleanText(formData.get("type"));
  const scope = cleanText(formData.get("scope"));
  const productIds = getProductIds(formData);
  const startsValue = cleanText(formData.get("startsAt"));
  const endsValue = cleanText(formData.get("endsAt"));

  if (!id) redirectError("invalid");

  if (!title || title.length > 150) {
    redirectError("invalid-title", `edit-title-${id}`);
  }

  if (!description || description.length > 5000) {
    redirectError("invalid-description", `edit-description-${id}`);
  }

  if (!["INFO", "SUCCESS", "WARNING", "IMPORTANT"].includes(type)) {
    redirectError("invalid-type", `edit-type-${id}`);
  }

  if (!["GLOBAL", "PRODUCT"].includes(scope)) {
    redirectError("invalid-scope", `edit-scope-${id}`);
  }

  if (scope === "PRODUCT" && !productIds.length) {
    redirectError("product-required", `edit-product-${id}`);
  }

  if (scope === "GLOBAL" && productIds.length) {
    redirectError("invalid-scope", `edit-scope-${id}`);
  }

  const startsAt = startsValue ? parseDate(startsValue) : null;
  const endsAt = endsValue ? parseDate(endsValue) : null;

  if (startsValue && !startsAt) {
    redirectError("invalid-start-date", `edit-start-${id}`);
  }

  if (endsValue && !endsAt) {
    redirectError("invalid-end-date", `edit-end-${id}`);
  }

  if (!validateDates(startsAt, endsAt)) {
    redirectError("invalid-date-range", `edit-end-${id}`);
  }

  if (scope === "PRODUCT") {
    const validProducts = await validateProductIds(productIds);

    if (!validProducts) {
      redirectError("product-not-found", `edit-product-${id}`);
    }
  }

  const existing = await prisma.announcement.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirectError("not-found");

  try {
    await prisma.announcement.update({
      where: { id },
      data: {
        title,
        description,
        type: type as AnnouncementType,
        isGlobal: scope === "GLOBAL",
        startsAt,
        endsAt,
        products: {
          deleteMany: {},
          create:
            scope === "PRODUCT"
              ? productIds.map((productId) => ({
                  productId,
                }))
              : [],
        },
      },
    });
  } catch {
    redirectError("update-failed");
  }

  redirect(`${PAGE_PATH}?view=all&success=updated#all-announcements`);
}

async function updateAnnouncementState(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = cleanText(formData.get("id"));
  const value = cleanText(formData.get("value"));

  if (!id || !["true", "false"].includes(value)) {
    redirectError("invalid");
  }

  try {
    await prisma.announcement.update({
      where: { id },
      data: {
        isActive: value === "true",
      },
    });
  } catch {
    redirectError("update-failed");
  }

  redirect(`${PAGE_PATH}?view=all&success=state-updated#all-announcements`);
}

async function deleteAnnouncement(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = cleanText(formData.get("id"));
  const confirmation = cleanText(formData.get("confirmation"));

  if (!id || confirmation !== "DELETE") {
    redirectError("delete-confirmation");
  }

  try {
    await prisma.announcement.delete({
      where: { id },
    });
  } catch {
    redirectError("delete-failed");
  }

  redirect(`${PAGE_PATH}?view=all&success=deleted#all-announcements`);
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
    field?: string;
    view?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query = (params.q || "").trim().toLowerCase();
  const selectedScope = params.scope || "";
  const selectedStatus = params.status || "";
  const view = params.view === "new" ? "new" : "all";

  const [announcements, products] = await Promise.all([
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        products: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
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
    const productNames = item.products
      .map(({ product }) => product.name)
      .join(" ");

    const matchesQuery =
      !query ||
      `${item.title} ${item.description} ${productNames}`
        .toLowerCase()
        .includes(query);

    const matchesScope =
      !selectedScope ||
      (selectedScope === "GLOBAL" && item.isGlobal) ||
      (selectedScope === "PRODUCT" && !item.isGlobal);

    const status = getAnnouncementStatus(item, now);

    const matchesStatus =
      !selectedStatus ||
      (selectedStatus === "ACTIVE" &&
        (status === "ACTIVE" || status === "ONGOING")) ||
      status === selectedStatus;

    return matchesQuery && matchesScope && matchesStatus;
  });

  const statusCounts = announcements.reduce(
    (counts, item) => {
      const status = getAnnouncementStatus(item, now);
      counts[status] = (counts[status] || 0) + 1;
      return counts;
    },
    {} as Record<string, number>
  );

  const activeCount =
    (statusCounts.ACTIVE || 0) + (statusCounts.ONGOING || 0);

  const errorMessages: Record<string, string> = {
    invalid: "তথ্য সঠিক নয়। আবার পরীক্ষা করুন।",
    "invalid-title": "Announcement Title লিখুন (সর্বোচ্চ ১৫০ অক্ষর)।",
    "invalid-description": "Description লিখুন (সর্বোচ্চ ৫০০০ অক্ষর)।",
    "invalid-type": "Announcement Type নির্বাচন সঠিক নয়।",
    "invalid-scope": "Announcement Scope নির্বাচন সঠিক নয়।",
    "product-required": "Product Announcement-এর জন্য এক বা একাধিক Product নির্বাচন করুন।",
    "product-not-found": "নির্বাচিত Product-এর মধ্যে কোনোটি পাওয়া যায়নি। আবার নির্বাচন করুন।",
    "invalid-start-date": "Start Date সঠিক নয়।",
    "invalid-end-date": "End Date সঠিক নয়।",
    "invalid-date-range": "End Date অবশ্যই Start Date-এর পরে হতে হবে।",
    "create-failed": "Announcement তৈরি করা যায়নি।",
    "update-failed": "Announcement আপডেট করা যায়নি।",
    "delete-failed": "Announcement মুছে ফেলা যায়নি।",
    "delete-confirmation": "মুছে ফেলার জন্য DELETE লিখে নিশ্চিত করুন।",
    "not-found": "Announcement পাওয়া যায়নি।",
  };

  const successMessages: Record<string, string> = {
    created: "নতুন Announcement তৈরি হয়েছে।",
    updated: "Announcement-এর তথ্য আপডেট হয়েছে।",
    "state-updated": "Announcement-এর Active অবস্থা আপডেট হয়েছে।",
    deleted: "Announcement মুছে ফেলা হয়েছে।",
  };

  const errorField = params.field || "";

  return (
    <AdminShell
      activeGroup="settings"
      title="Announcements"
      description="Create, schedule and manage platform announcements."
    >
      <main className={`ann-page view-${view}`}>
        <section className="hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">DIMENSION NEXUS / COMMUNICATION</span>
              <h2>Announcement Center</h2>
              <p>
                Platform অথবা নির্দিষ্ট এক বা একাধিক Product-এর জন্য
                Announcement তৈরি, Schedule এবং পরিচালনা করুন।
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
              <span>Active / Ongoing</span>
            </div>
            <div>
              <strong>{statusCounts.SCHEDULED || 0}</strong>
              <span>Scheduled</span>
            </div>
            <div>
              <strong>{statusCounts.EXPIRED || 0}</strong>
              <span>Expired</span>
            </div>
          </div>

          <div className="status-summary">
            <span>Inactive: {statusCounts.INACTIVE || 0}</span>
          </div>
        </section>

        <nav className="announcement-view-tabs" aria-label="Announcement views">
          <a
            href={`${PAGE_PATH}?view=new#announcement-form`}
            className={view === "new" ? "view-tab active" : "view-tab"}
            aria-current={view === "new" ? "page" : undefined}
          >
            <span aria-hidden="true">＋</span>
            New Announcement
          </a>

          <a
            href={`${PAGE_PATH}?view=all#all-announcements`}
            className={view === "all" ? "view-tab active" : "view-tab"}
            aria-current={view === "all" ? "page" : undefined}
          >
            <span aria-hidden="true">▤</span>
            All Announcements
          </a>
        </nav>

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

        <section className="panel" id="announcement-form">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CREATE NEW</span>
              <h2>New Announcement</h2>
              <p>নতুন Announcement-এর তথ্য, Scope এবং সময়সীমা নির্ধারণ করুন।</p>
            </div>
            <span className="heading-icon">＋</span>
          </div>

          <form action={createAnnouncement} className="create-form">
            <div className={`field ${errorField === "announcement-title" ? "field-invalid" : ""}`}>
              <label htmlFor="announcement-title">Announcement Title</label>
              <input
                id="announcement-title"
                name="title"
                required
                maxLength={150}
                placeholder="Enter announcement title"
                aria-invalid={errorField === "announcement-title"}
              />
              <small>Maximum 150 characters</small>
            </div>

            <div className={`field ${errorField === "announcement-description" ? "field-invalid" : ""}`}>
              <label htmlFor="announcement-description">Description</label>
              <textarea
                id="announcement-description"
                name="description"
                required
                maxLength={5000}
                rows={5}
                placeholder="Write announcement details..."
                aria-invalid={errorField === "announcement-description"}
              />
              <small>Maximum 5000 characters</small>
            </div>

            <div className="two">
              <div className={`field ${errorField === "announcement-type" ? "field-invalid" : ""}`}>
                <label htmlFor="announcement-type">Announcement Type</label>
                <select id="announcement-type" name="type" defaultValue="INFO">
                  <option value="INFO">Information</option>
                  <option value="SUCCESS">Success</option>
                  <option value="WARNING">Warning</option>
                  <option value="IMPORTANT">Important</option>
                </select>
              </div>

              <div className={`field ${errorField === "announcement-scope" ? "field-invalid" : ""}`}>
                <label htmlFor="announcement-scope">Announcement Scope</label>
                <select id="announcement-scope" name="scope" defaultValue="GLOBAL">
                  <option value="GLOBAL">Global</option>
                  <option value="PRODUCT">Specific Product(s)</option>
                </select>
              </div>
            </div>

            <div className={`field ${errorField === "announcement-product" ? "field-invalid" : ""}`}>
              <label htmlFor="announcement-product">Select Product(s)</label>
              <select
                id="announcement-product"
                name="productIds"
                multiple
                size={Math.min(Math.max(products.length, 3), 7)}
                aria-invalid={errorField === "announcement-product"}
              >
                {products.map((product) => (
                  <option value={product.id} key={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
              <small>
                Product Scope নির্বাচন করলে এক বা একাধিক Product নির্বাচন করুন।
                একাধিক Product বাছতে Ctrl অথবা ফোনে একাধিক নির্বাচন সুবিধা ব্যবহার করুন।
                Global Announcement-এর ক্ষেত্রে Product নির্বাচন করবেন না।
              </small>
            </div>

            <div className="two">
              <div className={`field ${errorField === "announcement-start" ? "field-invalid" : ""}`}>
                <label htmlFor="announcement-start">Start Date &amp; Time</label>
                <input
                  id="announcement-start"
                  name="startsAt"
                  type="datetime-local"
                />
              </div>

              <div className={`field ${errorField === "announcement-end" ? "field-invalid" : ""}`}>
                <label htmlFor="announcement-end">End Date &amp; Time</label>
                <input
                  id="announcement-end"
                  name="endsAt"
                  type="datetime-local"
                />
              </div>
            </div>

            <div className="form-note">
              Start Date ভবিষ্যতের হলে Announcement Scheduled থাকবে।
              নির্ধারিত সময় শুরু হলে Active/Ongoing হবে।
              End Date পেরিয়ে গেলে Expired হবে।
              Start ও End Date ফাঁকা রাখলে নির্দিষ্ট সময়সীমা থাকবে না।
            </div>

            <button className="primary-button" type="submit">
              Create Announcement
            </button>
          </form>
        </section>

        <section className="panel" id="all-announcements">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MANAGEMENT</span>
              <h2>All Announcements</h2>
              <p>
                Announcement খুঁজুন, Edit করুন, Activate/Deactivate করুন অথবা Delete করুন।
              </p>
            </div>
            <span className="record-count">{filtered.length} Records</span>
          </div>

          <form method="GET" className="filter-form">
            <input type="hidden" name="view" value="all" />

            <div className="field">
              <label htmlFor="announcement-search">Search</label>
              <input
                id="announcement-search"
                type="search"
                name="q"
                defaultValue={params.q || ""}
                placeholder="Search title, description or product..."
              />
            </div>

            <div className="two">
              <div className="field">
                <label htmlFor="announcement-filter-scope">Scope</label>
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
                <label htmlFor="announcement-filter-status">Status</label>
                <select
                  id="announcement-filter-status"
                  name="status"
                  defaultValue={selectedStatus}
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active / Ongoing</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="EXPIRED">Expired</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>

            <div className="filter-actions">
              <button type="submit" className="primary-button">
                Apply Filters
              </button>
              <a
                href={`${PAGE_PATH}?view=all#all-announcements`}
                className="reset-button"
              >
                Reset Filters
              </a>
            </div>
          </form>

          {filtered.length === 0 ? (
            <div className="empty">
              <span>✦</span>
              <strong>No Announcements Found</strong>
              <p>এই Filter-এর সঙ্গে মেলে এমন Announcement পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="announcement-list">
              {filtered.map((item) => {
                const status = getAnnouncementStatus(item, now);
                const editId = `edit-${item.id}`;
                const targetNames = item.isGlobal
                  ? "All Visitors"
                  : item.products.map(({ product }) => product.name).join(", ") ||
                    "Not Assigned";

                return (
                  <article className="announcement-card" key={item.id}>
                    <div className="item-top">
                      <div className="badges">
                        <span className={`type-badge ${item.type.toLowerCase()}`}>
                          {item.type}
                        </span>
                        <span className="scope-badge">
                          {item.isGlobal ? "GLOBAL" : "PRODUCT"}
                        </span>
                      </div>

                      <span className={`status-badge ${status.toLowerCase()}`}>
                        {getStatusLabel(status)}
                      </span>
                    </div>

                    <h3>{item.title}</h3>
                    <p className="announcement-description">
                      {item.description}
                    </p>

                    <div className="metadata-grid">
                      <div>
                        <span>Target Product(s)</span>
                        <strong>{targetNames}</strong>
                      </div>
                      <div>
                        <span>Date Range</span>
                        <strong>
                          {dateLabel(item.startsAt)} — {dateLabel(item.endsAt)}
                        </strong>
                      </div>
                      <div>
                        <span>Duration</span>
                        <strong>
                          {getDurationLabel(item.startsAt, item.endsAt)}
                        </strong>
                      </div>
                      <div>
                        <span>Time Status</span>
                        <strong>{getTimeProgress(item, now)}</strong>
                      </div>
                      <div>
                        <span>Created</span>
                        <strong>{dateLabel(item.createdAt)}</strong>
                      </div>
                    </div>

                    <div className="actions">
                      <form action={updateAnnouncementState}>
                        <input type="hidden" name="id" value={item.id} />
                        <input
                          type="hidden"
                          name="value"
                          value={String(!item.isActive)}
                        />
                        <button type="submit" className="secondary-button">
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </form>

                      <a className="edit-link" href={`#${editId}`}>
                        Edit
                      </a>

                      <details className="delete-control">
                        <summary>Delete</summary>
                        <div className="delete-confirm">
                          <p>এই Announcement স্থায়ীভাবে মুছে ফেলবেন?</p>
                          <form action={deleteAnnouncement}>
                            <input type="hidden" name="id" value={item.id} />
                            <label>
                              নিশ্চিত করতে DELETE লিখুন
                              <input
                                name="confirmation"
                                required
                                pattern="DELETE"
                                placeholder="DELETE"
                              />
                            </label>
                            <button type="submit" className="danger-button">
                              Confirm Delete
                            </button>
                          </form>
                        </div>
                      </details>
                    </div>

                    <details className="edit-panel" id={editId}>
                      <summary>Edit Announcement</summary>

                      <form action={updateAnnouncement} className="edit-form">
                        <input type="hidden" name="id" value={item.id} />

                        <div className={`field ${errorField === `edit-title-${item.id}` ? "field-invalid" : ""}`}>
                          <label htmlFor={`edit-title-${item.id}`}>
                            Announcement Title
                          </label>
                          <input
                            id={`edit-title-${item.id}`}
                            name="title"
                            required
                            maxLength={150}
                            defaultValue={item.title}
                          />
                        </div>

                        <div className={`field ${errorField === `edit-description-${item.id}` ? "field-invalid" : ""}`}>
                          <label htmlFor={`edit-description-${item.id}`}>
                            Description
                          </label>
                          <textarea
                            id={`edit-description-${item.id}`}
                            name="description"
                            required
                            maxLength={5000}
                            rows={4}
                            defaultValue={item.description}
                          />
                        </div>

                        <div className="two">
                          <div className="field">
                            <label htmlFor={`edit-type-${item.id}`}>
                              Announcement Type
                            </label>
                            <select
                              id={`edit-type-${item.id}`}
                              name="type"
                              defaultValue={item.type}
                            >
                              <option value="INFO">Information</option>
                              <option value="SUCCESS">Success</option>
                              <option value="WARNING">Warning</option>
                              <option value="IMPORTANT">Important</option>
                            </select>
                          </div>

                          <div className="field">
                            <label htmlFor={`edit-scope-${item.id}`}>
                              Scope
                            </label>
                            <select
                              id={`edit-scope-${item.id}`}
                              name="scope"
                              defaultValue={item.isGlobal ? "GLOBAL" : "PRODUCT"}
                            >
                              <option value="GLOBAL">Global</option>
                              <option value="PRODUCT">Specific Product(s)</option>
                            </select>
                          </div>
                        </div>

                        <div className={`field ${errorField === `edit-product-${item.id}` ? "field-invalid" : ""}`}>
                          <label htmlFor={`edit-product-${item.id}`}>
                            Select Product(s)
                          </label>
                          <select
                            id={`edit-product-${item.id}`}
                            name="productIds"
                            multiple
                            size={Math.min(Math.max(products.length, 3), 7)}
                            defaultValue={item.products.map(
                              ({ product }) => product.id
                            )}
                          >
                            {products.map((product) => (
                              <option value={product.id} key={product.id}>
                                {product.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="two">
                          <div className={`field ${errorField === `edit-start-${item.id}` ? "field-invalid" : ""}`}>
                            <label htmlFor={`edit-start-${item.id}`}>
                              Start Date &amp; Time
                            </label>
                            <input
                              id={`edit-start-${item.id}`}
                              name="startsAt"
                              type="datetime-local"
                              defaultValue={dateInputValue(item.startsAt)}
                            />
                          </div>

                          <div className={`field ${errorField === `edit-end-${item.id}` ? "field-invalid" : ""}`}>
                            <label htmlFor={`edit-end-${item.id}`}>
                              End Date &amp; Time
                            </label>
                            <input
                              id={`edit-end-${item.id}`}
                              name="endsAt"
                              type="datetime-local"
                              defaultValue={dateInputValue(item.endsAt)}
                            />
                          </div>
                        </div>

                        <p className="form-note">
                          Edit করলে Announcement-এর Title, Description, Type,
                          Product Target এবং সময়সীমা আপডেট হবে।
                        </p>

                        <button type="submit" className="primary-button">
                          Save Changes
                        </button>
                      </form>
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="notice">
          <strong>Announcement Status Guide</strong>
          <p>
            <b>Active / Ongoing:</b> Announcement বর্তমানে চালু আছে।
            <b> Scheduled:</b> Start Date এখনো আসেনি।
            <b> Expired:</b> End Date পেরিয়ে গেছে।
            <b> Inactive:</b> Admin Announcement Deactivate করেছেন।
          </p>
        </section>
      </main>

      <style>{`
        .ann-page {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          color: #eaf4ff;
          min-width: 0;
        }

        .ann-page * {
          box-sizing: border-box;
        }

        .announcement-view-tabs {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          margin: 0 0 18px;
        }

        .view-tab {
          min-width: 0;
          min-height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 10px 12px;
          border: 1px solid #294b63;
          border-radius: 11px;
          color: #a9bfd2;
          background: #0d1c30;
          font-size: 11px;
          font-weight: 850;
          text-align: center;
          text-decoration: none;
          transition: border-color .2s ease, background .2s ease, color .2s ease;
        }

        .view-tab.active {
          border-color: #36cbd5;
          color: #061526;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          box-shadow: 0 5px 18px rgba(34,211,238,.12);
        }

        .view-tab:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 3px;
        }

        .view-new #all-announcements,
        .view-new .notice {
          display: none;
        }

        .view-all #announcement-form {
          display: none;
        }

        .hero,
        .panel,
        .notice {
          min-width: 0;
          padding: 20px;
          margin-bottom: 18px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          background:
            radial-gradient(ellipse at 90% 0%,rgba(36,198,220,.15),transparent 40%),
            linear-gradient(125deg,#122b48,#0b192c);
          border-color: #28506b;
        }

        .hero-top,
        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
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

        .hero p,
        .section-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.8;
        }

        .hero-icon,
        .heading-icon {
          display: grid;
          place-items: center;
          width: 45px;
          height: 45px;
          flex-shrink: 0;
          border: 1px solid #286078;
          border-radius: 13px;
          background: #102e43;
          color: #7de9e2;
          font-size: 20px;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 10px;
          margin-top: 20px;
        }

        .stats div {
          min-width: 0;
          display: grid;
          gap: 6px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: rgba(5,17,32,.42);
        }

        .stats strong {
          color: #70e5df;
          font-size: 22px;
        }

        .stats span {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.5;
        }

        .status-summary {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 12px;
        }

        .status-summary span,
        .record-count {
          padding: 7px 10px;
          border: 1px solid #29445d;
          border-radius: 20px;
          color: #a8c2d9;
          background: rgba(5,17,32,.35);
          font-size: 10px;
        }

        .panel {
          padding: 21px;
        }

        .section-heading {
          align-items: center;
          margin-bottom: 17px;
        }

        .section-heading h2 {
          margin: 8px 0;
          font-size: 19px;
        }

        .create-form,
        .edit-form,
        .filter-form {
          display: grid;
          gap: 14px;
        }

        .field {
          display: grid;
          gap: 7px;
          min-width: 0;
        }

        .field label {
          color: #d9e9f8;
          font-size: 11px;
          font-weight: 750;
        }

        .field input,
        .field textarea,
        .field select,
        .delete-confirm input {
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 11px 12px;
          border: 1px solid #304b65;
          border-radius: 9px;
          outline: none;
          background: #09182a;
          color: #eaf4ff;
          font: inherit;
          font-size: 12px;
        }

        .field select[multiple] {
          min-height: 100px;
          padding: 7px;
        }

        .field select[multiple] option {
          padding: 7px;
          border-radius: 5px;
        }

        .field textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .field input:focus,
        .field textarea:focus,
        .field select:focus,
        .delete-confirm input:focus {
          border-color: #22d3ee;
          box-shadow: 0 0 0 2px rgba(34,211,238,.12);
        }

        .field-invalid input,
        .field-invalid textarea,
        .field-invalid select {
          border-color: #ff7185;
          box-shadow: 0 0 0 2px rgba(255,113,133,.12);
        }

        .field small {
          color: #718ba5;
          font-size: 9px;
          line-height: 1.6;
        }

        .two {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 13px;
        }

        .form-note {
          padding: 11px 13px;
          border-left: 2px solid #d8b35b;
          border-radius: 0 8px 8px 0;
          background: rgba(216,179,91,.07);
          color: #c6b88f;
          font-size: 10px;
          line-height: 1.8;
        }

        .ann-page button,
        .edit-link,
        .reset-button {
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 9px 13px;
          border-radius: 9px;
          font: inherit;
          font-size: 10px;
          font-weight: 850;
          line-height: 1.5;
          text-decoration: none;
          cursor: pointer;
        }

        .primary-button {
          border: 0;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
        }

        .secondary-button,
        .edit-link,
        .reset-button {
          border: 1px solid #34516b;
          background: #102238;
          color: #c3d8ec;
        }

        .danger-button {
          border: 1px solid #a94e60;
          background: rgba(169,78,96,.13);
          color: #ff9aa9;
        }

        .message {
          margin: 0 0 15px;
          padding: 13px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.7;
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

        .filter-form {
          padding: 14px;
          margin-bottom: 17px;
          border: 1px solid #243951;
          border-radius: 12px;
          background: #09182a;
        }

        .filter-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .announcement-list {
          display: grid;
          gap: 14px;
        }

        .announcement-card {
          min-width: 0;
          padding: 16px;
          border: 1px solid #2a425a;
          border-radius: 13px;
          background: #0a192b;
        }

        .item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .badges {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .type-badge,
        .scope-badge,
        .status-badge {
          display: inline-flex;
          align-items: center;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .4px;
        }

        .type-badge.info {
          background: #153c59;
          color: #78d8f5;
        }

        .type-badge.success {
          background: #123b32;
          color: #7de2ba;
        }

        .type-badge.warning {
          background: #44351b;
          color: #e9c477;
        }

        .type-badge.important {
          background: #482433;
          color: #ff9fb4;
        }

        .scope-badge {
          background: #202f47;
          color: #b3c8df;
        }

        .status-badge.active,
        .status-badge.ongoing {
          background: #123b32;
          color: #7de2ba;
        }

        .status-badge.scheduled {
          background: #40341d;
          color: #e8c77f;
        }

        .status-badge.expired,
        .status-badge.inactive {
          background: #402631;
          color: #efa1b0;
        }

        .announcement-card h3 {
          margin: 14px 0 8px;
          color: #f0f7ff;
          font-size: 15px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .announcement-description {
          margin: 0;
          color: #a2b7cc;
          font-size: 11px;
          line-height: 1.8;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .metadata-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 9px;
          margin-top: 14px;
        }

        .metadata-grid div {
          min-width: 0;
          display: grid;
          gap: 5px;
          padding: 10px;
          border: 1px solid #233b52;
          border-radius: 8px;
          background: #0d2035;
        }

        .metadata-grid span {
          color: #728da7;
          font-size: 9px;
        }

        .metadata-grid strong {
          color: #d3e4f4;
          font-size: 10px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .actions {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          gap: 8px;
          margin-top: 14px;
        }

        .actions form {
          margin: 0;
        }

        .delete-control,
        .edit-panel {
          min-width: 0;
          border: 1px solid #354c64;
          border-radius: 9px;
          background: #102238;
        }

        .delete-control summary,
        .edit-panel summary {
          min-height: 40px;
          display: flex;
          align-items: center;
          padding: 9px 13px;
          color: #d4e4f2;
          font-size: 10px;
          font-weight: 850;
          cursor: pointer;
        }

        .delete-control {
          border-color: #71404e;
        }

        .delete-control summary {
          color: #ff9aa9;
        }

        .delete-confirm {
          padding: 0 12px 13px;
        }

        .delete-confirm p {
          color: #c2d2e1;
          font-size: 10px;
          line-height: 1.7;
        }

        .delete-confirm form {
          display: grid;
          gap: 9px;
        }

        .delete-confirm label {
          display: grid;
          gap: 6px;
          color: #d8e5f2;
          font-size: 10px;
        }

        .edit-panel {
          margin-top: 13px;
        }

        .edit-panel summary {
          color: #70e5df;
        }

        .edit-form {
          padding: 14px;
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
          line-height: 1.9;
        }

        .notice b {
          color: #f0d69e;
        }

        @media (max-width: 650px) {
          .announcement-view-tabs {
            gap: 7px;
          }

          .view-tab {
            min-height: 44px;
            padding: 9px 7px;
            font-size: 10px;
          }

          .stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .two {
            grid-template-columns: minmax(0,1fr);
          }
        }

        @media (max-width: 430px) {
          .hero,
          .panel,
          .notice {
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
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .actions form,
          .actions a,
          .actions details {
            min-width: 0;
          }

          .actions button,
          .actions a {
            width: 100%;
          }

          .delete-control {
            grid-column: 1/-1;
          }

          .filter-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ann-page * {
            scroll-behavior: auto !important;
          }
        }
      `}</style>
    </AdminShell>
  );
}
