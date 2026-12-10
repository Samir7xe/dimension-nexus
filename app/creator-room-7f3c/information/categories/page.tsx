
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/categories";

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
  revalidatePath("/");
}

async function createCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slugInput = readText(formData, "slug");
  const displayOrder = readText(formData, "displayOrder");
  const slug = makeSlug(slugInput || name);

  if (
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  try {
    await prisma.category.create({
      data: {
        name,
        slug,
        description: description || null,
        displayOrder: Number(displayOrder || 0),
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  refreshPages();
  redirect(`${PAGE_PATH}?success=category-created`);
}

async function updateCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = readText(formData, "id");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slugInput = readText(formData, "slug");
  const displayOrder = readText(formData, "displayOrder");
  const slug = makeSlug(slugInput || name);

  if (
    !id ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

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
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  refreshPages();
  redirect(`${PAGE_PATH}?success=category-updated`);
}

async function toggleCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = readText(formData, "id");

  const category = await prisma.category.findUnique({
    where: { id },
    select: { isVisible: true },
  });

  if (!category) redirect(`${PAGE_PATH}?error=notfound`);

  await prisma.category.update({
    where: { id },
    data: { isVisible: !category.isVisible },
  });

  refreshPages();
  redirect(`${PAGE_PATH}?success=visibility`);
}

async function deleteCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = readText(formData, "id");
  const confirmation = readText(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${PAGE_PATH}?error=confirmation`);
  }

  try {
    await prisma.category.delete({
      where: { id },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=delete`);
  }

  refreshPages();
  redirect(`${PAGE_PATH}?success=category-deleted`);
}

async function createSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const categoryId = readText(formData, "categoryId");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slugInput = readText(formData, "slug");
  const displayOrder = readText(formData, "displayOrder");
  const slug = makeSlug(slugInput || name);

  if (
    !categoryId ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) redirect(`${PAGE_PATH}?error=notfound`);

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
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  refreshPages();
  redirect(`${PAGE_PATH}?success=subcategory-created`);
}

