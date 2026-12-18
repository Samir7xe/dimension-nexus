
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const PAGE_PATH = "/creator-room-7f3c/information/page-builder";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validSlug(value: string) {
  return (
    value.length > 0 &&
    value.length <= 140 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

function isDuplicateError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function refreshBuilder() {
  revalidatePath(PAGE_PATH);
  revalidatePath("/");
}

async function createPage(formData: FormData) {
  "use server";

  await requireAdmin();

  const title = getText(formData.get("title"));
  const slug = getText(formData.get("slug")).toLowerCase();
  const excerpt = getText(formData.get("excerpt"));
  const content = getText(formData.get("content"));
  const status = getText(formData.get("status"));

  if (
    !title ||
    title.length > 160 ||
    !validSlug(slug) ||
    !content ||
    content.length > 50000 ||
    (status !== "draft" && status !== "published")
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (excerpt.length > 1000) {
    redirect(`${PAGE_PATH}?error=excerpt`);
  }

  try {
    await prisma.contentPage.create({
      data: {
        title,
        slug,
        excerpt: excerpt || null,
        content,
        status,
        publishedAt: status === "published" ? new Date() : null,
      },
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      redirect(`${PAGE_PATH}?error=duplicate`);
    }

    console.error("Page creation failed:", error);
    redirect(`${PAGE_PATH}?error=save`);
  }

  refreshBuilder();
  redirect(`${PAGE_PATH}?success=created`);
}

async function updatePage(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));
  const title = getText(formData.get("title"));
  const slug = getText(formData.get("slug")).toLowerCase();
  const excerpt = getText(formData.get("excerpt"));
  const content = getText(formData.get("content"));
  const status = getText(formData.get("status"));

  if (
    !id ||
    !title ||
    title.length > 160 ||
    !validSlug(slug) ||
    !content ||
    content.length > 50000 ||
    (status !== "draft" && status !== "published")
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (excerpt.length > 1000) {
    redirect(`${PAGE_PATH}?error=excerpt`);
  }

  // Check existence outside the update try/catch.
  // This prevents a not-found redirect from being mistaken for a DB error.
  let existing;

  try {
    existing = await prisma.contentPage.findUnique({
      where: { id },
      select: {
        id: true,
        publishedAt: true,
      },
    });
  } catch (error) {
    console.error("Page lookup failed:", error);
    redirect(`${PAGE_PATH}?error=load`);
  }

  if (!existing) {
    redirect(`${PAGE_PATH}?error=notfound`);
  }

  try {
    await prisma.contentPage.update({
      where: { id },
      data: {
        title,
        slug,
        excerpt: excerpt || null,
        content,
        status,
        publishedAt:
          status === "published"
            ? existing.publishedAt || new Date()
            : null,
      },
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      redirect(`${PAGE_PATH}?error=duplicate`);
    }

    console.error("Page update failed:", error);
    redirect(`${PAGE_PATH}?error=save`);
  }

  refreshBuilder();
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deletePage(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = getText(formData.get("id"));

  if (!id) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  let existing;

  try {
    existing = await prisma.contentPage.findUnique({
      where: { id },
      select: { id: true },
    });
  } catch (error) {
    console.error("Page lookup before deletion failed:", error);
    redirect(`${PAGE_PATH}?error=load`);
  }

  if (!existing) {
    redirect(`${PAGE_PATH}?error=notfound`);
  }

  try {
    await prisma.contentPage.delete({
      where: { id },
    });
  } catch (error) {
    console.error("Page deletion failed:", error);
    redirect(`${PAGE_PATH}?error=delete`);
  }

  refreshBuilder();
  redirect(`${PAGE_PATH}?success=deleted`);
}

const errors: Record<string, string> = {
  invalid: "সব তথ্য সঠিকভাবে পূরণ করুন।",
  excerpt: "Excerpt সর্বোচ্চ ১০০০ অক্ষরের হতে পারবে।",
  duplicate: "এই URL Slug আগে থেকেই ব্যবহৃত হয়েছে। অন্য Slug ব্যবহার করুন।",
  notfound: "পেজটি আর খুঁজে পাওয়া যাচ্ছে না। পেজের তালিকা রিফ্রেশ করুন।",
  load: "পেজের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।",
  save: "পেজ সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
  delete: "পেজটি মুছে ফেলা যায়নি। আবার চেষ্টা করুন।",
};

const successMessages: Record<string, string> = {
  created: "নতুন পেজ তৈরি হয়েছে।",
  updated: "পেজের পরিবর্তন সংরক্ষণ করা হয়েছে।",
  deleted: "পেজটি মুছে ফেলা হয়েছে।",
};

export default async function PageBuilder({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const pages = await prisma.contentPage.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      status: true,
      updatedAt: true,
      publishedAt: true,
    },
  });

  const publishedCount = pages.filter(
    (page) => page.status === "published"
  ).length;

  const draftCount = pages.filter(
    (page) => page.status === "draft"
  ).length;

  return (
    <AdminShell
      activeGroup="information"
      title="Page Builder"
      description="Create, edit and manage custom website content pages."
    >
      <main className="builder">
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">INFORMATION CENTER / PAGE BUILDER</span>
            <h2>Website Page Studio</h2>
            <p>
              Create and organize custom pages for your website. Save
              unfinished content as drafts and publish pages when they are
              ready.
            </p>
          </div>

          <div className="stats">
            <div className="stat-card">
              <span className="stat-icon">▤</span>
              <strong>{pages.length}</strong>
              <small>Total Pages</small>
            </div>

            <div className="stat-card">
              <span className="stat-icon">●</span>
              <strong>{publishedCount}</strong>
              <small>Published</small>
            </div>

            <div className="stat-card">
              <span className="stat-icon">◷</span>
              <strong>{draftCount}</strong>
              <small>Drafts</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errors[params.error] || "পেজের কাজ সম্পন্ন করা যায়নি।"}
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            {successMessages[params.success] || "কাজ সফলভাবে সম্পন্ন হয়েছে।"}
          </div>
        )}

        <section className="panel create-panel">
          <div className="panel-heading">
            <div className="heading-icon">＋</div>
            <div>
              <span className="eyebrow">NEW CONTENT</span>
              <h2>Create a New Page</h2>
              <p>Enter the page details and choose its publishing status.</p>
            </div>
          </div>

          <form action={createPage} className="page-form">
            <label>
              Page Title
              <input
                name="title"
                required
                maxLength={160}
                placeholder="e.g. About Us"
              />
            </label>

            <label>
              URL Slug
              <input
                name="slug"
                required
                maxLength={140}
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="e.g. about-us"
              />
              <small>
                Only lowercase letters, numbers and hyphens are allowed.
              </small>
            </label>

            <label>
              Short Excerpt
              <textarea
                name="excerpt"
                rows={3}
                maxLength={1000}
                placeholder="Write a short introduction for this page..."
              />
            </label>

            <label>
              Page Content
              <textarea
                name="content"
                rows={9}
                required
                maxLength={50000}
                placeholder="Write your page content here..."
              />
              <small>
                Content is stored as plain text. HTML and scripts are not
                executed.
              </small>
            </label>

            <label>
              Publishing Status
              <select name="status" defaultValue="draft">
                <option value="draft">Save as Draft</option>
                <option value="published">Publish Page</option>
              </select>
            </label>

            <button className="primary-button" type="submit">
              Create Page
            </button>
          </form>
        </section>

        <section className="saved-section">
          <div className="saved-heading">
            <div>
              <span className="eyebrow">CONTENT LIBRARY</span>
              <h2>Existing Pages</h2>
              <p>Review, edit or remove previously created pages.</p>
            </div>

            <span className="total-count">
              {pages.length} {pages.length === 1 ? "PAGE" : "PAGES"}
            </span>
          </div>

          {pages.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">▤</div>
              <strong>No pages created yet</strong>
              <p>
                Your saved content pages will appear here after you create
                your first page.
              </p>
            </div>
          ) : (
            <div className="page-list">
              {pages.map((page) => (
                <details className="page-card" key={page.id}>
                  <summary className="page-summary">
                    <div className="page-info">
                      <div className="page-symbol">▤</div>

                      <div className="page-title">
                        <h3>{page.title}</h3>
                        <span>/{page.slug}</span>
                      </div>
                    </div>

                    <div className="page-summary-meta">
                      <span className={`status ${page.status}`}>
                        {page.status}
                      </span>
                      <span className="expand-label">Edit Details</span>
                    </div>
                  </summary>

                  <div className="page-details">
                    <div className="page-dates">
                      <span>
                        Last updated:{" "}
                        {page.updatedAt.toLocaleDateString("en-IN")}
                      </span>

                      {page.publishedAt && (
                        <span>
                          Published:{" "}
                          {page.publishedAt.toLocaleDateString("en-IN")}
                        </span>
                      )}
                    </div>

                    <form action={updatePage} className="page-form edit-form">
                      <input type="hidden" name="id" value={page.id} />

                      <label>
                        Page Title
                        <input
                          name="title"
                          required
                          maxLength={160}
                          defaultValue={page.title}
                        />
                      </label>

                      <label>
                        URL Slug
                        <input
                          name="slug"
                          required
                          maxLength={140}
                          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                          defaultValue={page.slug}
                        />
                      </label>

                      <label>
                        Short Excerpt
                        <textarea
                          name="excerpt"
                          rows={3}
                          maxLength={1000}
                          defaultValue={page.excerpt || ""}
                        />
                      </label>

                      <label>
                        Page Content
                        <textarea
                          name="content"
                          rows={8}
                          required
                          maxLength={50000}
                          defaultValue={page.content}
                        />
                        <small>
                          Plain text content. Scripts are not executed.
                        </small>
                      </label>

                      <label>
                        Publishing Status
                        <select name="status" defaultValue={page.status}>
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                        </select>
                      </label>

                      <button className="primary-button" type="submit">
                        Save Page Changes
                      </button>
                    </form>

                    <div className="delete-area">
                      <div>
                        <strong>Delete this page</strong>
                        <small>
                          This permanently removes the saved content page.
                        </small>
                      </div>

                      <form action={deletePage}>
                        <input type="hidden" name="id" value={page.id} />
                        <button className="delete-button" type="submit">
                          Delete Page
                        </button>
                      </form>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
      </main>

      <style>{`
        .builder {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          color: #eaf4ff;
          display: grid;
          gap: 22px;
        }

        .hero,
        .panel {
          padding: 22px;
          border: 1px solid #263e57;
          border-radius: 18px;
          background: #0d1c30;
        }

        .hero {
          background:
            radial-gradient(circle at 90% 10%, #22d3ee18, transparent 35%),
            linear-gradient(125deg, #10243e, #0b182b);
        }

        .eyebrow {
          display: block;
          color: #22d3ee;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
          line-height: 1.5;
        }

        .hero h2 {
          margin: 9px 0;
          font-size: 24px;
          letter-spacing: -0.5px;
        }

        .hero-content p,
        .panel-heading p,
        .saved-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.8;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin-top: 22px;
        }

        .stat-card {
          display: grid;
          gap: 6px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #09182a;
        }

        .stat-icon {
          color: #22d3ee;
          font-size: 17px;
        }

        .stat-card strong {
          color: #eaf4ff;
          font-size: 22px;
        }

        .stat-card small {
          color: #91a8c2;
          font-size: 10px;
        }

        .panel-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 17px;
          border-bottom: 1px solid #263b55;
        }

        .heading-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #24576c;
          border-radius: 12px;
          background: #123247;
          color: #22d3ee;
          font-size: 24px;
        }

        .panel-heading h2,
        .saved-heading h2 {
          margin: 5px 0;
          font-size: 18px;
        }

        .page-form {
          display: grid;
          gap: 15px;
          margin-top: 18px;
        }

        .page-form label {
          display: grid;
          gap: 7px;
          color: #c4d3e5;
          font-size: 12px;
          font-weight: 650;
        }

        .page-form input,
        .page-form textarea,
        .page-form select {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font-family: inherit;
          font-size: 13px;
          font-weight: 400;
        }

        .page-form input:focus,
        .page-form textarea:focus,
        .page-form select:focus {
          border-color: #22d3ee;
          box-shadow: 0 0 0 2px #22d3ee17;
        }

        .page-form textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .page-form label small {
          color: #8199b4;
          font-size: 10px;
          font-weight: 400;
          line-height: 1.6;
        }

        .primary-button {
          min-height: 46px;
          padding: 12px 18px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 12px;
          font-weight: 900;
          cursor: pointer;
        }

        .primary-button:hover {
          filter: brightness(1.07);
        }

        .notice {
          padding: 13px 15px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
        }

        .notice.error {
          color: #ffb3bd;
          background: #351b29;
          border: 1px solid #71394b;
        }

        .notice.success {
          color: #8af0c9;
          background: #10372f;
          border: 1px solid #286b5b;
        }

        .saved-section {
          display: grid;
          gap: 15px;
        }

        .saved-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .total-count {
          padding: 7px 10px;
          border: 1px solid #29445d;
          border-radius: 8px;
          background: #102238;
          color: #a9c7dc;
          font-size: 9px;
          font-weight: 850;
          white-space: nowrap;
        }

        .empty {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 32px 18px;
          border: 1px dashed #38516a;
          border-radius: 14px;
          background: #0d1c30;
          text-align: center;
        }

        .empty-icon {
          color: #22d3ee;
          font-size: 27px;
        }

        .empty strong {
          color: #eaf4ff;
          font-size: 13px;
        }

        .empty p {
          max-width: 300px;
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .page-list {
          display: grid;
          gap: 11px;
        }

        .page-card {
          overflow: hidden;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #0d1c30;
        }

        .page-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 15px;
          cursor: pointer;
          list-style: none;
        }

        .page-summary::-webkit-details-marker {
          display: none;
        }

        .page-info {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .page-symbol {
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #24536a;
          border-radius: 11px;
          background: #123247;
          color: #22d3ee;
          font-size: 17px;
        }

        .page-title {
          min-width: 0;
        }

        .page-title h3 {
          margin: 0 0 5px;
          color: #eaf4ff;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .page-title span {
          color: #91a8c2;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .page-summary-meta {
          display: grid;
          justify-items: end;
          gap: 7px;
          flex-shrink: 0;
        }

        .status {
          padding: 5px 8px;
          border-radius: 7px;
          font-size: 9px;
          font-weight: 850;
          text-transform: uppercase;
        }

        .status.draft {
          color: #f4d58a;
          background: #493b20;
        }

        .status.published {
          color: #8af0c9;
          background: #10372f;
        }

        .expand-label {
          color: #7fdff0;
          font-size: 10px;
        }

        .page-details {
          padding: 15px;
          border-top: 1px solid #263b55;
          background: #09182a;
        }

        .page-dates {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 15px;
          color: #8199b4;
          font-size: 10px;
        }

        .edit-form {
          padding-bottom: 18px;
        }

        .delete-area {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding-top: 16px;
          border-top: 1px solid #3b2c3a;
        }

        .delete-area div {
          display: grid;
          gap: 5px;
        }

        .delete-area strong {
          color: #ffb2bb;
          font-size: 12px;
        }

        .delete-area small {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.5;
        }

        .delete-button {
          min-height: 39px;
          padding: 9px 14px;
          border: 1px solid #78404c;
          border-radius: 9px;
          background: #351b29;
          color: #ffb2bb;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .delete-button:hover {
          background: #492331;
        }

        @media (max-width: 480px) {
          .builder {
            gap: 17px;
          }

          .hero,
          .panel {
            padding: 16px;
            border-radius: 15px;
          }

          .hero h2 {
            font-size: 21px;
          }

          .stats {
            gap: 7px;
          }

          .stat-card {
            padding: 10px;
          }

          .stat-card strong {
            font-size: 19px;
          }

          .stat-card small {
            font-size: 9px;
          }

          .panel-heading h2,
          .saved-heading h2 {
            font-size: 16px;
          }

          .page-summary {
            padding: 12px;
          }

          .page-details {
            padding: 12px;
          }

          .delete-area {
            align-items: flex-start;
          }

          .delete-area form {
            width: 100%;
          }

          .delete-button {
            width: 100%;
          }
        }
      `}</style>
    </AdminShell>
  );
}
