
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

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function validSlug(value: string) {
  return value.length <= 140 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function validOrder(value: string) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100000;
}

async function createCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const name = field(formData, "name");
  const slug = field(formData, "slug").toLowerCase();
  const description = field(formData, "description");
  const order = field(formData, "displayOrder");

  if (!name || name.length > 100 || !validSlug(slug) || !validOrder(order)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description`);
  }

  const duplicate = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (duplicate) redirect(`${PAGE_PATH}?error=duplicate`);

  await prisma.category.create({
    data: {
      name,
      slug,
      description: description || null,
      displayOrder: Number(order),
    },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=created`);
}

async function updateCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = field(formData, "id");
  const name = field(formData, "name");
  const slug = field(formData, "slug").toLowerCase();
  const description = field(formData, "description");
  const order = field(formData, "displayOrder");
  const isVisible = field(formData, "isVisible") === "true";

  if (!id || !name || name.length > 100 || !validSlug(slug) || !validOrder(order)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description`);
  }

  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) redirect(`${PAGE_PATH}?error=notfound`);

  const duplicate = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (duplicate && duplicate.id !== id) {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  await prisma.category.update({
    where: { id },
    data: {
      name,
      slug,
      description: description || null,
      displayOrder: Number(order),
      isVisible,
    },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = field(formData, "id");
  const confirmation = field(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${PAGE_PATH}?error=confirmation`);
  }

  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: { select: { products: true, subcategories: true } },
    },
  });

  if (!category) redirect(`${PAGE_PATH}?error=notfound`);

  if (category._count.products > 0 || category._count.subcategories > 0) {
    redirect(`${PAGE_PATH}?error=notempty`);
  }

  await prisma.category.delete({ where: { id } });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=deleted`);
}

async function createSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const name = field(formData, "name");
  const slug = field(formData, "slug").toLowerCase();
  const description = field(formData, "description");
  const categoryId = field(formData, "categoryId");
  const order = field(formData, "displayOrder");

  if (!name || name.length > 100 || !validSlug(slug) || !categoryId || !validOrder(order)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description`);
  }

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) redirect(`${PAGE_PATH}?error=notfound`);

  const duplicate = await prisma.subcategory.findUnique({
    where: { categoryId_slug: { categoryId, slug } },
    select: { id: true },
  });

  if (duplicate) redirect(`${PAGE_PATH}?error=duplicate`);

  await prisma.subcategory.create({
    data: {
      name,
      slug,
      description: description || null,
      categoryId,
      displayOrder: Number(order),
    },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subcreated`);
}

async function updateSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = field(formData, "id");
  const name = field(formData, "name");
  const slug = field(formData, "slug").toLowerCase();
  const description = field(formData, "description");
  const categoryId = field(formData, "categoryId");
  const order = field(formData, "displayOrder");
  const isVisible = field(formData, "isVisible") === "true";

  if (!id || !name || name.length > 100 || !validSlug(slug) || !categoryId || !validOrder(order)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description`);
  }

  const [subcategory, category] = await Promise.all([
    prisma.subcategory.findUnique({
      where: { id },
      select: { id: true, categoryId: true },
    }),
    prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    }),
  ]);

  if (!subcategory || !category) {
    redirect(`${PAGE_PATH}?error=notfound`);
  }

  const duplicate = await prisma.subcategory.findUnique({
    where: { categoryId_slug: { categoryId, slug } },
    select: { id: true },
  });

  if (duplicate && duplicate.id !== id) {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  await prisma.subcategory.update({
    where: { id },
    data: {
      name,
      slug,
      description: description || null,
      categoryId,
      displayOrder: Number(order),
      isVisible,
    },
  });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subupdated`);
}

async function deleteSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = field(formData, "id");
  const confirmation = field(formData, "confirmation");

  if (!id || confirmation !== "DELETE") {
    redirect(`${PAGE_PATH}?error=confirmation`);
  }

  const subcategory = await prisma.subcategory.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!subcategory) redirect(`${PAGE_PATH}?error=notfound`);

  await prisma.subcategory.delete({ where: { id } });

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subdeleted`);
}

