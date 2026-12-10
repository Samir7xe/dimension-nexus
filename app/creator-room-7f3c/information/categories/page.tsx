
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

function textValue(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 140;
}

function validOrder(value: string) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100000;
}

async function createCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const name = textValue(formData.get("name"));
  const slug = textValue(formData.get("slug")).toLowerCase();
  const description = textValue(formData.get("description"));
  const displayOrder = textValue(formData.get("displayOrder"));

  if (!name || name.length > 100 || !validSlug(slug) || !validOrder(displayOrder)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description`);
  }

  try {
    await prisma.category.create({
      data: { name, slug, description: description || null, displayOrder: Number(displayOrder) },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=created`);
}

async function updateCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = textValue(formData.get("id"));
  const name = textValue(formData.get("name"));
  const slug = textValue(formData.get("slug")).toLowerCase();
  const description = textValue(formData.get("description"));
  const displayOrder = textValue(formData.get("displayOrder"));
  const isVisible = textValue(formData.get("isVisible")) === "true";

  if (!id || !name || name.length > 100 || !validSlug(slug) || !validOrder(displayOrder)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) redirect(`${PAGE_PATH}?error=description`);

  try {
    await prisma.category.update({
      where: { id },
      data: { name, slug, description: description || null, displayOrder: Number(displayOrder), isVisible },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deleteCategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = textValue(formData.get("id"));
  const confirmation = textValue(formData.get("confirmation"));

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

  const name = textValue(formData.get("name"));
  const slug = textValue(formData.get("slug")).toLowerCase();
  const description = textValue(formData.get("description"));
  const categoryId = textValue(formData.get("categoryId"));
  const displayOrder = textValue(formData.get("displayOrder"));

  if (!name || name.length > 100 || !validSlug(slug) || !categoryId || !validOrder(displayOrder)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) redirect(`${PAGE_PATH}?error=description`);

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) redirect(`${PAGE_PATH}?error=notfound`);

  try {
    await prisma.subcategory.create({
      data: {
        name,
        slug,
        description: description || null,
        categoryId,
        displayOrder: Number(displayOrder),
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subcreated`);
}

async function updateSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = textValue(formData.get("id"));
  const name = textValue(formData.get("name"));
  const slug = textValue(formData.get("slug")).toLowerCase();
  const description = textValue(formData.get("description"));
  const categoryId = textValue(formData.get("categoryId"));
  const displayOrder = textValue(formData.get("displayOrder"));
  const isVisible = textValue(formData.get("isVisible")) === "true";

  if (!id || !name || name.length > 100 || !validSlug(slug) || !categoryId || !validOrder(displayOrder)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (description.length > 1000) redirect(`${PAGE_PATH}?error=description`);

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) redirect(`${PAGE_PATH}?error=notfound`);

  try {
    await prisma.subcategory.update({
      where: { id },
      data: {
        name,
        slug,
        description: description || null,
        categoryId,
        displayOrder: Number(displayOrder),
        isVisible,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subupdated`);
}

async function deleteSubcategory(formData: FormData) {
  "use server";
  await requireAdmin();

  const id = textValue(formData.get("id"));
  const confirmation = textValue(formData.get("confirmation"));

  if (!id || confirmation !== "DELETE") {
    redirect(`${PAGE_PATH}?error=confirmation`);
  }

  const subcategory = await prisma.subcategory.findUnique({
    where: { id },
  });

  if (!subcategory) redirect(`${PAGE_PATH}?error=notfound`);

  await prisma.subcategory.delete({ where: { id } });
  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subdeleted`);
}

const errors: Record<string, string> = {
  invalid: "তথ্য সঠিকভাবে পূরণ করুন।",
  description: "Description সর্বোচ্চ ১০০০ অক্ষরের হতে পারবে।",
  duplicate: "এই Slug আগে থেকেই ব্যবহৃত হচ্ছে।",
  notfound: "নির্বাচিত রেকর্ড পাওয়া যায়নি।",
  notempty: "এই Category-তে Product বা Subcategory রয়েছে। আগে সেগুলো সরিয়ে নিন।",
  confirmation: "Delete করতে Confirmation ঘরে DELETE লিখুন।",
};

const successes: Record<string, string> = {
  created: "Category তৈরি হয়েছে।",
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

  return (
    <AdminShell
      activeGroup="information"
      title="Categories & Subcategories"
      description="Organize and manage your digital product categories."
    >
      <main className="category-page">
        <section className="hero">
          <span className="eyebrow">PRODUCT ORGANIZATION</span>
          <h2>Category Management</h2>
          <p>একটি Category-র অধীনে একাধিক Subcategory তৈরি করে Product গুছিয়ে রাখুন।</p>

          <div className="stats">
            <div><strong>{categories.length}</strong><span>Total Categories</span></div>
            <div><strong>{totalSubcategories}</strong><span>Total Subcategories</span></div>
            <div><strong>{categories.reduce((n, c) => n + c._count.products, 0)}</strong><span>Assigned Products</span></div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "কাজটি সম্পন্ন করা যায়নি।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successes[params.success] || "কাজটি সফল হয়েছে।"}
          </div>
        )}

        <section className="panel">
          <span className="eyebrow">CREATE NEW</span>
          <h2>Create Category</h2>
          <form action={createCategory} className="form-grid">
            <label>Category Name
              <input name="name" required maxLength={100} placeholder="Applications" />
            </label>
            <label>Unique Slug
              <input name="slug" required maxLength={140} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="applications" />
            </label>
            <label>Description
              <textarea name="description" rows={3} maxLength={1000} placeholder="Category description" />
            </label>
            <label>Display Order
              <input name="displayOrder" type="number" min="0" max="100000" defaultValue="0" />
            </label>
            <button type="submit" className="primary">Create Category</button>
          </form>
        </section>

        <section className="panel">
          <span className="eyebrow">CREATE CHILD GROUP</span>
          <h2>Create Subcategory</h2>
          {categories.length === 0 ? (
            <p className="empty">প্রথমে একটি Category তৈরি করুন।</p>
          ) : (
            <form action={createSubcategory} className="form-grid">
              <label>Parent Category
                <select name="categoryId" required defaultValue="">
                  <option value="" disabled>Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label>Subcategory Name
                <input name="name" required maxLength={100} placeholder="Android Apps" />
              </label>
              <label>Unique Slug
                <input name="slug" required maxLength={140} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="android-apps" />
              </label>
              <label>Description
                <textarea name="description" rows={3} maxLength={1000} placeholder="Subcategory description" />
              </label>
              <label>Display Order
                <input name="displayOrder" type="number" min="0" max="100000" defaultValue="0" />
              </label>
              <button type="submit" className="primary">Create Subcategory</button>
            </form>
          )}
        </section>

        <section className="records">
          <div className="records-heading">
            <div>
              <span className="eyebrow">DATABASE RECORDS</span>
              <h2>Manage Existing Categories</h2>
            </div>
            <span className="count">{categories.length} Categories</span>
          </div>

          {categories.length === 0 ? (
            <div className="empty">এখনো কোনো Category তৈরি করা হয়নি।</div>
          ) : (
            <div className="category-list">
              {categories.map((category) => (
                <article className="category-card" key={category.id}>
                  <div className="card-top">
                    <div>
                      <span className="eyebrow">CATEGORY</span>
                      <h3>{category.name}</h3>
                      <small>/{category.slug}</small>
                    </div>
                    <div className="badges">
                      <span>{category._count.products} Products</span>
                      <span className={category.isVisible ? "visible" : "hidden"}>
                        {category.isVisible ? "Visible" : "Hidden"}
                      </span>
                    </div>
                  </div>

                  {category.description && <p className="description">{category.description}</p>}

                  <details className="editor">
                    <summary>Edit Category Details</summary>
                    <form action={updateCategory} className="form-grid edit-form">
                      <input type="hidden" name="id" value={category.id} />
                      <label>Name
                        <input name="name" required maxLength={100} defaultValue={category.name} />
                      </label>
                      <label>Slug
                        <input name="slug" required maxLength={140} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={category.slug} />
                      </label>
                      <label>Description
                        <textarea name="description" rows={3} maxLength={1000} defaultValue={category.description || ""} />
                      </label>
                      <label>Display Order
                        <input name="displayOrder" type="number" min="0" max="100000" defaultValue={category.displayOrder} />
                      </label>
                      <label>Visibility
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
                    <p>Category-তে Product বা Subcategory থাকলে Delete করা যাবে না।</p>
                    <form action={deleteCategory} className="delete-form">
                      <input type="hidden" name="id" value={category.id} />
                      <label>Confirmation লিখুন: DELETE
                        <input name="confirmation" required placeholder="DELETE" />
                      </label>
                      <button type="submit" className="danger">Delete Category</button>
                    </form>
                  </details>

                  <div className="sub-title">
                    <strong>Subcategories</strong>
                    <span>{category.subcategories.length}</span>
                  </div>

                  {category.subcategories.length === 0 ? (
                    <p className="empty-small">No subcategories yet.</p>
                  ) : (
                    <div className="sub-list">
                      {category.subcategories.map((sub) => (
                        <div className="sub-card" key={sub.id}>
                          <div className="sub-top">
                            <div>
                              <strong>{sub.name}</strong>
                              <small>/{sub.slug}</small>
                            </div>
                            <span>{sub._count.products} Products</span>
                          </div>

                          <div className="sub-meta">
                            <span>{sub.isVisible ? "Visible" : "Hidden"}</span>
                            <span>Order: {sub.displayOrder}</span>
                          </div>

                          <details className="editor">
                            <summary>Edit Subcategory</summary>
                            <form action={updateSubcategory} className="form-grid edit-form">
                              <input type="hidden" name="id" value={sub.id} />
                              <label>Name
                                <input name="name" required maxLength={100} defaultValue={sub.name} />
                              </label>
                              <label>Slug
                                <input name="slug" required maxLength={140} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" defaultValue={sub.slug} />
                              </label>
                              <label>Parent Category
                                <select name="categoryId" defaultValue={category.id}>
                                  {categories.map((item) => (
                                    <option key={item.id} value={item.id}>{item.name}</option>
                                  ))}
                                </select>
                              </label>
                              <label>Description
                                <textarea name="description" rows={2} maxLength={1000} defaultValue={sub.description || ""} />
                              </label>
                              <label>Display Order
                                <input name="displayOrder" type="number" min="0" max="100000" defaultValue={sub.displayOrder} />
                              </label>
                              <label>Visibility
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
                            <form action={deleteSubcategory} className="delete-form">
                              <input type="hidden" name="id" value={sub.id} />
                              <label>Confirmation লিখুন: DELETE
                                <input name="confirmation" required placeholder="DELETE" />
                              </label>
                              <button type="submit" className="danger">Delete Subcategory</button>
                            </form>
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
        .category-page{width:100%;max-width:1000px;margin:auto;color:#eaf4ff}
        .hero,.panel,.category-card{border:1px solid #243951;border-radius:17px;background:#0d1c30}
        .hero{padding:22px;background:linear-gradient(125deg,#10243e,#0b182b);border-color:#24445d}
        .eyebrow{display:block;color:#22d3ee;font-size:9px;font-weight:800;letter-spacing:1.5px}
        h2{margin:8px 0;font-size:19px}
        .hero p,.description{color:#91a8c2;font-size:12px;line-height:1.7}
        .stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:18px}
        .stats div{display:grid;gap:5px;padding:12px;border:1px solid #29445d;border-radius:11px;background:#0b192b}
        .stats strong{color:#22d3ee;font-size:21px}
        .stats span{color:#91a8c2;font-size:9px}
        .notice{margin-top:14px;padding:13px;border-radius:10px;font-size:12px}
        .error{background:#351b29;color:#ffb3bd;border:1px solid #71394b}
        .success{background:#10372f;color:#8af0c9;border:1px solid #286b5b}
        .panel,.records{margin-top:20px;padding:19px}
        .panel h2,.records h2{margin-bottom:16px}
        .form-grid{display:grid;gap:13px}
        .form-grid label,.delete-form label{display:grid;gap:7px;color:#b7c8dc;font-size:11px}
        .form-grid input,.form-grid textarea,.form-grid select,.delete-form input{
          width:100%;box-sizing:border-box;padding:12px;border:1px solid #304761;border-radius:9px;
          background:#081629;color:#edf5ff;font:inherit;font-size:12px;outline:none
        }
        .form-grid textarea{resize:vertical}
        .form-grid input:focus,.form-grid textarea:focus,.form-grid select:focus,.delete-form input:focus{border-color:#22d3ee}
        .primary,.danger{min-height:43px;border:0;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer}
        .primary{background:linear-gradient(110deg,#70e8dc,#75a8ff);color:#061526}
        .danger{background:#6b2638;color:#ffe5ea;padding:10px 14px}
        .empty{padding:17px;border:1px dashed #38516a;border-radius:11px;text-align:center;color:#91a8c2;font-size:12px}
        .records-heading,.card-top,.sub-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
        .count,.badges span,.sub-top>span{padding:6px 9px;border:1px solid #29445d;border-radius:20px;color:#a9c9df;font-size:9px;white-space:nowrap}
        .category-list{display:grid;gap:13px}
        .category-card{padding:15px}
        .card-top h3{margin:6px 0;font-size:16px}
        .card-top small,.sub-top small{display:block;color:#91a8c2;font-size:10px;overflow-wrap:anywhere}
        .badges{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
        .badges .visible{color:#86e8be;border-color:#286b5b}
        .badges .hidden{color:#ffb4c0;border-color:#71394b}
        .description{margin:12px 0}
        details{margin-top:12px}
        summary{cursor:pointer;list-style:none;padding:11px;border:1px solid #2b435e;border-radius:9px;background:#101f33;color:#bfeefa;font-size:11px;font-weight:700}
        summary::-webkit-details-marker{display:none}
        .edit-form{padding:13px 2px 3px}
        .danger-editor summary{color:#ffb4c0;border-color:#633748}
        .danger-editor p{color:#aebed0;font-size:11px;line-height:1.6}
        .delete-form{display:grid;gap:10px;padding:12px 2px}
        .sub-title{display:flex;justify-content:space-between;margin-top:18px;padding-top:14px;border-top:1px solid #263c53;color:#d7e7f7;font-size:12px}
        .sub-title span{color:#22d3ee}
        .sub-list{display:grid;gap:10px;margin-top:12px}
        .sub-card{padding:12px;border:1px solid #2b435e;border-radius:11px;background:#09182a}
        .sub-top strong{font-size:12px}
        .sub-meta{display:flex;gap:7px;margin-top:10px}
        .sub-meta span{padding:5px 8px;border-radius:7px;background:#142b40;color:#9fc8dc;font-size:9px}
        .empty-small{color:#91a8c2;font-size:10px}
        @media(max-width:460px){.hero,.panel,.records{padding:15px}.stats{gap:6px}.stats div{padding:9px}.stats strong{font-size:18px}.stats span{font-size:8px}.card-top{flex-direction:column}.badges{justify-content:flex-start}.records-heading{flex-direction:column}}
      `}</style>
    </AdminShell>
  );
}
