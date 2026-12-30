
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import AdminShell from "../../admin-shell";

const PAGE_PATH = "/creator-room-7f3c/dashboard/weekly-offers";
const IST_OFFSET = "+05:30";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function refreshWeeklyOfferPages() {
  revalidatePath(PAGE_PATH);
  revalidatePath("/weekly-best-deals");
  revalidatePath("/");
}

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function makeSlug(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

async function createWeeklyOfferCategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const name = getText(formData, "name");
  const slug = makeSlug(name);

  if (!name || name.length > 100 || !slug) {
    redirect(`${PAGE_PATH}?error=category-invalid`);
  }

  try {
    const lastCategory = await prisma.category.findFirst({
      where: { scope: "WEEKLY_OFFER" },
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    await prisma.category.create({
      data: {
        name,
        slug,
        scope: "WEEKLY_OFFER",
        displayOrder: (lastCategory?.displayOrder ?? -1) + 1,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=category-duplicate`);
  }

  refreshWeeklyOfferPages();
  redirect(`${PAGE_PATH}?success=category-created`);
}

function parseIstDateTime(date: string, time: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(time)
  ) {
    return null;
  }

  const value = new Date(`${date}T${time}:00${IST_OFFSET}`);

  if (Number.isNaN(value.getTime())) return null;

  return value;
}

async function addWeeklyOfferProduct(formData: FormData) {
  "use server";

  await requireAdmin();

  const categoryId = getText(formData, "categoryId");
  const productId = getText(formData, "productId");

  if (!categoryId || !productId) {
    redirect(`${PAGE_PATH}?error=selection`);
  }

  const [category, product, existing] = await Promise.all([
    prisma.category.findFirst({
      where: {
        id: categoryId,
        scope: "WEEKLY_OFFER",
        isVisible: true,
      },
      select: { id: true },
    }),

    prisma.product.findFirst({
      where: {
        id: productId,
        type: "FASHION",
      },
      select: { id: true },
    }),

    prisma.weeklyOfferProduct.findUnique({
      where: { productId },
      select: { id: true },
    }),
  ]);

  if (!category) {
    redirect(`${PAGE_PATH}?error=category`);
  }

  if (!product) {
    redirect(`${PAGE_PATH}?error=product`);
  }

  if (existing) {
    redirect(`${PAGE_PATH}?error=assigned`);
  }

  try {
    await prisma.weeklyOfferProduct.create({
      data: {
        productId,
        categoryId,
        isEnabled: false,
        endsAt: null,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=assigned`);
  }

  refreshWeeklyOfferPages();
  redirect(`${PAGE_PATH}?success=added`);
}

async function updateWeeklyOfferProduct(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData, "id");
  const enabled = getText(formData, "enabled") === "true";
  const date = getText(formData, "endDate");
  const time = getText(formData, "endTime");

  if (!id) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const existing = await prisma.weeklyOfferProduct.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    redirect(`${PAGE_PATH}?error=notfound`);
  }

  let endsAt: Date | null = null;

  if (enabled) {
    endsAt = parseIstDateTime(date, time);

    if (!endsAt || endsAt.getTime() <= Date.now()) {
      redirect(`${PAGE_PATH}?error=endtime`);
    }
  }

  await prisma.weeklyOfferProduct.update({
    where: { id },
    data: {
      isEnabled: enabled,
      endsAt,
    },
  });

  refreshWeeklyOfferPages();

  redirect(
    `${PAGE_PATH}?success=${enabled ? "enabled" : "disabled"}`
  );
}

async function removeWeeklyOfferProduct(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData, "id");

  if (!id) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  await prisma.weeklyOfferProduct.deleteMany({
    where: { id },
  });

  refreshWeeklyOfferPages();
  redirect(`${PAGE_PATH}?success=removed`);
}

function getLocalDateTimeParts(value: Date | null) {
  if (!value) return { date: "", time: "" };

  const shifted = new Date(
    value.getTime() + 5.5 * 60 * 60 * 1000
  );

  return {
    date: shifted.toISOString().slice(0, 10),
    time: shifted.toISOString().slice(11, 16),
  };
}

function formatDate(value: Date | null) {
  if (!value) return "Not scheduled";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(value);
}

const errors: Record<string, string> = {
  "category-invalid": "সঠিক Weekly Offer Category Name লিখুন।",
  "category-duplicate":
    "এই Category Name বা Slug আগে থেকেই রয়েছে। অন্য নাম ব্যবহার করুন।",
  selection: "Category এবং Product নির্বাচন করুন।",
  category: "Weekly Offer Category পাওয়া যায়নি।",
  product: "নির্বাচিত Fashion Product পাওয়া যায়নি।",
  assigned:
    "এই Product ইতিমধ্যে একটি Weekly Offer Category-তে যুক্ত আছে।",
  invalid: "অনুরোধটি সঠিক নয়।",
  notfound: "Weekly Offer Product পাওয়া যায়নি।",
  endtime: "ON করার জন্য ভবিষ্যতের সঠিক End Date এবং End Time দিন।",
};

const successes: Record<string, string> = {
  "category-created": "Weekly Offer Category তৈরি হয়েছে।",
  added: "Product Weekly Offer Category-তে যুক্ত হয়েছে।",
  enabled: "Weekly Offer চালু হয়েছে।",
  disabled: "Weekly Offer বন্ধ হয়েছে।",
  removed:
    "Product Weekly Offer থেকে সরানো হয়েছে। মূল Product অক্ষত আছে।",
};

export const dynamic = "force-dynamic";

export default async function WeeklyOffersPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const [categories, products, assignments] = await Promise.all([
    prisma.category.findMany({
      where: {
        scope: "WEEKLY_OFFER",
        isVisible: true,
      },
      orderBy: [
        { displayOrder: "asc" },
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        name: true,
      },
    }),

    prisma.product.findMany({
      where: {
        type: "FASHION",
      },
      orderBy: [
        { displayOrder: "asc" },
        { priority: "desc" },
        { createdAt: "desc" },
      ],
      select: {
        id: true,
        name: true,
        slug: true,
        publishStatus: true,
        isVisible: true,
        sellingPrice: true,
        originalPrice: true,
        category: {
          select: { name: true },
        },
      },
    }),

    prisma.weeklyOfferProduct.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            publishStatus: true,
            isVisible: true,
            sellingPrice: true,
            originalPrice: true,
            category: {
              select: { name: true },
            },
          },
        },
      },
    }),
  ]);

  const assignedProductIds = new Set(
    assignments.map((item) => item.productId)
  );

  const availableProducts = products.filter(
    (product) => !assignedProductIds.has(product.id)
  );

  const now = new Date();

  const activeCount = assignments.filter(
    (item) =>
      item.isEnabled &&
      item.endsAt !== null &&
      item.endsAt > now &&
      item.product.publishStatus === "published" &&
      item.product.isVisible
  ).length;

  const expiredCount = assignments.filter(
    (item) =>
      item.isEnabled &&
      item.endsAt !== null &&
      item.endsAt <= now
  ).length;

  return (
    <AdminShell
      activeGroup="home"
      title="Weekly Offer"
      description="Manage products displayed in Weekly Best Deals."
    >
      <main className="weekly-admin">
        <nav className="top-navigation">
          <Link
            href="/creator-room-7f3c/dashboard"
            className="back-link"
          >
            ← Back to Control Center
          </Link>

          <span className="workspace-status">
            <i />
            ADMIN WORKSPACE
          </span>
        </nav>

        <header className="hero">
          <span className="eyebrow">WEEKLY BEST DEALS</span>

          <h1>
            Weekly <span>Offer Management</span>
          </h1>

          <p>
            আগে থেকে থাকা Fashion Product নির্বাচন করে Weekly Best
            Deals-এ যুক্ত করুন। এখানে Product-এর মূল তথ্য পরিবর্তন
            বা নতুন Product তৈরি করা হয় না।
          </p>

          <div className="stats">
            <div>
              <strong>{categories.length}</strong>
              <span>Offer Categories</span>
            </div>

            <div>
              <strong>{assignments.length}</strong>
              <span>Assigned Products</span>
            </div>

            <div>
              <strong>{activeCount}</strong>
              <span>Active Offers</span>
            </div>

            <div>
              <strong>{expiredCount}</strong>
              <span>Expired Offers</span>
            </div>
          </div>
        </header>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successes[params.success] || "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        {/* CREATE CATEGORY */}
        <section className="panel">
          <div className="section-heading">
            <span className="eyebrow">
              CREATE WEEKLY OFFER CATEGORY
            </span>

            <h2>Add New Offer Category</h2>

            <p>
              Weekly Best Deals-এর জন্য নতুন Category তৈরি করুন।
              শুধু Category Name দিলেই হবে।
            </p>
          </div>

          <form
            action={createWeeklyOfferCategory}
            className="category-create-form"
          >
            <label>
              Category Name

              <input
                type="text"
                name="name"
                required
                maxLength={100}
                placeholder="Enter Weekly Offer Category name"
              />
            </label>

            <button type="submit" className="add-button">
              + Add Category
            </button>
          </form>

          <div className="created-category-list">
            <div className="created-category-heading">
              <strong>Created Weekly Offer Categories</strong>
              <span>{categories.length}</span>
            </div>

            {categories.length === 0 ? (
              <div className="empty">
                এখনো কোনো Weekly Offer Category তৈরি করা হয়নি।
              </div>
            ) : (
              <div className="created-category-items">
                {categories.map((category, index) => (
                  <div
                    className="created-category-item"
                    key={category.id}
                  >
                    <span>
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <strong>{category.name}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ADD EXISTING PRODUCT */}
        <section className="panel">
          <div className="section-heading">
            <span className="eyebrow">ADD EXISTING PRODUCT</span>

            <h2>Add Product to Weekly Offer</h2>

            <p>
              একটি Weekly Offer Category নির্বাচন করুন। এরপর আগে
              থেকে থাকা Fashion Product নির্বাচন করে যুক্ত করুন।
            </p>
          </div>

          {categories.length === 0 ? (
            <div className="empty">
              Product যুক্ত করার আগে উপরের ফর্ম থেকে একটি Weekly
              Offer Category তৈরি করুন।
            </div>
          ) : availableProducts.length === 0 ? (
            <div className="empty">
              যোগ করার মতো নতুন Fashion Product নেই। Product
              ইতিমধ্যে যুক্ত থাকলে সেটি আবার যোগ করা যাবে না।
            </div>
          ) : (
            <form
              action={addWeeklyOfferProduct}
              className="add-form"
            >
              <label>
                Weekly Offer Category

                <select
                  name="categoryId"
                  required
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select Offer Category
                  </option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="product-picker-field">
                <span className="product-picker-label">
                  Existing Fashion Product
                </span>

                <div className="product-picker">
                  {availableProducts.map((product) => (
                    <label
                      className="product-picker-item"
                      key={product.id}
                    >
                      <input
                        type="radio"
                        name="productId"
                        value={product.id}
                        required
                      />

                      <span className="product-picker-info">
                        <strong>{product.name}</strong>

                        <small>
                          {product.category?.name || "Uncategorized"}
                        </small>

                        <small>
                          Selling Price:{" "}
                          {product.sellingPrice?.toString() || "Not set"}
                          {" · "}
                          Original Price:{" "}
                          {product.originalPrice?.toString() || "Not set"}
                        </small>

                        {product.publishStatus !== "published" && (
                          <small className="product-picker-status">
                            {product.publishStatus}
                          </small>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="add-button">
                + Add Selected Product
              </button>
            </form>
          )}
        </section>

        {/* ASSIGNED PRODUCTS */}
        <section className="panel">
          <div className="section-heading">
            <span className="eyebrow">OFFER DIRECTORY</span>

            <h2>Assigned Products</h2>

            <p>
              এখান থেকে Offer ON/OFF, End Date, End Time এবং
              Remove পরিচালনা করুন।
            </p>
          </div>

          {assignments.length === 0 ? (
            <div className="empty">
              এখনো কোনো Product Weekly Offer-এ যুক্ত করা হয়নি।
            </div>
          ) : (
            <div className="offer-list">
              {assignments.map((item) => {
                const expired =
                  item.endsAt !== null &&
                  item.endsAt <= now;

                const currentlyActive =
                  item.isEnabled &&
                  !expired &&
                  item.endsAt !== null &&
                  item.product.publishStatus === "published" &&
                  item.product.isVisible;

                const parts = getLocalDateTimeParts(item.endsAt);

                return (
                  <article className="offer-card" key={item.id}>
                    <div className="offer-card-heading">
                      <div className="offer-star">★</div>

                      <div className="offer-product-info">
                        <h3>{item.product.name}</h3>

                        <span>
                          Original Category:{" "}
                          {item.product.category?.name ||
                            "Uncategorized"}
                        </span>

                        <span>
                          Weekly Offer Category: {item.category.name}
                        </span>

                        <span className="product-slug">
                          /products/{item.product.slug}
                        </span>
                      </div>

                      <span
                        className={`status ${
                          currentlyActive
                            ? "status-active"
                            : expired
                              ? "status-expired"
                              : "status-off"
                        }`}
                      >
                        {currentlyActive
                          ? "ACTIVE"
                          : expired
                            ? "EXPIRED"
                            : "OFF"}
                      </span>
                    </div>

                    <div className="offer-meta">
                      <span>
                        Selling Price:{" "}
                        {item.product.sellingPrice?.toString() ||
                          "Not set"}
                      </span>

                      <span>
                        Original Price:{" "}
                        {item.product.originalPrice?.toString() ||
                          "Not set"}
                      </span>

                      <span>
                        End: {formatDate(item.endsAt)}
                      </span>
                    </div>

                    <form
                      action={updateWeeklyOfferProduct}
                      className="offer-settings"
                    >
                      <input
                        type="hidden"
                        name="id"
                        value={item.id}
                      />

                      <label>
                        Offer Status

                        <select
                          name="enabled"
                          defaultValue={
                            item.isEnabled ? "true" : "false"
                          }
                        >
                          <option value="false">OFF</option>
                          <option value="true">ON</option>
                        </select>
                      </label>

                      <label>
                        End Date

                        <input
                          type="date"
                          name="endDate"
                          defaultValue={parts.date}
                        />
                      </label>

                      <label>
                        End Time

                        <input
                          type="time"
                          name="endTime"
                          defaultValue={parts.time}
                        />
                      </label>

                      <button
                        type="submit"
                        className="save-button"
                      >
                        Save Offer Settings
                      </button>
                    </form>

                    <div className="offer-footer">
                      <span>
                        ON করলে End Date ও End Time বাধ্যতামূলক।
                        সময় IST অনুযায়ী।
                      </span>

                      <form action={removeWeeklyOfferProduct}>
                        <input
                          type="hidden"
                          name="id"
                          value={item.id}
                        />

                        <button
                          type="submit"
                          className="remove-button"
                        >
                          Remove from Weekly Offer
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="safety-note">
          <strong>Important:</strong> Remove করলে শুধু Weekly Offer
          assignment মুছে যাবে। মূল Fashion Product, তার ছবি, দাম
          এবং Product View অপরিবর্তিত থাকবে।
        </div>
      </main>

      <style>{`
        .weekly-admin {
          width: 100%;
          max-width: 1050px;
          min-width: 0;
          margin: auto;
          padding-bottom: 30px;
          color: var(--text);
        }

        .weekly-admin * {
          box-sizing: border-box;
        }

        .top-navigation {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 17px;
        }

        .back-link {
          color: var(--cyan);
          font-size: 11px;
          font-weight: 750;
          text-decoration: none;
        }

        .workspace-status {
          display: flex;
          align-items: center;
          gap: 7px;
          color: var(--muted);
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1px;
        }

        .workspace-status i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #42c99b;
        }

        .hero,
        .panel {
          min-width: 0;
          padding: 21px;
          margin-bottom: 18px;
          border: 1px solid var(--border, rgba(128,160,180,.28));
          border-radius: 17px;
          background: var(--surface-card);
        }

        .hero {
          background:
            radial-gradient(circle at 90% 0%, rgba(229,173,67,.15), transparent 38%),
            var(--surface-card);
        }

        .eyebrow {
          color: #e5ad43;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .hero h1 {
          margin: 10px 0;
          font-size: clamp(23px,5vw,30px);
          line-height: 1.3;
          overflow-wrap: anywhere;
        }

        .hero h1 span {
          color: #e5ad43;
        }

        .hero > p,
        .section-heading p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.9;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 9px;
          margin-top: 20px;
        }

        .stats > div {
          min-width: 0;
          display: grid;
          gap: 5px;
          padding: 12px;
          border: 1px solid rgba(229,173,67,.2);
          border-radius: 10px;
          background: var(--surface-strong);
        }

        .stats strong {
          color: #e5ad43;
          font-size: 20px;
        }

        .stats span {
          color: var(--muted);
          font-size: 9px;
          line-height: 1.5;
        }

        .section-heading h2 {
          margin: 8px 0;
          color: var(--text);
          font-size: 18px;
        }

        .section-heading p {
          margin: 0;
        }

        .weekly-admin label {
          min-width: 0;
          display: grid;
          gap: 7px;
          color: var(--text);
          font-size: 11px;
          font-weight: 700;
        }

        .weekly-admin input,
        .weekly-admin select {
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 10px;
          border: 1px solid rgba(128,160,180,.35);
          border-radius: 9px;
          outline: none;
          background: var(--surface-strong);
          color: var(--text);
          font: inherit;
          font-size: 12px;
        }

        .weekly-admin input:focus,
        .weekly-admin select:focus {
          border-color: #e5ad43;
          box-shadow: 0 0 0 2px rgba(229,173,67,.12);
        }

        .category-create-form {
          display: grid;
          grid-template-columns: minmax(0,1fr) auto;
          align-items: end;
          gap: 12px;
          margin-top: 18px;
        }

        .created-category-list {
          margin-top: 20px;
        }

        .created-category-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
          color: var(--text);
          font-size: 11px;
        }

        .created-category-heading span {
          padding: 5px 9px;
          border: 1px solid rgba(229,173,67,.3);
          border-radius: 20px;
          color: #e5ad43;
          font-size: 10px;
        }

        .created-category-items {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 8px;
        }

        .created-category-item {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          padding: 11px;
          border: 1px solid rgba(128,160,180,.23);
          border-radius: 9px;
          background: var(--surface-strong);
        }

        .created-category-item span {
          flex-shrink: 0;
          color: #e5ad43;
          font-size: 10px;
          font-weight: 850;
        }

        .created-category-item strong {
          min-width: 0;
          color: var(--text);
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .add-form {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 13px;
          margin-top: 18px;
        }

        .add-button,
        .save-button {
          min-height: 43px;
          padding: 10px 15px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg,#f4d078,#e5ad43);
          color: #241a08;
          font-size: 11px;
          font-weight: 850;
          cursor: pointer;
        }

        /* SCROLLABLE PRODUCT PICKER */
        .product-picker-field {
          min-width: 0;
          display: grid;
          gap: 8px;
        }

        .product-picker-label {
          color: var(--text);
          font-size: 11px;
          font-weight: 700;
        }

        .product-picker {
          height: 350px;
          overflow-y: auto;
          overscroll-behavior: contain;
          border: 1px solid rgba(128,160,180,.35);
          border-radius: 10px;
          background: var(--surface-strong);
          scrollbar-width: thin;
        }

        .product-picker-item {
          display: flex !important;
          grid-template-columns: none !important;
          align-items: flex-start;
          gap: 11px !important;
          padding: 12px;
          border-bottom: 1px solid rgba(128,160,180,.18);
          cursor: pointer;
        }

        .product-picker-item:last-child {
          border-bottom: 0;
        }

        .product-picker-item > input[type="radio"] {
          width: 17px;
          min-width: 17px;
          height: 17px;
          min-height: 17px;
          margin: 2px 0 0;
          padding: 0;
          accent-color: #e5ad43;
        }

        .product-picker-info {
          min-width: 0;
          display: grid;
          gap: 5px;
        }

        .product-picker-info strong {
          color: var(--text);
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .product-picker-info small {
          color: var(--muted);
          font-size: 9px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .product-picker-info .product-picker-status {
          color: #e5ad43;
          text-transform: capitalize;
        }

        .product-picker-item:has(input:checked) {
          background: rgba(229,173,67,.10);
        }

        .notice {
          padding: 12px;
          margin-bottom: 14px;
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.7;
        }

        .notice.error {
          border: 1px solid #b65d6d;
          background: rgba(182,93,109,.12);
          color: #d97888;
        }

        .notice.success {
          border: 1px solid #329879;
          background: rgba(50,152,121,.12);
          color: #38b88f;
        }

        .empty {
          display: grid;
          gap: 10px;
          padding: 18px;
          margin-top: 15px;
          border: 1px dashed rgba(128,160,180,.35);
          border-radius: 11px;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.8;
          text-align: center;
        }

        .offer-list {
          display: grid;
          gap: 13px;
          margin-top: 17px;
        }

        .offer-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid rgba(229,173,67,.23);
          border-radius: 13px;
          background: var(--surface-strong);
        }

        .offer-card-heading {
          display: flex;
          align-items: flex-start;
          gap: 11px;
        }

        .offer-star {
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(229,173,67,.45);
          border-radius: 11px;
          background: rgba(229,173,67,.13);
          color: #e5ad43;
          font-size: 20px;
        }

        .offer-product-info {
          flex: 1;
          min-width: 0;
          display: grid;
          gap: 5px;
        }

        .offer-product-info h3 {
          margin: 0;
          color: var(--text);
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .offer-product-info span {
          color: var(--muted);
          font-size: 9px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .offer-product-info .product-slug {
          color: var(--cyan);
        }

        .status {
          flex-shrink: 0;
          padding: 6px 8px;
          border-radius: 20px;
          font-size: 8px;
          font-weight: 900;
        }

        .status-active {
          border: 1px solid rgba(50,152,121,.4);
          background: rgba(50,152,121,.12);
          color: #38b88f;
        }

        .status-expired {
          border: 1px solid rgba(182,93,109,.4);
          background: rgba(182,93,109,.12);
          color: #d97888;
        }

        .status-off {
          border: 1px solid rgba(128,160,180,.3);
          background: rgba(128,160,180,.1);
          color: var(--muted);
        }

        .offer-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 15px;
          padding: 12px 0;
          margin-top: 12px;
          border-top: 1px solid rgba(128,160,180,.18);
          border-bottom: 1px solid rgba(128,160,180,.18);
          color: var(--muted);
          font-size: 9px;
        }

        .offer-settings {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 10px;
          margin-top: 14px;
        }

        .offer-settings .save-button {
          grid-column: 1/-1;
        }

        .offer-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 13px;
        }

        .offer-footer > span {
          max-width: 400px;
          color: var(--muted);
          font-size: 9px;
          line-height: 1.7;
        }

        .remove-button {
          min-height: 36px;
          padding: 8px 11px;
          border: 1px solid rgba(182,93,109,.45);
          border-radius: 8px;
          background: rgba(182,93,109,.1);
          color: #d97888;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .safety-note {
          padding: 13px;
          border: 1px solid rgba(229,173,67,.25);
          border-radius: 10px;
          background: rgba(229,173,67,.07);
          color: var(--muted);
          font-size: 10px;
          line-height: 1.8;
        }

        .safety-note strong {
          color: #e5ad43;
        }

        @media(max-width:650px) {
          .stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .offer-settings {
            grid-template-columns: minmax(0,1fr);
          }

          .offer-settings .save-button {
            grid-column: auto;
          }
        }

        @media(max-width:480px) {
          .hero,
          .panel {
            padding: 15px;
          }

          .add-form,
          .category-create-form,
          .created-category-items {
            grid-template-columns: minmax(0,1fr);
          }

          .offer-card {
            padding: 12px;
          }

          .offer-card-heading {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </AdminShell>
  );
}
