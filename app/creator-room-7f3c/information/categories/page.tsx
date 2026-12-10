import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/information/categories";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");

  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer)
  );
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }
}

function cleanText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validSlug(value: string) {
  return (
    value.length > 0 &&
    value.length <= 140 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

async function createCategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const name = cleanText(formData.get("name"));
  const slug = cleanText(formData.get("slug")).toLowerCase();
  const description = cleanText(formData.get("description"));

  if (!name || name.length > 100 || !validSlug(slug)) {
    redirect(`${PAGE_PATH}?error=invalid-category`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description-too-long`);
  }

  try {
    await prisma.category.create({
      data: {
        name,
        slug,
        description: description || null,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=category-exists`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=category-created`);
}

async function createSubcategory(formData: FormData) {
  "use server";

  await requireAdmin();

  const name = cleanText(formData.get("name"));
  const slug = cleanText(formData.get("slug")).toLowerCase();
  const description = cleanText(formData.get("description"));
  const categoryId = cleanText(formData.get("categoryId"));

  if (
    !name ||
    name.length > 100 ||
    !validSlug(slug) ||
    !categoryId
  ) {
    redirect(`${PAGE_PATH}?error=invalid-subcategory`);
  }

  if (description.length > 1000) {
    redirect(`${PAGE_PATH}?error=description-too-long`);
  }

  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });

  if (!category) {
    redirect(`${PAGE_PATH}?error=category-not-found`);
  }

  try {
    await prisma.subcategory.create({
      data: {
        name,
        slug,
        description: description || null,
        categoryId,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=subcategory-exists`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=subcategory-created`);
}

const errors: Record<string, string> = {
  "invalid-category": "Category name অথবা slug সঠিক নয়।",
  "invalid-subcategory": "Subcategory-এর তথ্য সঠিকভাবে পূরণ করুন।",
  "category-exists": "এই Category slug আগে থেকেই রয়েছে।",
  "subcategory-exists": "এই Category-তে Subcategory slug আগে থেকেই রয়েছে।",
  "category-not-found": "নির্বাচিত Category পাওয়া যায়নি।",
  "description-too-long": "Description সর্বোচ্চ ১০০০ অক্ষরের হতে পারবে।",
};

const successes: Record<string, string> = {
  "category-created": "নতুন Category সফলভাবে তৈরি হয়েছে।",
  "subcategory-created": "নতুন Subcategory সফলভাবে তৈরি হয়েছে।",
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

  const params = await searchParams;

  const categories = await prisma.category.findMany({
    orderBy: [
      { displayOrder: "asc" },
      { name: "asc" },
    ],
    include: {
      subcategories: {
        orderBy: [
          { displayOrder: "asc" },
          { name: "asc" },
        ],
      },
      _count: {
        select: { products: true },
      },
    },
  });

  return (
    <AdminShell
      activeGroup="information"
      title="Categories & Subcategories"
      description="Organize and manage your digital product categories."
    >
      <main className="category-page">
        <section className="intro">
          <span className="eyebrow">PRODUCT ORGANIZATION</span>
          <h2>Category Management</h2>
          <p>
            Create categories and organize products through
            separate subcategories. Each category has its own
            product grouping.
          </p>

          <div className="summary">
            <div>
              <strong>{categories.length}</strong>
              <small>Total Categories</small>
            </div>
            <div>
              <strong>
                {categories.reduce(
                  (total, category) =>
                    total + category.subcategories.length,
                  0
                )}
              </strong>
              <small>Total Subcategories</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="message error" role="alert">
            {errors[params.error] || "কাজটি সম্পন্ন করা যায়নি।"}
          </div>
        )}

        {params.success && (
          <div className="message success" role="status">
            {successes[params.success] || "কাজটি সফল হয়েছে।"}
          </div>
        )}

        <section className="form-section">
          <div className="section-heading">
            <span className="eyebrow">NEW CATEGORY</span>
            <h2>Create Category</h2>
          </div>

          <form action={createCategory} className="admin-form">
            <label>
              Category Name
              <input
                name="name"
                required
                maxLength={100}
                placeholder="e.g. Applications"
              />
            </label>

            <label>
              Unique URL Slug
              <input
                name="slug"
                required
                maxLength={140}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="e.g. applications"
              />
            </label>

            <label>
              Description
              <textarea
                name="description"
                maxLength={1000}
                rows={3}
                placeholder="Describe this category..."
              />
            </label>

            <button type="submit">
              + Create Category
            </button>
          </form>
        </section>

        <section className="form-section">
          <div className="section-heading">
            <span className="eyebrow">NEW SUBCATEGORY</span>
            <h2>Create Subcategory</h2>
          </div>

          {categories.length === 0 ? (
            <p className="empty">
              প্রথমে একটি Category তৈরি করুন।
            </p>
          ) : (
            <form action={createSubcategory} className="admin-form">
              <label>
                Parent Category
                <select name="categoryId" required defaultValue="">
                  <option value="" disabled>
                    Select a category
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
                  placeholder="e.g. Android Apps"
                />
              </label>

              <label>
                Unique URL Slug
                <input
                  name="slug"
                  required
                  maxLength={140}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  placeholder="e.g. android-apps"
                />
              </label>

              <label>
                Description
                <textarea
                  name="description"
                  maxLength={1000}
                  rows={3}
                  placeholder="Describe this subcategory..."
                />
              </label>

              <button type="submit">
                + Create Subcategory
              </button>
            </form>
          )}
        </section>

        <section className="list-section">
          <div className="section-heading">
            <span className="eyebrow">DATABASE RECORDS</span>
            <h2>Existing Categories</h2>
          </div>

          {categories.length === 0 ? (
            <div className="empty">
              এখনো কোনো Category তৈরি করা হয়নি।
            </div>
          ) : (
            <div className="category-list">
              {categories.map((category) => (
                <article className="category-card" key={category.id}>
                  <div className="category-header">
                    <div>
                      <span className="category-label">
                        CATEGORY
                      </span>
                      <h3>{category.name}</h3>
                      <p>/{category.slug}</p>
                    </div>

                    <span className="record-count">
                      {category._count.products} Products
                    </span>
                  </div>

                  {category.description && (
                    <p className="description">
                      {category.description}
                    </p>
                  )}

                  <div className="sub-heading">
                    Subcategories
                    <span>{category.subcategories.length}</span>
                  </div>

                  {category.subcategories.length === 0 ? (
                    <p className="empty-small">
                      No subcategories yet.
                    </p>
                  ) : (
                    <div className="subcategory-list">
                      {category.subcategories.map((subcategory) => (
                        <div
                          className="subcategory"
                          key={subcategory.id}
                        >
                          <span>↳</span>
                          <div>
                            <strong>{subcategory.name}</strong>
                            <small>/{subcategory.slug}</small>
                          </div>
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

      <style jsx>{`
        .category-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .intro,
        .form-section,
        .category-card {
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .intro {
          padding: 22px;
          background: linear-gradient(125deg, #10243e, #0b182b);
          border-color: #24445d;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
        }

        h2 {
          margin: 8px 0;
          font-size: 20px;
        }

        .intro > p {
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.7;
        }

        .summary {
          display: flex;
          gap: 12px;
          margin-top: 20px;
        }

        .summary > div {
          flex: 1;
          display: grid;
          gap: 5px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0b192b;
        }

        .summary strong {
          color: #22d3ee;
          font-size: 22px;
        }

        .summary small {
          color: #91a8c2;
          font-size: 10px;
        }

        .message {
          margin-top: 15px;
          padding: 13px;
          border-radius: 11px;
          font-size: 12px;
          line-height: 1.6;
        }

        .error {
          color: #ffb3bd;
          border: 1px solid #8c4554;
          background: #4b1e2a;
        }

        .success {
          color: #8af0c9;
          border: 1px solid #286b5b;
          background: #10372f;
        }

        .form-section,
        .list-section {
          margin-top: 22px;
          padding: 20px;
        }

        .section-heading {
          margin-bottom: 17px;
        }

        .section-heading h2 {
          margin-bottom: 0;
        }

        .admin-form {
          display: grid;
          gap: 14px;
        }

        .admin-form label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 12px;
        }

        .admin-form input,
        .admin-form textarea,
        .admin-form select {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 13px;
        }

        .admin-form textarea {
          resize: vertical;
        }

        .admin-form input:focus,
        .admin-form textarea:focus,
        .admin-form select:focus {
          border-color: #22d3ee;
        }

        .admin-form button {
          min-height: 46px;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .empty {
          padding: 18px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 13px;
          text-align: center;
          line-height: 1.7;
        }

        .category-list {
          display: grid;
          gap: 13px;
        }

        .category-card {
          padding: 16px;
        }

        .category-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .category-label {
          color: #22d3ee;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .category-header h3 {
          margin: 7px 0 4px;
          font-size: 16px;
        }

        .category-header p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
        }

        .record-count {
          padding: 7px 9px;
          border: 1px solid #29445d;
          border-radius: 20px;
          color: #a9c9df;
          font-size: 10px;
          white-space: nowrap;
        }

        .description {
          color: #a9bad1;
          font-size: 12px;
          line-height: 1.6;
        }

        .sub-heading {
          display: flex;
          justify-content: space-between;
          margin-top: 17px;
          padding-top: 13px;
          border-top: 1px solid #263c53;
          color: #d7e7f7;
          font-size: 12px;
          font-weight: 700;
        }

        .sub-heading span {
          color: #22d3ee;
        }

        .subcategory-list {
          display: grid;
          gap: 9px;
          margin-top: 12px;
        }

        .subcategory {
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 10px;
          border-radius: 9px;
          background: #09182a;
          color: #22d3ee;
        }

        .subcategory div {
          display: grid;
          gap: 4px;
        }

        .subcategory strong {
          color: #d9e8f7;
          font-size: 12px;
        }

        .subcategory small,
        .empty-small {
          color: #91a8c2;
          font-size: 10px;
        }

        @media (max-width: 430px) {
          .intro,
          .form-section {
            padding: 16px;
          }

          .category-header {
            flex-direction: column;
          }
        }
      `}</style>
    </AdminShell>
  );
}