async function updateSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = readText(formData, "id");
  const name = readText(formData, "name");
  const description = readText(formData, "description");
  const slugInput = readText(formData, "slug");
  const displayOrder = readText(formData, "displayOrder");
  const slug = makeSlug(slugInput || name);

  if (
    !id ||
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !slug ||
    !validOrder(displayOrder)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  try {
    await prisma.subcategory.update({
      where: { id },
      data: {
        name,
        slug,
        description: description || null,
        displayOrder: Number(displayOrder || 0),
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  refreshPages();
  redirect(`${PAGE_PATH}?success=subcategory-updated`);
}

async function toggleSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = readText(formData, "id");

  const subcategory = await prisma.subcategory.findUnique({
    where: { id },
    select: { isVisible: true },
  });

  if (!subcategory) redirect(`${PAGE_PATH}?error=notfound`);

  await prisma.subcategory.update({
    where: { id },
    data: { isVisible: !subcategory.isVisible },
  });

  refreshPages();
  redirect(`${PAGE_PATH}?success=visibility`);
}

async function deleteSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = readText(formData, "id");
  const confirmation = readText(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${PAGE_PATH}?error=confirmation`);
  }

  try {
    await prisma.subcategory.delete({
      where: { id },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=delete`);
  }

  refreshPages();
  redirect(`${PAGE_PATH}?success=subcategory-deleted`);
}

const errorMessages: Record<string, string> = {
  invalid: "সব তথ্য সঠিকভাবে পূরণ করুন।",
  duplicate: "এই Slug একই Category-এর মধ্যে আগে থেকেই রয়েছে।",
  notfound: "নির্বাচিত Category অথবা Subcategory পাওয়া যায়নি।",
  confirmation: "মুছে ফেলার আগে DELETE লিখে নিশ্চিত করুন।",
  delete: "মুছে ফেলা যায়নি। সংশ্লিষ্ট তথ্যের সম্পর্ক পরীক্ষা করুন।",
};

const successMessages: Record<string, string> = {
  "category-created": "নতুন Category তৈরি হয়েছে।",
  "category-updated": "Category আপডেট হয়েছে।",
  "category-deleted": "Category মুছে ফেলা হয়েছে।",
  "subcategory-created": "নতুন Subcategory তৈরি হয়েছে।",
  "subcategory-updated": "Subcategory আপডেট হয়েছে।",
  "subcategory-deleted": "Subcategory মুছে ফেলা হয়েছে।",
  visibility: "Visibility পরিবর্তন সংরক্ষিত হয়েছে।",
};

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const [categories, params] = await Promise.all([
    prisma.category.findMany({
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
    }),
    searchParams,
  ]);

  const totalSubcategories = categories.reduce(
    (sum, category) => sum + category.subcategories.length,
    0
  );

  const visibleCategories = categories.filter(
    (category) => category.isVisible
  ).length;

  const totalProducts = categories.reduce(
    (sum, category) => sum + category._count.products,
    0
  );

  return (
    <AdminShell
      activeGroup="information"
      title="Categories & Subcategories"
      description="Organize website products into structured categories."
    >
      <main className="categories-page">
        <section className="hero">
          <span className="eyebrow">INFORMATION / CATALOG ORGANIZATION</span>
          <h1>Categories <span>&</span> Subcategories</h1>
          <p>
            Website-এর Product-গুলোকে সুন্দরভাবে সাজাতে Category,
            Subcategory, Display Order এবং Visibility পরিচালনা করুন।
          </p>

          <div className="stats">
            <div>
              <strong>{categories.length}</strong>
              <small>Total Categories</small>
            </div>
            <div>
              <strong>{totalSubcategories}</strong>
              <small>Subcategories</small>
            </div>
            <div>
              <strong>{visibleCategories}</strong>
              <small>Visible Categories</small>
            </div>
            <div>
              <strong>{totalProducts}</strong>
              <small>Linked Products</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errorMessages[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] || "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">CREATE CATEGORY</span>
          <h2>New Product Category</h2>

          <form action={createCategory} className="form-grid">
            <label>
              Category Name
              <input
                name="name"
                required
                maxLength={100}
                placeholder="Android Applications"
              />
            </label>

            <label>
              URL Slug (Optional)
              <input
                name="slug"
                maxLength={100}
                placeholder="android-applications"
              />
            </label>

            <label className="full">
              Description
              <textarea
                name="description"
                maxLength={2000}
                rows={3}
                placeholder="Describe this category..."
              />
            </label>

            <label>
              Display Order
              <input
                name="displayOrder"
                type="number"
                min="0"
                max="100000"
                defaultValue="0"
              />
            </label>

            <button className="primary-button" type="submit">
              Create Category
            </button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">CREATE SUBCATEGORY</span>
          <h2>Add a Subcategory</h2>

          {categories.length === 0 ? (
            <div className="empty">
              Subcategory তৈরির আগে একটি Category তৈরি করুন।
            </div>
          ) : (
            <form action={createSubcategory} className="form-grid">
              <label>
                Parent Category
                <select name="categoryId" required defaultValue="">
                  <option value="" disabled>Select Category</option>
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
                  placeholder="Photo Editing Apps"
                />
              </label>

              <label>
                URL Slug (Optional)
                <input
                  name="slug"
                  maxLength={100}
                  placeholder="photo-editing-apps"
                />
              </label>

              <label>
                Display Order
                <input
                  name="displayOrder"
                  type="number"
                  min="0"
                  max="100000"
                  defaultValue="0"
                />
              </label>

              <label className="full">
                Description
                <textarea
                  name="description"
                  maxLength={2000}
                  rows={3}
                  placeholder="Describe this subcategory..."
                />
              </label>

              <button className="primary-button" type="submit">
                Create Subcategory
              </button>
            </form>
          )}
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CATEGORY DIRECTORY</span>
              <h2>Manage Existing Categories</h2>
              <p>প্রতিটি Category ও তার Subcategory আলাদাভাবে পরিচালনা করুন।</p>
            </div>
            <span className="count-badge">{categories.length} Total</span>
          </div>

          {categories.length === 0 ? (
            <div className="empty">
              এখনো কোনো Category তৈরি হয়নি।
            </div>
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
                      <input type="hidden" name="id" value={category.id} />
                      <button className="secondary-button" type="submit">
                        {category.isVisible ? "Hide Category" : "Show Category"}
                      </button>
                    </form>

                    <details className="edit-details">
                      <summary>Edit Category</summary>
                      <form action={updateCategory} className="edit-form">
                        <input type="hidden" name="id" value={category.id} />

                        <label>
                          Category Name
                          <input name="name" required maxLength={100} defaultValue={category.name} />
                        </label>

                        <label>
                          URL Slug
                          <input name="slug" required maxLength={100} defaultValue={category.slug} />
                        </label>

                        <label>
                          Description
                          <textarea name="description" rows={3} maxLength={2000} defaultValue={category.description || ""} />
                        </label>

                        <label>
                          Display Order
                          <input name="displayOrder" type="number" min="0" max="100000" defaultValue={category.displayOrder} />
                        </label>

                        <button className="primary-button" type="submit">
                          Save Category
                        </button>
                      </form>
                    </details>

                    <details className="danger-details">
                      <summary>Delete Category</summary>
                      <p>
                        Category মুছলে তার Subcategory-গুলোও মুছে যাবে।
                        সংশ্লিষ্ট Product-এর Category সম্পর্ক সরিয়ে দেওয়া হবে।
                      </p>
                      <form action={deleteCategory} className="delete-form">
                        <input type="hidden" name="id" value={category.id} />
                        <label>
                          নিশ্চিত করতে DELETE লিখুন
                          <input name="confirmation" required pattern="DELETE" placeholder="DELETE" />
                        </label>
                        <button className="danger-button" type="submit">
                          Confirm Delete
                        </button>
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
                              <small>
                                {subcategory._count.products} Products · Order {subcategory.displayOrder}
                              </small>
                              {subcategory.description && (
                                <small>{subcategory.description}</small>
                              )}
                            </div>

                            <div className="subcategory-actions">
                              <span className={`status ${subcategory.isVisible ? "visible" : "hidden"}`}>
                                {subcategory.isVisible ? "Visible" : "Hidden"}
                              </span>

                              <form action={toggleSubcategory}>
                                <input type="hidden" name="id" value={subcategory.id} />
                                <button className="secondary-button" type="submit">
                                  {subcategory.isVisible ? "Hide" : "Show"}
                                </button>
                              </form>
                            </div>

                            <details className="edit-details wide">
                              <summary>Edit Subcategory</summary>
                              <form action={updateSubcategory} className="edit-form">
                                <input type="hidden" name="id" value={subcategory.id} />

                                <label>
                                  Subcategory Name
                                  <input name="name" required maxLength={100} defaultValue={subcategory.name} />
                                </label>

                                <label>
                                  URL Slug
                                  <input name="slug" required maxLength={100} defaultValue={subcategory.slug} />
                                </label>

                                <label>
                                  Description
                                  <textarea name="description" rows={3} maxLength={2000} defaultValue={subcategory.description || ""} />
                                </label>

                                <label>
                                  Display Order
                                  <input name="displayOrder" type="number" min="0" max="100000" defaultValue={subcategory.displayOrder} />
                                </label>

                                <button className="primary-button" type="submit">
                                  Save Subcategory
                                </button>
                              </form>
                            </details>

                            <details className="danger-details wide">
                              <summary>Delete Subcategory</summary>
                              <p>
                                এই Subcategory মুছে দিলে সংশ্লিষ্ট Product-এর
                                Subcategory সম্পর্ক সরিয়ে দেওয়া হবে।
                              </p>
                              <form action={deleteSubcategory} className="delete-form">
                                <input type="hidden" name="id" value={subcategory.id} />
                                <label>
                                  নিশ্চিত করতে DELETE লিখুন
                                  <input name="confirmation" required pattern="DELETE" placeholder="DELETE" />
                                </label>
                                <button className="danger-button" type="submit">
                                  Confirm Delete
                                </button>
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
          Category ও Subcategory মুছে ফেললে সংশ্লিষ্ট Product-এর
          Category সম্পর্ক Database থেকে সরানো হবে; Product নিজে মুছে যাবে না।
          Display Order অনুযায়ী তালিকা সাজানো হয়।
        </p>
      </main>

      <style>{`
        .categories-page{max-width:1050px;margin:auto;padding-bottom:25px;color:#eaf4ff}
        .hero,.panel{padding:21px;margin-bottom:18px;border:1px solid #263e57;border-radius:17px;background:#0d1c30}
        .hero{background:radial-gradient(circle at 90% 0%,#123b4a 0,transparent 36%),linear-gradient(125deg,#102943,#0b182b)}
        .eyebrow{color:#22d3ee;font-size:9px;font-weight:850;letter-spacing:1.4px}
        h1{margin:10px 0;font-size:clamp(23px,5vw,30px)}
        h1 span{color:#22d3ee}
        h2{margin:8px 0 13px;font-size:19px}
        .hero p,.section-heading p{color:#91a8c2;font-size:12px;line-height:1.8}
        .stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:20px}
        .stats div{display:grid;gap:5px;padding:13px;border:1px solid #2a465f;border-radius:11px;background:#09182a}
        .stats strong{color:#22d3ee;font-size:21px}
        .stats small{color:#91a8c2;font-size:9px}
        .form-grid,.edit-form,.delete-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-top:15px}
        label{display:grid;gap:7px;color:#b9cadd;font-size:11px;font-weight:650}
        input,select,textarea{box-sizing:border-box;width:100%;min-height:42px;padding:11px;border:1px solid #304761;border-radius:9px;outline:none;background:#081629;color:#edf5ff;font:inherit;font-size:12px}
        input:focus,select:focus,textarea:focus{border-color:#22d3ee}
        textarea{resize:vertical;line-height:1.6}
        .full{grid-column:1/-1}
        button{min-height:41px;padding:0 13px;border-radius:9px;font:inherit;font-size:10px;font-weight:850;cursor:pointer}
        .primary-button{align-self:end;border:0;background:linear-gradient(110deg,#70e8dc,#75a8ff);color:#061526}
        .secondary-button{border:1px solid #35516d;background:#132b44;color:#b9d6ef}
        .danger-button{border:1px solid #8c4554;background:#4b1e2a;color:#ffb3bd}
        .notice{padding:13px;margin-bottom:15px;border-radius:10px;font-size:12px;line-height:1.6}
        .error{border:1px solid #8c4554;background:#4b1e2a;color:#ffb3bd}
        .success{border:1px solid #286b5b;background:#10372f;color:#8af0c9}
        .empty{padding:17px;border:1px dashed #38516a;border-radius:12px;color:#91a8c2;font-size:12px;text-align:center}
        .section-heading{display:flex;justify-content:space-between;align-items:center;gap:12px}
        .count-badge{padding:7px 10px;border-radius:20px;background:#123448;color:#8be7f4;font-size:10px;white-space:nowrap}
        .category-list{display:grid;gap:15px;margin-top:16px}
        .category-card{padding:16px;border:1px solid #29445d;border-radius:14px;background:#09182a}
        .category-heading{display:flex;align-items:center;gap:11px}
        .category-icon{display:grid;place-items:center;width:40px;height:40px;flex-shrink:0;border:1px solid #286176;border-radius:12px;background:#103448;color:#70e2dc;font-size:17px;font-weight:900}
        .category-title{flex:1;min-width:0}
        .category-title h3{margin:0 0 5px;font-size:14px;overflow-wrap:anywhere}
        .category-title p{margin:0;color:#83a0b9;font-size:10px;overflow-wrap:anywhere}
        .status{padding:6px 9px;border-radius:20px;font-size:9px;white-space:nowrap}
        .visible{background:#10372f;color:#8af0c9}
        .hidden{background:#493b20;color:#f4d58a}
        .description{color:#a4b9ce;font-size:11px;line-height:1.7}
        .category-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:13px}
        .category-meta span{padding:7px 9px;border:1px solid #29445d;border-radius:8px;background:#0d2035;color:#a9c2d8;font-size:9px}
        .actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:14px}
        .actions form{margin:0}
        .edit-details,.danger-details{border:1px solid #29445d;border-radius:9px;background:#0d2035}
        .edit-details summary,.danger-details summary{padding:11px 12px;color:#8be7f4;font-size:10px;font-weight:850;cursor:pointer}
        .danger-details{border-color:#70404c;background:#281b29}
        .danger-details summary{color:#ffabb8}
        .edit-form,.delete-form{padding:0 12px 13px}
        .danger-details>p{padding:0 12px;color:#c99ba5;font-size:10px;line-height:1.7}
        .delete-form{grid-template-columns:1fr}
        .subcategory-area{margin-top:17px;padding:13px;border-left:2px solid #22d3ee;border-radius:0 11px 11px 0;background:#071627}
        .subcategory-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:11px}
        .subcategory-heading strong{color:#79e0dc;font-size:11px}
        .subcategory-heading span{color:#9db7ca;font-size:10px}
        .empty-sub{color:#839db5;font-size:10px}
        .subcategory-list{display:grid;gap:10px}
        .subcategory-card{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:12px;border:1px solid #29445d;border-radius:10px;background:#0d2035}
        .subcategory-info{display:grid;gap:5px;min-width:0}
        .subcategory-info strong{font-size:12px;overflow-wrap:anywhere}
        .subcategory-info small{color:#91a8c2;font-size:9px;overflow-wrap:anywhere;line-height:1.5}
        .subcategory-actions{display:grid;justify-items:end;align-content:start;gap:8px}
        .wide{grid-column:1/-1}
        .footnote{padding:12px 3px;color:#8199b4;font-size:10px;line-height:1.7}
        @media(max-width:600px){
          .hero,.panel{padding:16px}
          .stats{grid-template-columns:repeat(2,minmax(0,1fr))}
          .form-grid{grid-template-columns:1fr}
          .full{grid-column:auto}
          .subcategory-card{grid-template-columns:1fr}
          .subcategory-actions{grid-template-columns:auto auto;justify-items:start;align-items:center}
          .section-heading{align-items:flex-start}
        }
      `}</style>
    </AdminShell>
  );
}
