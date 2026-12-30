
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import CategoryOrderManager from "./category-order-manager";
import type { CategoryOrderItem } from "./category-order-manager";
import SubmitButton from "./submit-button";
import WeeklyOfferCategoryManager from "./weekly-offer-category-manager";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/categories";

type CategoryScope = "FASHION" | "APPLICATION_PRODUCT";

function getScope(value?: string): CategoryScope {
  return value === "fashion" || value === "FASHION"
    ? "FASHION"
    : "APPLICATION_PRODUCT";
}

function getScopeQuery(scope: CategoryScope) {
  return scope === "FASHION" ? "fashion" : "application";
}

function pageUrl(scope: CategoryScope, query = "") {
  const base = `${PAGE_PATH}?scope=${getScopeQuery(scope)}`;
  return query ? `${base}&${query}` : base;
}

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function readText(formData: FormData, key: string) {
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

function refreshPages() {
  revalidatePath(PAGE_PATH);
  revalidatePath("/creator-room-7f3c/information/products");
  revalidatePath("/creator-room-7f3c/dashboard");
  revalidatePath("/");
}

async function createCategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slug = makeSlug(readText(formData, "slug") || name);

  if (
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug
  ) {
    redirect(pageUrl(scope, "error=invalid"));
  }

  try {
    const lastCategory = await prisma.category.findFirst({
      where: { scope },
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    await prisma.category.create({
      data: {
        name,
        slug,
        scope,
        description: description || null,
        displayOrder: (lastCategory?.displayOrder ?? -1) + 1,
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=duplicate"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=category-created"));
}

async function updateCategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const id = readText(formData, "id");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slug = makeSlug(readText(formData, "slug") || name);

  if (
    !id ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug
  ) {
    redirect(pageUrl(scope, "error=invalid"));
  }

  const existing = await prisma.category.findFirst({
    where: { id, scope },
    select: { id: true },
  });

  if (!existing) {
    redirect(pageUrl(scope, "error=notfound"));
  }

  try {
    await prisma.category.update({
      where: { id },
      data: {
        name,
        slug,
        description: description || null,
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=duplicate"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=category-updated"));
}

async function createSubcategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const categoryId = readText(formData, "categoryId");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slug = makeSlug(readText(formData, "slug") || name);

  if (
    !categoryId ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug
  ) {
    redirect(pageUrl(scope, "error=subcategory-invalid"));
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, scope },
    select: { id: true },
  });

  if (!category) {
    redirect(pageUrl(scope, "error=subcategory-notfound"));
  }

  try {
    const lastSubcategory = await prisma.subcategory.findFirst({
      where: { categoryId },
      orderBy: { displayOrder: "desc" },
      select: { displayOrder: true },
    });

    await prisma.subcategory.create({
      data: {
        categoryId,
        name,
        slug,
        description: description || null,
        displayOrder: (lastSubcategory?.displayOrder ?? -1) + 1,
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=subcategory-duplicate"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=subcategory-created"));
}

async function updateSubcategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const id = readText(formData, "id");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slug = makeSlug(readText(formData, "slug") || name);

  if (
    !id ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug
  ) {
    redirect(pageUrl(scope, "error=subcategory-invalid"));
  }

  const existing = await prisma.subcategory.findFirst({
    where: {
      id,
      category: { scope },
    },
    select: { id: true },
  });

  if (!existing) {
    redirect(pageUrl(scope, "error=subcategory-notfound"));
  }

  try {
    await prisma.subcategory.update({
      where: { id },
      data: {
        name,
        slug,
        description: description || null,
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=subcategory-duplicate"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=subcategory-updated"));
}

async function saveCategoryOrder(formData: FormData) {
  "use server";

  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const rawPayload = readText(formData, "orderPayload");

  if (!rawPayload || rawPayload.length > 100000) {
    redirect(pageUrl(scope, "error=order"));
  }

  let payload: unknown;

  try {
    payload = JSON.parse(rawPayload);
  } catch {
    redirect(pageUrl(scope, "error=order"));
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    redirect(pageUrl(scope, "error=order"));
  }

  const orderData = payload as {
    categoryIds?: unknown;
  };

  if (
    !Array.isArray(orderData.categoryIds) ||
    !orderData.categoryIds.every(
      (id) => typeof id === "string"
    )
  ) {
    redirect(pageUrl(scope, "error=order"));
  }

  const submittedIds = orderData.categoryIds as string[];

  const currentCategories = await prisma.category.findMany({
    where: { scope },
    select: { id: true },
  });

  const currentIds = new Set(
    currentCategories.map((category) => category.id)
  );

  if (
    submittedIds.length !== currentIds.size ||
    new Set(submittedIds).size !== submittedIds.length ||
    submittedIds.some((id) => !currentIds.has(id))
  ) {
    redirect(pageUrl(scope, "error=order"));
  }

  try {
    await prisma.$transaction(
      submittedIds.map((id, index) =>
        prisma.category.update({
          where: { id },
          data: { displayOrder: index },
        })
      )
    );
  } catch {
    redirect(pageUrl(scope, "error=order"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=order-saved"));
}

const errorMessages: Record<string, string> = {
  invalid: "Category-এর তথ্য সঠিকভাবে পূরণ করুন।",
  duplicate: "এই Category Slug আগে থেকেই রয়েছে। অন্য নাম বা Slug ব্যবহার করুন।",
  notfound: "নির্বাচিত Category পাওয়া যায়নি।",
  order: "Category-এর সাজানোর ক্রম সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
  "subcategory-invalid": "Subcategory-এর তথ্য সঠিকভাবে পূরণ করুন।",
  "subcategory-notfound": "নির্বাচিত Category বা Subcategory পাওয়া যায়নি।",
  "subcategory-duplicate": "এই Category-তে একই Subcategory Slug আগে থেকেই রয়েছে।",
};

const successMessages: Record<string, string> = {
  "category-created": "নতুন Category তৈরি হয়েছে।",
  "category-updated": "Category-এর তথ্য আপডেট হয়েছে।",
  "order-saved": "Category-এর Display Order সংরক্ষণ হয়েছে।",
  "subcategory-created": "নতুন Subcategory তৈরি হয়েছে।",
  "subcategory-updated": "Subcategory-এর তথ্য আপডেট হয়েছে।",
};

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    scope?: string;
    weeklyError?: string;
    weeklySuccess?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const scope = getScope(params.scope);

  const categories = await prisma.category.findMany({
    where: { scope },
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "desc" },
    ],
    include: {
      _count: {
        select: { products: true },
      },
      subcategories: {
        orderBy: [
          { displayOrder: "asc" },
          { createdAt: "desc" },
        ],
        include: {
          _count: {
            select: { products: true },
          },
        },
      },
    },
  });

  const totalProducts = categories.reduce(
    (sum, category) => sum + category._count.products,
    0
  );

  const sectionTitle =
    scope === "FASHION"
      ? "Fashion Categories"
      : "Application Product Categories";

  const orderCategories: CategoryOrderItem[] = categories.map(
    (category) => ({
      id: category.id,
      name: category.name,
      displayOrder: category.displayOrder,
    })
  );

  return (
    <AdminShell
      activeGroup="home"
      title="Product Categories"
      description="Manage Fashion and Application Product categories separately."
    >
      <main className="categories-page">
        <section className="hero">
          <span className="eyebrow">
            INFORMATION / CATEGORY MANAGEMENT
          </span>

          <h1>
            Product <span>Categories</span>
          </h1>

          <p>
            Fashion এবং Application Product-এর Category আলাদাভাবে
            পরিচালনা করুন। একটি বিভাগের Category অন্য বিভাগে
            প্রভাব ফেলবে না।
          </p>

          <div className="scope-switch">
            <a
              href={`${PAGE_PATH}?scope=fashion`}
              className={
                scope === "FASHION" ? "scope-active" : ""
              }
              aria-current={
                scope === "FASHION" ? "page" : undefined
              }
            >
              Fashion
            </a>

            <a
              href={`${PAGE_PATH}?scope=application`}
              className={
                scope === "APPLICATION_PRODUCT"
                  ? "scope-active"
                  : ""
              }
              aria-current={
                scope === "APPLICATION_PRODUCT" ? "page" : undefined
              }
            >
              Application Product
            </a>
          </div>

          <div className="overview">
            <div>
              <strong>{categories.length}</strong>
              <small>Total Categories</small>
            </div>

            <div>
              <strong>{totalProducts}</strong>
              <small>Products in this section</small>
            </div>
          </div>

          <p className="scope-caption">
            Current Section: <strong>{sectionTitle}</strong>
          </p>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errorMessages[params.error] ||
              "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] ||
              "পরিবর্তন সংরক্ষণ করা হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CREATE CATEGORY</span>
              <h2>Add New Category</h2>
              <p>
                বর্তমান বিভাগের জন্য নতুন Product Category তৈরি করুন।
              </p>
            </div>
          </div>

          <form action={createCategory} className="category-form">
            <input
              type="hidden"
              name="scope"
              value={scope}
            />

            <label>
              Category Name
              <input
                name="name"
                required
                maxLength={100}
                placeholder="Enter category name"
              />
            </label>

            <label>
              URL Slug
              <input
                name="slug"
                maxLength={100}
                placeholder="Leave empty to generate from name"
              />
            </label>

            <label className="full">
              Description
              <textarea
                name="description"
                rows={3}
                maxLength={2000}
                placeholder="Optional category description"
              />
            </label>

            <SubmitButton pendingText="Adding Category...">
              Add Category
            </SubmitButton>
          </form>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CREATE SUBCATEGORY</span>
              <h2>Add New Subcategory</h2>
              <p>
                Subcategory তৈরি করার সময় সেটি কোন Category-এর অধীনে থাকবে তা নির্বাচন করুন।
              </p>
            </div>
          </div>

          <form action={createSubcategory} className="category-form">
            <input
              type="hidden"
              name="scope"
              value={scope}
            />

            <label className="full">
              Parent Category
              <select name="categoryId" required defaultValue="">
                <option value="" disabled>
                  Select Category
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subcategory Name
              <input
                name="name"
                required
                maxLength={100}
                placeholder="Enter subcategory name"
              />
            </label>

            <label>
              URL Slug
              <input
                name="slug"
                maxLength={100}
                placeholder="Leave empty to generate from name"
              />
            </label>

            <label className="full">
              Description
              <textarea
                name="description"
                rows={3}
                maxLength={2000}
                placeholder="Optional subcategory description"
              />
            </label>

            <SubmitButton pendingText="Adding Subcategory...">
              Add Subcategory
            </SubmitButton>
          </form>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CATEGORY LIST</span>
              <h2>{sectionTitle}</h2>
              <p>
                প্রতিটি Category এবং তার অধীনে থাকা Subcategory এখান থেকে পরিচালনা করুন।
              </p>
            </div>

            <span className="count-badge">
              {categories.length} Categories
            </span>
          </div>

          {categories.length === 0 ? (
            <div className="empty">
              এই বিভাগে এখনো কোনো Category তৈরি করা হয়নি।
            </div>
          ) : (
            <div className="category-list">
              {categories.map((category, index) => (
                <article
                  className="category-card"
                  key={category.id}
                >
                  <div className="category-heading">
                    <span className="category-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="category-info">
                      <strong>{category.name}</strong>
                      <small>/{category.slug}</small>
                    </div>

                    <span className="product-count">
                      {category._count.products} Products
                    </span>
                  </div>

                  {category.description && (
                    <p className="category-description">
                      {category.description}
                    </p>
                  )}

                  <div className="subcategory-section">
                    <div className="subcategory-heading">
                      <strong>Subcategories</strong>
                      <span>{category.subcategories.length}</span>
                    </div>

                    {category.subcategories.length === 0 ? (
                      <div className="empty">
                        এই Category-তে এখনো কোনো Subcategory নেই।
                      </div>
                    ) : (
                      <div className="subcategory-list">
                        {category.subcategories.map(
                          (subcategory, subIndex) => (
                            <article
                              className="subcategory-card"
                              key={subcategory.id}
                            >
                              <div className="subcategory-info">
                                <strong>
                                  {String(subIndex + 1).padStart(2, "0")} ·{" "}
                                  {subcategory.name}
                                </strong>
                                <small>/{subcategory.slug}</small>
                                <small>
                                  {subcategory._count.products} Products
                                </small>
                              </div>

                              <details className="edit-details">
                                <summary>Edit Subcategory</summary>

                                <form
                                  action={updateSubcategory}
                                  className="edit-form"
                                >
                                  <input
                                    type="hidden"
                                    name="scope"
                                    value={scope}
                                  />

                                  <input
                                    type="hidden"
                                    name="id"
                                    value={subcategory.id}
                                  />

                                  <label>
                                    Subcategory Name
                                    <input
                                      name="name"
                                      required
                                      maxLength={100}
                                      defaultValue={subcategory.name}
                                    />
                                  </label>

                                  <label>
                                    URL Slug
                                    <input
                                      name="slug"
                                      required
                                      maxLength={100}
                                      defaultValue={subcategory.slug}
                                    />
                                  </label>

                                  <label className="full">
                                    Description
                                    <textarea
                                      name="description"
                                      rows={3}
                                      maxLength={2000}
                                      defaultValue={
                                        subcategory.description || ""
                                      }
                                    />
                                  </label>

                                  <SubmitButton pendingText="Saving Subcategory...">
                                    Save Subcategory
                                  </SubmitButton>
                                </form>
                              </details>
                            </article>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <details className="edit-details">
                    <summary>Edit Category</summary>

                    <form
                      action={updateCategory}
                      className="edit-form"
                    >
                      <input
                        type="hidden"
                        name="scope"
                        value={scope}
                      />

                      <input
                        type="hidden"
                        name="id"
                        value={category.id}
                      />

                      <label>
                        Category Name
                        <input
                          name="name"
                          required
                          maxLength={100}
                          defaultValue={category.name}
                        />
                      </label>

                      <label>
                        URL Slug
                        <input
                          name="slug"
                          required
                          maxLength={100}
                          defaultValue={category.slug}
                        />
                      </label>

                      <label className="full">
                        Description
                        <textarea
                          name="description"
                          rows={3}
                          maxLength={2000}
                          defaultValue={category.description || ""}
                        />
                      </label>

                      <SubmitButton pendingText="Saving Category...">
                        Save Category
                      </SubmitButton>
                    </form>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>

        <CategoryOrderManager
          scope={scope}
          categories={orderCategories}
          saveOrderAction={saveCategoryOrder}
        />

        <WeeklyOfferCategoryManager
          error={params.weeklyError}
          success={params.weeklySuccess}
        />

        <p className="footnote">
          Category-এর নাম, Slug এবং Display Order পরিবর্তন করলে
          সংশ্লিষ্ট Product-এর রেকর্ড অক্ষত থাকবে।
        </p>
      </main>

      <style>{`
        .categories-page {
          width: 100%;
          max-width: 1050px;
          margin: auto;
          padding: 0 0 25px;
          color: var(--text);
          min-width: 0;
        }

        .categories-page * {
          box-sizing: border-box;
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
            radial-gradient(
              circle at 90% 0%,
              rgba(56,223,245,.13),
              transparent 38%
            ),
            var(--surface-card);
        }

        .eyebrow {
          color: var(--cyan);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
          line-height: 1.7;
        }

        .categories-page h1 {
          margin: 10px 0;
          font-size: clamp(23px,5vw,30px);
          line-height: 1.3;
          overflow-wrap: anywhere;
        }

        .categories-page h1 span {
          color: var(--cyan);
        }

        .categories-page h2 {
          margin: 8px 0;
          font-size: 18px;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }

        .hero > p,
        .section-heading p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.9;
          overflow-wrap: anywhere;
        }

        .scope-switch {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 18px;
        }

        .scope-switch a {
          display: inline-flex;
          min-height: 40px;
          align-items: center;
          justify-content: center;
          padding: 9px 15px;
          border: 1px solid var(--border, rgba(128,160,180,.35));
          border-radius: 10px;
          background: var(--surface-strong);
          color: var(--muted);
          text-decoration: none;
          font-size: 11px;
          font-weight: 800;
        }

        .scope-switch a.scope-active {
          border-color: var(--cyan);
          background: rgba(56,223,245,.12);
          color: var(--cyan);
          box-shadow: 0 0 18px rgba(56,223,245,.08);
        }

        .overview {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 10px;
          margin-top: 20px;
        }

        .overview > div {
          min-width: 0;
          display: grid;
          gap: 6px;
          padding: 13px;
          border: 1px solid rgba(128,160,180,.24);
          border-radius: 11px;
          background: var(--surface-strong);
        }

        .overview strong {
          color: var(--cyan);
          font-size: 21px;
        }

        .overview small {
          color: var(--muted);
          font-size: 10px;
          line-height: 1.5;
        }

        .scope-caption {
          margin: 13px 0 0;
          color: var(--muted);
          font-size: 10px;
        }

        .scope-caption strong {
          color: var(--cyan);
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .section-heading > div {
          min-width: 0;
        }

        .count-badge {
          flex-shrink: 0;
          padding: 7px 10px;
          border-radius: 20px;
          background: var(--surface-strong);
          color: var(--cyan);
          border: 1px solid rgba(128,160,180,.25);
          font-size: 10px;
          white-space: nowrap;
        }

        .category-form,
        .edit-form {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 13px;
          margin-top: 15px;
        }

        .categories-page label {
          min-width: 0;
          display: grid;
          gap: 7px;
          color: var(--text);
          font-size: 11px;
          font-weight: 650;
          line-height: 1.6;
        }

        .categories-page input,
        .categories-page textarea,
        .categories-page select {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          min-height: 44px;
          padding: 11px;
          border: 1px solid rgba(128,160,180,.38);
          border-radius: 9px;
          outline: none;
          background: var(--surface-strong);
          color: var(--text);
          font: inherit;
          font-size: 12px;
        }

        .categories-page input:focus,
        .categories-page textarea:focus,
        .categories-page select:focus {
          border-color: var(--cyan);
          box-shadow: 0 0 0 2px rgba(56,223,245,.12);
        }

        .categories-page textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .full {
          grid-column: 1/-1;
        }

        .categories-page button {
          min-height: 42px;
          max-width: 100%;
          padding: 9px 14px;
          border-radius: 9px;
          font: inherit;
          font-size: 10px;
          font-weight: 850;
          line-height: 1.5;
          cursor: pointer;
        }

        .primary-button {
          align-self: end;
          border: 0;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
        }

        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.7;
        }

        .error {
          border: 1px solid #b65d6d;
          background: rgba(182,93,109,.12);
          color: #d97888;
        }

        .success {
          border: 1px solid #329879;
          background: rgba(50,152,121,.12);
          color: #38b88f;
        }

        .empty {
          padding: 17px;
          margin-top: 15px;
          border: 1px dashed rgba(128,160,180,.4);
          border-radius: 12px;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          text-align: center;
        }

        .category-list {
          display: grid;
          gap: 12px;
          margin-top: 16px;
        }

        .category-card {
          min-width: 0;
          padding: 15px;
          border: 1px solid rgba(128,160,180,.27);
          border-radius: 13px;
          background: var(--surface-strong);
        }

        .category-heading {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .category-number {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 10px;
          background: rgba(56,223,245,.09);
          color: var(--cyan);
          font-size: 12px;
          font-weight: 900;
        }

        .category-info {
          flex: 1;
          min-width: 0;
          display: grid;
          gap: 5px;
        }

        .category-info strong {
          color: var(--text);
          font-size: 13px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .category-info small {
          color: var(--muted);
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        .product-count {
          flex-shrink: 0;
          padding: 6px 8px;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 8px;
          color: var(--cyan);
          font-size: 9px;
          white-space: nowrap;
        }

        .category-description {
          margin: 12px 0;
          color: var(--muted);
          font-size: 10px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .subcategory-section {
          margin-top: 16px;
          padding: 13px;
          border: 1px solid rgba(56,223,245,.2);
          border-radius: 11px;
          background: var(--surface);
        }

        .subcategory-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 11px;
          color: var(--cyan);
          font-size: 12px;
        }

        .subcategory-heading span {
          padding: 4px 9px;
          border-radius: 20px;
          background: var(--surface-strong);
          font-size: 10px;
        }

        .subcategory-list {
          display: grid;
          gap: 9px;
        }

        .subcategory-card {
          padding: 11px;
          border: 1px solid rgba(128,160,180,.25);
          border-radius: 9px;
          background: var(--surface-strong);
        }

        .subcategory-info {
          display: grid;
          gap: 5px;
          font-size: 11px;
        }

        .subcategory-info small {
          color: var(--muted);
          font-size: 9px;
        }

        .edit-details {
          margin-top: 13px;
          border: 1px solid rgba(128,160,180,.3);
          border-radius: 9px;
          background: var(--surface);
        }

        .edit-details summary {
          padding: 11px 12px;
          color: var(--cyan);
          font-size: 10px;
          font-weight: 850;
          line-height: 1.5;
          cursor: pointer;
        }

        .edit-form {
          padding: 0 12px 13px;
        }

        .footnote {
          padding: 12px 3px;
          color: var(--muted);
          font-size: 10px;
          line-height: 1.8;
        }

        @media(max-width:600px) {
          .hero,
          .panel {
            padding: 16px;
          }

          .category-form,
          .edit-form {
            grid-template-columns: minmax(0,1fr);
          }

          .full {
            grid-column: auto;
          }

          .section-heading {
            align-items: flex-start;
          }
        }

        @media(max-width:380px) {
          .hero,
          .panel {
            padding: 13px;
          }

          .category-card {
            padding: 12px;
          }

          .category-heading {
            flex-wrap: wrap;
          }

          .product-count {
            margin-left: 49px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