const errors: Record<string, string> = {
  invalid: "সব তথ্য সঠিকভাবে পূরণ করুন।",
  description: "Description সর্বোচ্চ ১০০০ অক্ষরের হতে পারবে।",
  duplicate: "এই Slug একই Category-তে আগে থেকেই ব্যবহৃত হচ্ছে।",
  notfound: "নির্বাচিত রেকর্ড পাওয়া যায়নি।",
  notempty: "এই Category-তে Product বা Subcategory রয়েছে। আগে সেগুলো সরিয়ে নিন।",
  confirmation: "Delete নিশ্চিত করতে Confirmation ঘরে DELETE লিখুন।",
};

const successes: Record<string, string> = {
  created: "Category সফলভাবে তৈরি হয়েছে।",
  updated: "Category আপডেট হয়েছে।",
  deleted: "Category মুছে ফেলা হয়েছে।",
  subcreated: "Subcategory তৈরি হয়েছে।",
  subupdated: "Subcategory আপডেট হয়েছে।",
  subdeleted: "Subcategory মুছে ফেলা হয়েছে।",
};

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const categories = await prisma.category.findMany({
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: {
      subcategories: {
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        include: { _count: { select: { products: true } } },
      },
      _count: { select: { products: true } },
    },
  });

  const totalSubcategories = categories.reduce(
    (total, category) => total + category.subcategories.length,
    0
  );

  const totalProducts = categories.reduce(
    (total, category) => total + category._count.products,
    0
  );

  return (
    <AdminShell
      activeGroup="information"
      title="Categories & Subcategories"
      description="Organize and manage your digital product categories."
    >
      <main className="category-page">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">INFORMATION / PRODUCT ORGANIZATION</span>
            <h2>Category <span>Management</span></h2>
            <p>
              আপনার ডিজিটাল Product-গুলোকে Category এবং
              Subcategory অনুযায়ী সাজিয়ে রাখুন।
            </p>
          </div>

          <div className="stats">
            <div className="stat">
              <span className="stat-icon">C</span>
              <div><strong>{categories.length}</strong><small>Categories</small></div>
            </div>
            <div className="stat">
              <span className="stat-icon">S</span>
              <div><strong>{totalSubcategories}</strong><small>Subcategories</small></div>
            </div>
            <div className="stat">
              <span className="stat-icon">P</span>
              <div><strong>{totalProducts}</strong><small>Assigned Products</small></div>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            <strong>Action Failed</strong>
            <span>{errors[params.error] || "কাজটি সম্পন্ন করা যায়নি।"}</span>
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            <strong>Changes Saved</strong>
            <span>{successes[params.success] || "কাজটি সফল হয়েছে।"}</span>
          </div>
        )}

        <div className="create-grid">
          <section className="panel create-panel">
            <div className="panel-heading">
              <span className="panel-icon">C</span>
              <div>
                <span className="eyebrow">PARENT GROUP</span>
                <h2>Create Category</h2>
                <p>নতুন প্রধান Product বিভাগ তৈরি করুন।</p>
              </div>
            </div>

            <form action={createCategory} className="form-grid">
              <label>
                Category Name
                <input name="name" required maxLength={100} placeholder="Applications" />
              </label>

              <label>
                Unique Slug
                <input
                  name="slug"
                  required
                  maxLength={140}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  placeholder="applications"
                />
                <small>শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও hyphen ব্যবহার করুন।</small>
              </label>

              <label>
                Description
                <textarea name="description" rows={3} maxLength={1000} placeholder="Category description" />
              </label>

              <label>
                Display Order
                <input name="displayOrder" type="number" min="0" max="100000" defaultValue="0" />
              </label>

              <button type="submit" className="primary">
                Create Category
              </button>
            </form>
          </section>

          <section className="panel create-panel">
            <div className="panel-heading">
              <span className="panel-icon">S</span>
              <div>
                <span className="eyebrow">CHILD GROUP</span>
                <h2>Create Subcategory</h2>
                <p>একটি Category-র অধীনে ছোট বিভাগ তৈরি করুন।</p>
              </div>
            </div>

            {categories.length === 0 ? (
              <div className="empty-inline">
                Subcategory তৈরি করার আগে একটি Category তৈরি করুন।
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
                  <input name="name" required maxLength={100} placeholder="Android Apps" />
                </label>

                <label>
                  Unique Slug
                  <input
                    name="slug"
                    required
                    maxLength={140}
                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                    placeholder="android-apps"
                  />
                </label>

                <label>
                  Description
                  <textarea name="description" rows={3} maxLength={1000} placeholder="Subcategory description" />
                </label>

                <label>
                  Display Order
                  <input name="displayOrder" type="number" min="0" max="100000" defaultValue="0" />
                </label>

                <button type="submit" className="primary">
                  Create Subcategory
                </button>
              </form>
            )}
          </section>
        </div>

        <section className="records">
          <div className="records-heading">
            <div>
              <span className="eyebrow">CATEGORY DIRECTORY</span>
              <h2>Manage Categories</h2>
              <p>প্রতিটি Category এবং তার Subcategory আলাদাভাবে পরিচালনা করুন।</p>
            </div>
            <div className="record-count">
              <strong>{categories.length}</strong>
              <span>TOTAL GROUPS</span>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="empty-state">
              <span className="empty-symbol">C</span>
              <h3>No Categories Yet</h3>
              <p>উপরের Create Category ফর্ম ব্যবহার করে প্রথম Category তৈরি করুন।</p>
            </div>
          ) : (
            <div className="category-list">
              {categories.map((category, index) => (
                <article className="category-card" key={category.id}>
                  <div className="category-top">
                    <div className="category-identity">
                      <span className="category-index">CATEGORY {String(index + 1).padStart(2, "0")}</span>
                      <h3>{category.name}</h3>
                      <code>/{category.slug}</code>
                    </div>

                    <div className="category-badges">
                      <span className="product-badge">{category._count.products} Products</span>
                      <span className={category.isVisible ? "status visible" : "status hidden"}>
                        {category.isVisible ? "Visible" : "Hidden"}
                      </span>
                    </div>
                  </div>

                  {category.description && (
                    <p className="description">{category.description}</p>
                  )}

                  <div className="category-meta">
                    <span>Display Order: <strong>{category.displayOrder}</strong></span>
                    <span>Subcategories: <strong>{category.subcategories.length}</strong></span>
                  </div>

                  <details className="editor">
                    <summary>Edit Category Details</summary>
                    <form action={updateCategory} className="form-grid edit-form">
                      <input type="hidden" name="id" value={category.id} />

                      <label>
                        Category Name
                        <input name="name" required maxLength={100} defaultValue={category.name} />
                      </label>

                      <label>
                        Slug
                        <input
                          name="slug"
                          required
                          maxLength={140}
                          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                          defaultValue={category.slug}
                        />
                      </label>

                      <label>
                        Description
                        <textarea name="description" rows={3} maxLength={1000} defaultValue={category.description || ""} />
                      </label>

                      <label>
                        Display Order
                        <input name="displayOrder" type="number" min="0" max="100000" defaultValue={category.displayOrder} />
                      </label>

                      <label>
                        Visibility
                        <select name="isVisible" defaultValue={String(category.isVisible)}>
                          <option value="true">Visible</option>
                          <option value="false">Hidden</option>
                        </select>
                      </label>

                      <button className="primary" type="submit">Save Category Changes</button>
                    </form>
                  </details>

                  <details className="danger-editor">
                    <summary>Delete Category</summary>
                    <div className="delete-content">
                      <p>এই Category-তে Product অথবা Subcategory থাকলে এটি ডিলিট করা যাবে না।</p>
                      <form action={deleteCategory} className="delete-form">
                        <input type="hidden" name="id" value={category.id} />
                        <label>
                          Confirmation: Type DELETE
                          <input name="confirmation" required pattern="DELETE" placeholder="DELETE" autoComplete="off" />
                        </label>
                        <button type="submit" className="danger-button">Delete Category</button>
                      </form>
                    </div>
                  </details>

                  <div className="sub-heading">
                    <div>
                      <span className="eyebrow">CHILD GROUPS</span>
                      <h4>Subcategories</h4>
                    </div>
                    <span className="sub-count">{category.subcategories.length}</span>
                  </div>

                  {category.subcategories.length === 0 ? (
                    <div className="empty-sub">এই Category-তে এখনো কোনো Subcategory নেই।</div>
                  ) : (
                    <div className="sub-list">
                      {category.subcategories.map((sub, subIndex) => (
                        <div className="sub-card" key={sub.id}>
                          <div className="sub-top">
                            <div className="sub-identity">
                              <span className="sub-index">SUBCATEGORY {String(subIndex + 1).padStart(2, "0")}</span>
                              <strong>{sub.name}</strong>
                              <code>/{sub.slug}</code>
                            </div>

                            <div className="sub-badges">
                              <span>{sub._count.products} Products</span>
                              <span className={sub.isVisible ? "status visible" : "status hidden"}>
                                {sub.isVisible ? "Visible" : "Hidden"}
                              </span>
                            </div>
                          </div>

                          {sub.description && <p className="description">{sub.description}</p>}

                          <div className="category-meta">
                            <span>Display Order: <strong>{sub.displayOrder}</strong></span>
                          </div>

                          <details className="editor">
                            <summary>Edit Subcategory</summary>
                            <form action={updateSubcategory} className="form-grid edit-form">
                              <input type="hidden" name="id" value={sub.id} />

                              <label>
                                Subcategory Name
                                <input name="name" required maxLength={100} defaultValue={sub.name} />
                              </label>

                              <label>
                                Slug
                                <input
                                  name="slug"
                                  required
                                  maxLength={140}
                                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                                  defaultValue={sub.slug}
                                />
                              </label>

                              <label>
                                Parent Category
                                <select name="categoryId" defaultValue={category.id}>
                                  {categories.map((item) => (
                                    <option key={item.id} value={item.id}>{item.name}</option>
                                  ))}
                                </select>
                              </label>

                              <label>
                                Description
                                <textarea name="description" rows={3} maxLength={1000} defaultValue={sub.description || ""} />
                              </label>

                              <label>
                                Display Order
                                <input name="displayOrder" type="number" min="0" max="100000" defaultValue={sub.displayOrder} />
                              </label>

                              <label>
                                Visibility
                                <select name="isVisible" defaultValue={String(sub.isVisible)}>
                                  <option value="true">Visible</option>
                                  <option value="false">Hidden</option>
                                </select>
                              </label>

                              <button type="submit" className="primary">Save Subcategory Changes</button>
                            </form>
                          </details>

                          <details className="danger-editor">
                            <summary>Delete Subcategory</summary>
                            <div className="delete-content">
                              <p>এই Subcategory-র সঙ্গে যুক্ত Product-এর Subcategory reference null হয়ে যাবে।</p>
                              <form action={deleteSubcategory} className="delete-form">
                                <input type="hidden" name="id" value={sub.id} />
                                <label>
                                  Confirmation: Type DELETE
                                  <input name="confirmation" required pattern="DELETE" placeholder="DELETE" autoComplete="off" />
                                </label>
                                <button type="submit" className="danger-button">Delete Subcategory</button>
                              </form>
                            </div>
                          </details>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <style>{`
        .category-page{width:100%;max-width:1080px;margin:0 auto;color:#edf5ff}
        .hero,.panel,.records,.category-card{border:1px solid #263f58;border-radius:18px;background:#0d1d31}
        .hero{padding:24px;background:radial-gradient(circle at 90% 0%,rgba(37,190,202,.14),transparent 34%),linear-gradient(125deg,#122c46,#0b192c)}
        .eyebrow{display:block;color:#68dedb;font-size:9px;font-weight:850;letter-spacing:1.4px}
        .hero h2{margin:10px 0 8px;font-size:clamp(24px,5vw,32px);font-weight:850;letter-spacing:-.7px}
        .hero h2 span{color:#68dedb}
        .hero-copy p,.records-heading p{margin:0;color:#94aac1;font-size:12px;line-height:1.8}
        .stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px;margin-top:22px}
        .stat{display:flex;align-items:center;gap:11px;min-width:0;padding:13px;border:1px solid #2a465e;border-radius:13px;background:rgba(7,22,39,.65)}
        .stat-icon,.panel-icon{display:grid;place-items:center;width:40px;height:40px;flex-shrink:0;border:1px solid #286176;border-radius:12px;background:#10344a;color:#76e4df;font-size:17px;font-weight:850}
        .stat div{display:grid;gap:4px;min-width:0}
        .stat strong{color:#72e2dc;font-size:20px}
        .stat small{color:#91a8c0;font-size:9px}
        .notice{display:grid;gap:4px;margin-top:15px;padding:13px 15px;border-radius:11px;font-size:11px;line-height:1.7}
        .notice strong{font-size:10px;letter-spacing:.7px}
        .notice.error{border:1px solid #87434c;background:#321c2a;color:#ffbdc5}
        .notice.success{border:1px solid #286b61;background:#102e30;color:#8ce8d7}
        .create-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;margin-top:20px}
        .panel{padding:20px}
        .panel-heading{display:flex;align-items:center;gap:12px;margin-bottom:19px}
        .panel-heading h2{margin:5px 0;font-size:17px;font-weight:850}
        .panel-heading p{margin:0;color:#91a8c0;font-size:10px;line-height:1.7}
        .form-grid{display:grid;gap:13px}
        .form-grid label,.delete-form label{display:grid;gap:7px;color:#b7c8dc;font-size:10px;font-weight:750}
        .form-grid label small{color:#7893aa;font-size:9px;font-weight:500;line-height:1.6}
        .form-grid input,.form-grid textarea,.form-grid select,.delete-form input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #304a63;border-radius:9px;background:#081629;color:#edf5ff;font:inherit;font-size:12px;outline:none}
        .form-grid textarea{resize:vertical}
        .form-grid input:focus,.form-grid textarea:focus,.form-grid select:focus,.delete-form input:focus{border-color:#61d9dc}
        .primary{min-height:43px;padding:0 15px;border:0;border-radius:10px;background:linear-gradient(110deg,#70e8dc,#75a8ff);color:#061526;font-size:11px;font-weight:850;cursor:pointer}
        .empty-inline{padding:16px;border:1px dashed #38536c;border-radius:11px;color:#91a8c0;font-size:11px;line-height:1.7}
        .records{margin-top:20px;padding:20px}
        .records-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px}
        .records-heading h2{margin:7px 0 5px;font-size:20px;font-weight:850}
        .record-count{display:grid;justify-items:center;gap:3px;padding:9px 13px;border:1px solid #2b4b62;border-radius:11px;background:#0a1b2d}
        .record-count strong{color:#70dfda;font-size:19px}
        .record-count span{color:#8ca6bd;font-size:7px;font-weight:850;letter-spacing:1px}
        .category-list{display:grid;gap:14px}
        .category-card{padding:17px;background:linear-gradient(145deg,#0c2034,#091829)}
        .category-top,.sub-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
        .category-index,.sub-index{color:#6c96ad;font-size:8px;font-weight:850;letter-spacing:1.1px}
        .category-identity h3{margin:6px 0;font-size:17px;font-weight:850}
        .category-identity code,.sub-identity code{color:#8ea9c0;font-size:10px;overflow-wrap:anywhere}
        .category-badges,.sub-badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}
        .product-badge,.sub-badges>span:first-child{padding:6px 9px;border:1px solid #29445d;border-radius:8px;background:#10283a;color:#b4d1e3;font-size:9px}
        .status{padding:6px 9px;border:1px solid;border-radius:8px;font-size:9px;font-weight:750}
        .status.visible{border-color:#286b5b;background:#10372f;color:#8af0c9}
        .status.hidden{border-color:#71394b;background:#351b29;color:#ffb3bd}
        .description{margin:12px 0;color:#91a8c2;font-size:11px;line-height:1.8}
        .category-meta{display:flex;flex-wrap:wrap;gap:15px;margin-top:12px;padding:11px 0;border-top:1px solid #263f56;border-bottom:1px solid #263f56;color:#8da7be;font-size:9px}
        .category-meta strong{color:#c4d9e9}
        details{margin-top:11px;overflow:hidden;border:1px solid #29465e;border-radius:10px;background:#0b2033}
        summary{padding:12px 13px;color:#a9e7e5;font-size:11px;font-weight:800;cursor:pointer;list-style:none}
        summary::-webkit-details-marker{display:none}
        details[open]>summary{border-bottom:1px solid #29465e}
        .edit-form{padding:14px}
        .danger-editor{border-color:#633748;background:#211a28}
        .danger-editor summary{color:#ffb8bf}
        .delete-content{padding:13px}
        .delete-content>p{margin:0 0 12px;color:#aebed0;font-size:10px;line-height:1.7}
        .delete-form{display:grid;gap:11px}
        .danger-button{min-height:41px;padding:0 14px;border:1px solid #a34c58;border-radius:9px;background:#542632;color:#ffe2e5;font-size:10px;font-weight:850;cursor:pointer}
        .sub-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:20px;padding-top:16px;border-top:1px solid #294158}
        .sub-heading h4{margin:5px 0 0;font-size:14px}
        .sub-count{display:grid;place-items:center;min-width:29px;height:29px;border:1px solid #31566a;border-radius:9px;background:#10283a;color:#71dfda;font-size:11px;font-weight:850}
        .empty-sub{margin-top:11px;padding:13px;border:1px dashed #38536c;border-radius:10px;color:#91a8c0;font-size:10px}
        .sub-list{display:grid;gap:11px;margin-top:12px}
        .sub-card{padding:13px;border:1px solid #2b435e;border-radius:12px;background:#09182a}
        .sub-identity{display:grid;gap:5px;min-width:0}
        .sub-identity strong{font-size:12px}
        .sub-badges{align-items:flex-start}
        .empty-state{display:grid;justify-items:center;padding:38px 15px;border:1px dashed #38536c;border-radius:13px;text-align:center}
        .empty-symbol{display:grid;place-items:center;width:49px;height:49px;border:1px solid #2c6376;border-radius:15px;background:#103247;color:#71dfdc;font-size:20px;font-weight:850}
        .empty-state h3{margin:13px 0 5px;font-size:14px}
        .empty-state p{max-width:360px;margin:0;color:#91a8c0;font-size:11px;line-height:1.8}
        @media(max-width:760px){.create-grid{grid-template-columns:1fr}}
        @media(max-width:520px){
          .hero,.panel,.records{padding:16px}
          .stats{gap:7px}
          .stat{align-items:flex-start;flex-direction:column;padding:10px}
          .stat-icon{width:32px;height:32px}
          .stat strong{font-size:18px}
          .stat small{font-size:8px}
          .category-card{padding:13px}
          .category-top,.sub-top{flex-direction:column}
          .category-badges,.sub-badges{justify-content:flex-start}
          .records-heading{align-items:flex-start}
        }
      `}</style>
    </AdminShell>
  );
}
