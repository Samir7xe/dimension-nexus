import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import CategoryOrderManager from "./category-order-manager";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/categories";

type CategoryScope = "FASHION" | "APPLICATION_PRODUCT";

const PRODUCT_TYPES = [
  { value: "ANDROID_APK", title: "Android APK", description: "Android application APK downloads", icon: "▣" },
  { value: "PLAY_STORE_APP", title: "Play Store App", description: "Applications published on Google Play", icon: "◉" },
  { value: "WEBSITE", title: "Website", description: "Websites and online platforms", icon: "◎" },
  { value: "WEB_APP", title: "Web App", description: "Browser-based applications", icon: "⌘" },
  { value: "ONLINE_TOOL", title: "Online Tool", description: "Online utilities and tools", icon: "⚙" },
  { value: "DIGITAL_PRODUCT", title: "Digital Product", description: "Other digital products", icon: "◇" },
] as const;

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
  if (!session) redirect("/creator-room-7f3c");
}

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function makeSlug(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function validOrder(value: string) {
  const number = Number(value || 0);
  return Number.isInteger(number) && number >= 0 && number <= 100000;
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
  const displayOrder = readText(formData, "displayOrder");

  if (
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(pageUrl(scope, "error=invalid"));
  }

  try {
    await prisma.category.create({
      data: {
        name,
        slug,
        scope,
        description: description || null,
        displayOrder: Number(displayOrder || 0),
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
  const displayOrder = readText(formData, "displayOrder");

  if (
    !id ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(pageUrl(scope, "error=invalid"));
  }

  const existing = await prisma.category.findFirst({
    where: { id, scope },
    select: { id: true },
  });

  if (!existing) redirect(pageUrl(scope, "error=notfound"));

  try {
    await prisma.category.update({
      where: { id },
      data: {
        name,
        slug,
        description: description || null,
        displayOrder: Number(displayOrder || 0),
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=duplicate"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=category-updated"));
}

async function toggleCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const id = readText(formData, "id");

  const category = await prisma.category.findFirst({
    where: { id, scope },
    select: { id: true, isVisible: true },
  });

  if (!category) redirect(pageUrl(scope, "error=notfound"));

  await prisma.category.update({
    where: { id: category.id },
    data: { isVisible: !category.isVisible },
  });

  refreshPages();
  redirect(pageUrl(scope, "success=visibility"));
}

async function deleteCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const id = readText(formData, "id");
  const confirmation = readText(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(pageUrl(scope, "error=confirmation"));
  }

  const category = await prisma.category.findFirst({
    where: { id, scope },
    select: { id: true },
  });

  if (!category) redirect(pageUrl(scope, "error=notfound"));

  try {
    // Product records are preserved by the database relations.
    // Category and its Subcategories are deleted; Product relations become null.
    await prisma.category.delete({ where: { id: category.id } });
  } catch {
    redirect(pageUrl(scope, "error=delete"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=category-deleted"));
}

async function createSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const categoryId = readText(formData, "categoryId");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slug = makeSlug(readText(formData, "slug") || name);
  const displayOrder = readText(formData, "displayOrder");

  if (
    !categoryId ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(pageUrl(scope, "error=invalid"));
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, scope },
    select: { id: true },
  });

  if (!category) redirect(pageUrl(scope, "error=notfound"));

  try {
    await prisma.subcategory.create({
      data: {
        categoryId,
        name,
        slug,
        description: description || null,
        displayOrder: Number(displayOrder || 0),
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=duplicate"));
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
  const displayOrder = readText(formData, "displayOrder");

  if (
    !id ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(pageUrl(scope, "error=invalid"));
  }

  const subcategory = await prisma.subcategory.findFirst({
    where: { id, category: { scope } },
    select: { id: true },
  });

  if (!subcategory) redirect(pageUrl(scope, "error=notfound"));

  try {
    await prisma.subcategory.update({
      where: { id: subcategory.id },
      data: {
        name,
        slug,
        description: description || null,
        displayOrder: Number(displayOrder || 0),
      },
    });
  } catch {
    redirect(pageUrl(scope, "error=duplicate"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=subcategory-updated"));
}

async function toggleSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const id = readText(formData, "id");

  const subcategory = await prisma.subcategory.findFirst({
    where: { id, category: { scope } },
    select: { id: true, isVisible: true },
  });

  if (!subcategory) redirect(pageUrl(scope, "error=notfound"));

  await prisma.subcategory.update({
    where: { id: subcategory.id },
    data: { isVisible: !subcategory.isVisible },
  });

  refreshPages();
  redirect(pageUrl(scope, "success=visibility"));
}

async function deleteSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const scope = getScope(readText(formData, "scope"));
  const id = readText(formData, "id");
  const confirmation = readText(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(pageUrl(scope, "error=confirmation"));
  }

  const subcategory = await prisma.subcategory.findFirst({
    where: { id, category: { scope } },
    select: { id: true },
  });

  if (!subcategory) redirect(pageUrl(scope, "error=notfound"));

  try {
    await prisma.subcategory.delete({ where: { id: subcategory.id } });
  } catch {
    redirect(pageUrl(scope, "error=delete"));
  }

  refreshPages();
  redirect(pageUrl(scope, "success=subcategory-deleted"));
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
    subcategories?: unknown;
  };

  if (
    !Array.isArray(orderData.categoryIds) ||
    !orderData.categoryIds.every((id) => typeof id === "string") ||
    !Array.isArray(orderData.subcategories)
  ) {
    redirect(pageUrl(scope, "error=order"));
  }

  const currentCategories = await prisma.category.findMany({
    where: { scope },
    select: {
      id: true,
      subcategories: { select: { id: true } },
    },
  });

  const categoryIds = new Set(currentCategories.map((item) => item.id));
  const submittedCategoryIds = orderData.categoryIds as string[];

  if (
    submittedCategoryIds.length !== categoryIds.size ||
    new Set(submittedCategoryIds).size !== submittedCategoryIds.length ||
    submittedCategoryIds.some((id) => !categoryIds.has(id))
  ) {
    redirect(pageUrl(scope, "error=order"));
  }

  const subcategoryParent = new Map<string, string>();

  for (const category of currentCategories) {
    for (const subcategory of category.subcategories) {
      subcategoryParent.set(subcategory.id, category.id);
    }
  }

  const submittedSubcategories = orderData.subcategories as unknown[];

  if (submittedSubcategories.length !== currentCategories.length) {
    redirect(pageUrl(scope, "error=order"));
  }

  const subcategoryOrders = new Map<string, string[]>();

  for (const entry of submittedSubcategories) {
    if (
      !entry ||
      typeof entry !== "object" ||
      Array.isArray(entry)
    ) {
      redirect(pageUrl(scope, "error=order"));
    }

    const item = entry as {
      categoryId?: unknown;
      ids?: unknown;
    };

    if (
      typeof item.categoryId !== "string" ||
      !Array.isArray(item.ids) ||
      !item.ids.every((id) => typeof id === "string") ||
      subcategoryOrders.has(item.categoryId)
    ) {
      redirect(pageUrl(scope, "error=order"));
    }

    const expectedSubcategoryIds =
      currentCategories.find(
        (category) => category.id === item.categoryId
      )?.subcategories.map((subcategory) => subcategory.id);

    if (!expectedSubcategoryIds) {
      redirect(pageUrl(scope, "error=order"));
    }

    const submittedIds = item.ids as string[];

    if (
      submittedIds.length !== expectedSubcategoryIds.length ||
      new Set(submittedIds).size !== submittedIds.length ||
      submittedIds.some(
        (id) =>
          !expectedSubcategoryIds.includes(id) ||
          subcategoryParent.get(id) !== item.categoryId
      )
    ) {
      redirect(pageUrl(scope, "error=order"));
    }

    subcategoryOrders.set(item.categoryId, submittedIds);
  }

  if (
    currentCategories.some(
      (category) => !subcategoryOrders.has(category.id)
    )
  ) {
    redirect(pageUrl(scope, "error=order"));
  }

  await prisma.$transaction(async (tx) => {
    for (const [categoryIndex, categoryId] of submittedCategoryIds.entries()) {
      await tx.category.update({
        where: { id: categoryId },
        data: { displayOrder: categoryIndex },
      });

      const subcategoryIds = subcategoryOrders.get(categoryId) || [];

      for (const [subcategoryIndex, subcategoryId] of subcategoryIds.entries()) {
        await tx.subcategory.update({
          where: { id: subcategoryId },
          data: { displayOrder: subcategoryIndex },
        });
      }
    }
  });

  refreshPages();
  redirect(pageUrl(scope, "success=order-saved"));
}

const errorMessages: Record<string, string> = {
  invalid: "সব তথ্য সঠিকভাবে পূরণ করুন।",
  duplicate: "এই Slug একই Category-এর মধ্যে আগে থেকেই রয়েছে।",
  notfound: "নির্বাচিত Category অথবা Subcategory পাওয়া যায়নি।",
  confirmation: "মুছে ফেলার আগে DELETE লিখে নিশ্চিত করুন।",
  delete: "মুছে ফেলা যায়নি। সংশ্লিষ্ট তথ্যের সম্পর্ক পরীক্ষা করুন।",
  order: "Category Order সংরক্ষণ করা যায়নি। তালিকাটি আবার সাজিয়ে চেষ্টা করুন।",
};

const successMessages: Record<string, string> = {
  "category-created": "নতুন Category তৈরি হয়েছে।",
  "category-updated": "Category আপডেট হয়েছে।",
  "category-deleted": "Category মুছে ফেলা হয়েছে। Product রেকর্ড অক্ষত রয়েছে।",
  "subcategory-created": "নতুন Subcategory তৈরি হয়েছে।",
  "subcategory-updated": "Subcategory আপডেট হয়েছে।",
  "subcategory-deleted": "Subcategory মুছে ফেলা হয়েছে।",
  visibility: "Visibility পরিবর্তন সংরক্ষণ করা হয়েছে।",
  "order-saved": "Category এবং Subcategory-এর Display Order সংরক্ষণ করা হয়েছে।",
};

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    scope?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const scope = getScope(params.scope);

  const [categories, productTypeCounts] = await Promise.all([
    prisma.category.findMany({
      where: { scope },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      include: {
        _count: { select: { products: true } },
        subcategories: {
          orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
          include: { _count: { select: { products: true } } },
        },
      },
    }),
    prisma.product.groupBy({
      by: ["type"],
      _count: { _all: true },
    }),
  ]);

  const typeCountMap = new Map(
    productTypeCounts.map((item) => [item.type, item._count._all])
  );

  const totalSubcategories = categories.reduce(
    (sum, category) => sum + category.subcategories.length,
    0
  );

  const totalProducts = categories.reduce(
    (sum, category) => sum + category._count.products,
    0
  );

  const sectionTitle =
    scope === "FASHION" ? "Fashion Categories" : "Application Product Categories";

  return (
    <AdminShell
      activeGroup="information"
      title="Product Types & Categories"
      description="Manage Fashion and Application Product categories separately."
    >
      <main className="categories-page">
        <section className="hero">
          <span className="eyebrow">INFORMATION / CATALOG MANAGEMENT</span>
          <h1>Product Types <span>&</span> Categories</h1>
          <p>
            Fashion এবং Application Product-এর Category আলাদাভাবে পরিচালনা করুন।
            একটি বিভাগের Category অন্য বিভাগে প্রভাব ফেলবে না।
          </p>

          <div className="scope-switch" aria-label="Category department">
            <a
              href={`${PAGE_PATH}?scope=fashion`}
              className={scope === "FASHION" ? "scope-active" : ""}
              aria-current={scope === "FASHION" ? "page" : undefined}
            >
              Fashion
            </a>
            <a
              href={`${PAGE_PATH}?scope=application`}
              className={scope === "APPLICATION_PRODUCT" ? "scope-active" : ""}
              aria-current={scope === "APPLICATION_PRODUCT" ? "page" : undefined}
            >
              Application Product
            </a>
          </div>

          <div className="stats">
            <div><strong>06</strong><small>Fixed Product Types</small></div>
            <div><strong>{categories.length}</strong><small>Total Categories</small></div>
            <div><strong>{totalSubcategories}</strong><small>Subcategories</small></div>
            <div><strong>{totalProducts}</strong><small>Products in this scope</small></div>
          </div>
          <p className="scope-caption">বর্তমান বিভাগ: <strong>{sectionTitle}</strong></p>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errorMessages[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] || "পরিবর্তন সংরক্ষণ করা হয়েছে।"}
          </div>
        )}

        {scope === "APPLICATION_PRODUCT" && (
          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">PRODUCT TYPE DIRECTORY</span>
                <h2>Available Product Types</h2>
                <p>এই ছয়টি Product Type স্থায়ী। প্রতিটির Product সংখ্যা Database থেকে দেখানো হচ্ছে।</p>
              </div>
              <span className="count-badge">06 TYPES</span>
            </div>

            <div className="type-grid">
              {PRODUCT_TYPES.map((type) => (
                <article className="type-card" key={type.value}>
                  <div className="type-icon">{type.icon}</div>
                  <div className="type-content">
                    <h3>{type.title}</h3>
                    <p>{type.description}</p>
                    <span className="type-count">
                      {typeCountMap.get(type.value) ?? 0} Products
                    </span>
                  </div>
                  <span className="fixed-label">FIXED</span>
                </article>
              ))}
            </div>
            <p className="type-note">
              Product Type পরিবর্তন বা নতুন Type তৈরি করার অপশন এখানে নেই।
              প্রতিটি Product তার নির্ধারিত Publishing Workflow অনুযায়ী পরিচালিত হবে।
            </p>
          </section>
        )}

        <section className="panel">
          <span className="eyebrow">CREATE CATEGORY</span>
          <h2>New {scope === "FASHION" ? "Fashion" : "Application Product"} Category</h2>

          <form action={createCategory} className="form-grid">
            <input type="hidden" name="scope" value={scope} />
            <label>
              Category Name
              <input name="name" required maxLength={100} placeholder="Category name" />
            </label>

            <label>
              URL Slug (Optional)
              <input name="slug" maxLength={100} placeholder="category-name" />
            </label>

            <label className="full">
              Description
              <textarea name="description" maxLength={2000} rows={3} placeholder="Describe this category..." />
            </label>

            <label>
              Display Order
              <input name="displayOrder" type="number" min="0" max="100000" defaultValue="0" />
            </label>

            <button className="primary-button" type="submit">Create Category</button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">CREATE SUBCATEGORY</span>
          <h2>Add a Subcategory</h2>

          {categories.length === 0 ? (
            <div className="empty">Subcategory তৈরির আগে এই বিভাগে একটি Category তৈরি করুন।</div>
          ) : (
            <form action={createSubcategory} className="form-grid">
              <input type="hidden" name="scope" value={scope} />
              <label>
                Parent Category
                <select name="categoryId" required defaultValue="">
                  <option value="" disabled>Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>

              <label>
                Subcategory Name
                <input name="name" required maxLength={100} placeholder="Subcategory name" />
              </label>

              <label>
                URL Slug (Optional)
                <input name="slug" maxLength={100} placeholder="subcategory-name" />
              </label>

              <label>
                Display Order
                <input name="displayOrder" type="number" min="0" max="100000" defaultValue="0" />
              </label>

              <label className="full">
                Description
                <textarea name="description" maxLength={2000} rows={3} placeholder="Describe this subcategory..." />
              </label>

              <button className="primary-button" type="submit">Create Subcategory</button>
            </form>
          )}
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CATEGORY ORDER MANAGEMENT</span>
              <h2>Arrange Category Display Order</h2>
              <p>
                Drag & Drop করে Category এবং প্রতিটি Category-এর Subcategory সাজিয়ে
                Save Display Order চাপুন। এই বিভাগের Order আলাদাভাবে সংরক্ষিত হবে।
              </p>
            </div>
          </div>

          <CategoryOrderManager
            scope={scope}
            categories={categories.map((category) => ({
              id: category.id,
              name: category.name,
              displayOrder: category.displayOrder,
              subcategories: category.subcategories.map((subcategory) => ({
                id: subcategory.id,
                name: subcategory.name,
                displayOrder: subcategory.displayOrder,
              })),
            }))}
            saveOrderAction={saveCategoryOrder}
          />
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CATEGORY DIRECTORY</span>
              <h2>Manage Existing Categories</h2>
              <p>এই বিভাগের Category ও Subcategory আলাদাভাবে পরিচালনা করুন।</p>
            </div>
            <span className="count-badge">{categories.length} Total</span>
          </div>

          {categories.length === 0 ? (
            <div className="empty">এই বিভাগে এখনো কোনো Category তৈরি হয়নি।</div>
          ) : (
            <div className="category-list">
              {categories.map((category) => (
                <article className="category-card" key={category.id}>
                  <div className="category-heading">
                    <div className="category-icon">C</div>
                    <div className="category-title">
                      <h3>{category.name}</h3>
                      <p>/{category.slug}</p>
                    </div>
                    <span className={`status ${category.isVisible ? "visible" : "hidden"}`}>
                      {category.isVisible ? "Visible" : "Hidden"}
                    </span>
                  </div>

                  {category.description && (
                    <p className="description">{category.description}</p>
                  )}

                  <div className="category-meta">
                    <span>{category._count.products} Products</span>
                    <span>{category.subcategories.length} Subcategories</span>
                    <span>Order: {category.displayOrder}</span>
                  </div>

                  <div className="actions">
                    <form action={toggleCategory}>
                      <input type="hidden" name="scope" value={scope} />
                      <input type="hidden" name="id" value={category.id} />
                      <button className="secondary-button" type="submit">
                        {category.isVisible ? "Hide Category" : "Show Category"}
                      </button>
                    </form>

                    <details className="edit-details">
                      <summary>Edit Category</summary>
                      <form action={updateCategory} className="edit-form">
                        <input type="hidden" name="scope" value={scope} />
                        <input type="hidden" name="id" value={category.id} />
                        <label>Category Name
                          <input name="name" required maxLength={100} defaultValue={category.name} />
                        </label>
                        <label>URL Slug
                          <input name="slug" required maxLength={100} defaultValue={category.slug} />
                        </label>
                        <label>Description
                          <textarea name="description" rows={3} maxLength={2000} defaultValue={category.description || ""} />
                        </label>
                        <label>Display Order
                          <input name="displayOrder" type="number" min="0" max="100000" defaultValue={category.displayOrder} />
                        </label>
                        <button className="primary-button" type="submit">Save Category</button>
                      </form>
                    </details>

                    <details className="danger-details">
                      <summary>Delete Category</summary>
                      <p>
                        Category মুছে দিলে তার Subcategory-গুলোও মুছে যাবে।
                        সংশ্লিষ্ট Product রেকর্ড থাকবে; Category ও Subcategory
                        সম্পর্ক বিচ্ছিন্ন হবে।
                      </p>
                      <form action={deleteCategory} className="delete-form">
                        <input type="hidden" name="scope" value={scope} />
                        <input type="hidden" name="id" value={category.id} />
                        <label>নিশ্চিত করতে DELETE লিখুন
                          <input name="confirmation" required pattern="DELETE" placeholder="DELETE" />
                        </label>
                        <button className="danger-button" type="submit">Confirm Delete</button>
                      </form>
                    </details>
                  </div>

                  <div className="subcategory-area">
                    <div className="subcategory-heading">
                      <strong>Subcategories</strong>
                      <span>{category.subcategories.length}</span>
                    </div>

                    {category.subcategories.length === 0 ? (
                      <p className="empty-sub">এই Category-তে কোনো Subcategory নেই।</p>
                    ) : (
                      <div className="subcategory-list">
                        {category.subcategories.map((subcategory) => (
                          <div className="subcategory-card" key={subcategory.id}>
                            <div className="subcategory-info">
                              <strong>{subcategory.name}</strong>
                              <small>/{category.slug}/{subcategory.slug}</small>
                              <small>{subcategory._count.products} Products · Order {subcategory.displayOrder}</small>
                              {subcategory.description && <small>{subcategory.description}</small>}
                            </div>

                            <div className="subcategory-actions">
                              <span className={`status ${subcategory.isVisible ? "visible" : "hidden"}`}>
                                {subcategory.isVisible ? "Visible" : "Hidden"}
                              </span>
                              <form action={toggleSubcategory}>
                                <input type="hidden" name="scope" value={scope} />
                                <input type="hidden" name="id" value={subcategory.id} />
                                <button className="secondary-button" type="submit">
                                  {subcategory.isVisible ? "Hide" : "Show"}
                                </button>
                              </form>
                            </div>

                            <details className="edit-details wide">
                              <summary>Edit Subcategory</summary>
                              <form action={updateSubcategory} className="edit-form">
                                <input type="hidden" name="scope" value={scope} />
                                <input type="hidden" name="id" value={subcategory.id} />
                                <label>Subcategory Name
                                  <input name="name" required maxLength={100} defaultValue={subcategory.name} />
                                </label>
                                <label>URL Slug
                                  <input name="slug" required maxLength={100} defaultValue={subcategory.slug} />
                                </label>
                                <label>Description
                                  <textarea name="description" rows={3} maxLength={2000} defaultValue={subcategory.description || ""} />
                                </label>
                                <label>Display Order
                                  <input name="displayOrder" type="number" min="0" max="100000" defaultValue={subcategory.displayOrder} />
                                </label>
                                <button className="primary-button" type="submit">Save Subcategory</button>
                              </form>
                            </details>

                            <details className="danger-details wide">
                              <summary>Delete Subcategory</summary>
                              <p>
                                এই Subcategory মুছে দিলে সংশ্লিষ্ট Product-এর
                                Subcategory সম্পর্ক বিচ্ছিন্ন হবে; Product রেকর্ড থাকবে।
                              </p>
                              <form action={deleteSubcategory} className="delete-form">
                                <input type="hidden" name="scope" value={scope} />
                                <input type="hidden" name="id" value={subcategory.id} />
                                <label>নিশ্চিত করতে DELETE লিখুন
                                  <input name="confirmation" required pattern="DELETE" placeholder="DELETE" />
                                </label>
                                <button className="danger-button" type="submit">Confirm Delete</button>
                              </form>
                            </details>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="footnote">
          Fashion এবং Application Product-এর Category আলাদা Scope-এ সংরক্ষিত।
          Display Order অনুযায়ী তালিকা সাজানো হয়।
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
        .categories-page * { box-sizing: border-box; }
        .hero, .panel {
          min-width: 0;
          padding: 21px;
          margin-bottom: 18px;
          border: 1px solid var(--border, rgba(128,160,180,.28));
          border-radius: 17px;
          background: var(--surface-card);
        }
        .hero {
          background:
            radial-gradient(circle at 90% 0%, rgba(56,223,245,.13), transparent 38%),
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
        .categories-page h1 span { color: var(--cyan); }
        .categories-page h2 {
          margin: 8px 0 13px;
          font-size: 19px;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }
        .hero p, .section-heading p {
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
        .scope-caption {
          margin: 13px 0 0;
          color: var(--muted);
          font-size: 10px;
        }
        .scope-caption strong { color: var(--cyan); }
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
          border: 1px solid rgba(128,160,180,.24);
          border-radius: 11px;
          background: var(--surface-strong);
        }
        .stats strong { color: var(--cyan); font-size: 21px; }
        .stats small {
          color: var(--muted);
          font-size: 10px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .count-badge {
          padding: 7px 10px;
          border-radius: 20px;
          background: var(--surface-strong);
          color: var(--cyan);
          border: 1px solid rgba(128,160,180,.25);
          font-size: 10px;
          white-space: nowrap;
        }
        .type-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 11px;
          margin-top: 16px;
        }
        .type-card {
          min-width: 0;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px;
          border: 1px solid rgba(128,160,180,.25);
          border-radius: 12px;
          background: var(--surface-strong);
        }
        .type-icon {
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 11px;
          background: rgba(56,223,245,.09);
          color: var(--cyan);
          font-size: 18px;
        }
        .type-content { min-width: 0; flex: 1; }
        .type-content h3 {
          margin: 1px 0 5px;
          color: var(--text);
          font-size: 12px;
          line-height: 1.5;
        }
        .type-content p {
          margin: 0 0 9px;
          color: var(--muted);
          font-size: 10px;
          line-height: 1.6;
        }
        .type-count {
          display: inline-flex;
          padding: 5px 8px;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 7px;
          color: var(--cyan);
          font-size: 9px;
          font-weight: 800;
        }
        .fixed-label {
          flex-shrink: 0;
          padding: 5px 7px;
          border-radius: 6px;
          background: rgba(128,160,180,.12);
          color: var(--muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .5px;
        }
        .type-note, .footnote {
          color: var(--muted);
          font-size: 10px;
          line-height: 1.8;
        }
        .type-note { margin: 13px 0 0; }
        .form-grid, .edit-form, .delete-form {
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
        .categories-page select,
        .categories-page textarea {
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
        .categories-page select:focus,
        .categories-page textarea:focus {
          border-color: var(--cyan);
          box-shadow: 0 0 0 2px rgba(56,223,245,.12);
        }
        .categories-page textarea { resize: vertical; line-height: 1.7; }
        .full { grid-column: 1/-1; }
        .categories-page button {
          min-height: 42px;
          max-width: 100%;
          padding: 9px 13px;
          border-radius: 9px;
          font: inherit;
          font-size: 10px;
          font-weight: 850;
          line-height: 1.5;
          cursor: pointer;
          white-space: normal;
          overflow-wrap: anywhere;
        }
        .primary-button {
          align-self: end;
          border: 0;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
        }
        .secondary-button {
          border: 1px solid rgba(128,160,180,.4);
          background: var(--surface);
          color: var(--text);
        }
        .danger-button {
          border: 1px solid #a94e60;
          background: rgba(169,78,96,.13);
          color: #e28a98;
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
          border: 1px dashed rgba(128,160,180,.4);
          border-radius: 12px;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.8;
          text-align: center;
        }
        .category-list { display: grid; gap: 15px; margin-top: 16px; }
        .category-card {
          min-width: 0;
          padding: 16px;
          border: 1px solid rgba(128,160,180,.27);
          border-radius: 14px;
          background: var(--surface-strong);
        }
        .category-heading {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }
        .category-icon {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 12px;
          background: rgba(56,223,245,.09);
          color: var(--cyan);
          font-size: 17px;
          font-weight: 900;
        }
        .category-title { flex: 1; min-width: 0; }
        .category-title h3 {
          margin: 0 0 5px;
          font-size: 14px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        .category-title p {
          margin: 0;
          color: var(--muted);
          font-size: 10px;
          overflow-wrap: anywhere;
        }
        .status {
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          white-space: nowrap;
        }
        .visible { background: rgba(39,160,117,.14); color: #39b98e; }
        .hidden { background: rgba(190,148,53,.14); color: #c49b46; }
        .description {
          color: var(--muted);
          font-size: 11px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }
        .category-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 13px;
        }
        .category-meta span {
          padding: 7px 9px;
          border: 1px solid rgba(128,160,180,.25);
          border-radius: 8px;
          background: var(--surface);
          color: var(--muted);
          font-size: 9px;
          line-height: 1.5;
        }
        .actions {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          gap: 9px;
          margin-top: 14px;
        }
        .actions form { margin: 0; }
        .edit-details, .danger-details {
          min-width: 0;
          border: 1px solid rgba(128,160,180,.3);
          border-radius: 9px;
          background: var(--surface);
        }
        .edit-details summary, .danger-details summary {
          padding: 11px 12px;
          color: var(--cyan);
          font-size: 10px;
          font-weight: 850;
          line-height: 1.5;
          cursor: pointer;
        }
        .danger-details { border-color: rgba(190,90,105,.45); }
        .danger-details summary { color: #d97888; }
        .edit-form, .delete-form { padding: 0 12px 13px; }
        .danger-details > p {
          padding: 0 12px;
          color: var(--muted);
          font-size: 10px;
          line-height: 1.8;
        }
        .delete-form { grid-template-columns: 1fr; }
        .subcategory-area {
          min-width: 0;
          margin-top: 17px;
          padding: 13px;
          border-left: 2px solid var(--cyan);
          border-radius: 0 11px 11px 0;
          background: var(--surface);
        }
        .subcategory-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 11px;
        }
        .subcategory-heading strong { color: var(--cyan); font-size: 11px; }
        .subcategory-heading span { color: var(--muted); font-size: 10px; }
        .empty-sub { color: var(--muted); font-size: 10px; line-height: 1.7; }
        .subcategory-list { display: grid; gap: 10px; }
        .subcategory-card {
          min-width: 0;
          display: grid;
          grid-template-columns: minmax(0,1fr) auto;
          gap: 10px;
          padding: 12px;
          border: 1px solid rgba(128,160,180,.25);
          border-radius: 10px;
          background: var(--surface-strong);
        }
        .subcategory-info { display: grid; gap: 6px; min-width: 0; }
        .subcategory-info strong { font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
        .subcategory-info small {
          color: var(--muted);
          font-size: 9px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }
        .subcategory-actions {
          display: grid;
          justify-items: end;
          align-content: start;
          gap: 8px;
        }
        .wide { grid-column: 1/-1; }
        .footnote { padding: 12px 3px; }
        @media(max-width:600px) {
          .hero, .panel { padding: 16px; }
          .stats { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .form-grid, .edit-form { grid-template-columns: minmax(0,1fr); }
          .full { grid-column: auto; }
          .type-grid { grid-template-columns: minmax(0,1fr); }
          .subcategory-card { grid-template-columns: minmax(0,1fr); }
          .subcategory-actions {
            display: flex;
            flex-wrap: wrap;
            justify-items: start;
            align-items: center;
          }
          .section-heading { align-items: flex-start; }
        }
        @media(max-width:360px) {
          .hero, .panel { padding: 13px; }
          .category-card { padding: 12px; }
          .category-heading { flex-wrap: wrap; }
          .category-heading .status { margin-left: 50px; }
          .actions { display: grid; grid-template-columns: minmax(0,1fr); }
          .actions > * { max-width: 100%; }
        }
      `}</style>
    </AdminShell>
  );
}
