
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/information/content";

type PageStatus = "draft" | "published" | "archived";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function validStatus(value: string): value is PageStatus {
  return ["draft", "published", "archived"].includes(value);
}

function validatePage(data: {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  status: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  canonicalUrl: string;
}) {
  if (
    !data.title ||
    data.title.length > 180 ||
    !validSlug(data.slug) ||
    data.slug.length > 180 ||
    data.excerpt.length > 2000 ||
    !data.content ||
    data.content.length > 100000 ||
    !validStatus(data.status) ||
    data.seoTitle.length > 180 ||
    data.seoDescription.length > 1000 ||
    data.seoKeywords.length > 1000
  ) {
    return false;
  }

  if (data.canonicalUrl) {
    try {
      const url = new URL(data.canonicalUrl);
      if (!["http:", "https:"].includes(url.protocol)) return false;
    } catch {
      return false;
    }
  }

  return true;
}

function readPageData(formData: FormData) {
  return {
    title: readText(formData, "title"),
    slug: readText(formData, "slug").toLowerCase(),
    excerpt: readText(formData, "excerpt"),
    content: readText(formData, "content"),
    status: readText(formData, "status"),
    seoTitle: readText(formData, "seoTitle"),
    seoDescription: readText(formData, "seoDescription"),
    seoKeywords: readText(formData, "seoKeywords"),
    canonicalUrl: readText(formData, "canonicalUrl"),
  };
}

async function createPage(formData: FormData) {
  "use server";

  await requireAdmin();

  const data = readPageData(formData);

  if (!validatePage(data)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  try {
    await prisma.contentPage.create({
      data: {
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt || null,
        content: data.content,
        status: data.status,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        seoKeywords: data.seoKeywords || null,
        canonicalUrl: data.canonicalUrl || null,
        publishedAt:
          data.status === "published" ? new Date() : null,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  revalidatePath("/");
  redirect(`${PAGE_PATH}?success=created`);
}

async function updatePage(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = readText(formData, "id");
  const data = readPageData(formData);

  if (!id || !validatePage(data)) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const existing = await prisma.contentPage.findUnique({
    where: { id },
    select: {
      id: true,
      publishedAt: true,
    },
  });

  if (!existing) {
    redirect(`${PAGE_PATH}?error=missing`);
  }

  try {
    await prisma.contentPage.update({
      where: { id },
      data: {
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt || null,
        content: data.content,
        status: data.status,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        seoKeywords: data.seoKeywords || null,
        canonicalUrl: data.canonicalUrl || null,
        publishedAt:
          data.status === "published"
            ? existing.publishedAt || new Date()
            : null,
      },
    });
  } catch {
    redirect(`${PAGE_PATH}?error=duplicate`);
  }

  revalidatePath(PAGE_PATH);
  revalidatePath("/");
  redirect(`${PAGE_PATH}?success=updated`);
}

async function deletePage(formData: FormData) {
  "use server";

  await requireAdmin();

  const id = readText(formData, "id");

  if (!id) {
    redirect(`${PAGE_PATH}?error=missing`);
  }

  const existing = await prisma.contentPage.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    redirect(`${PAGE_PATH}?error=missing`);
  }

  await prisma.contentPage.delete({
    where: { id },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath("/");
  redirect(`${PAGE_PATH}?success=deleted`);
}

const errorMessages: Record<string, string> = {
  invalid: "তথ্যগুলো সঠিকভাবে পূরণ করুন। Slug, Status এবং URL যাচাই করুন।",
  duplicate: "এই Slug ইতিমধ্যে ব্যবহার করা হয়েছে। অন্য Slug দিন।",
  missing: "পেজটি খুঁজে পাওয়া যায়নি।",
};

const successMessages: Record<string, string> = {
  created: "নতুন Content Page তৈরি হয়েছে।",
  updated: "Content Page সফলভাবে আপডেট হয়েছে।",
  deleted: "Content Page মুছে ফেলা হয়েছে।",
};

function statusLabel(status: string) {
  if (status === "published") return "Published";
  if (status === "archived") return "Archived";
  return "Draft";
}

function toDate(date: Date) {
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function ContentManagement({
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
  });

  const publishedCount = pages.filter(
    (page) => page.status === "published"
  ).length;

  const draftCount = pages.filter(
    (page) => page.status === "draft"
  ).length;

  const archivedCount = pages.filter(
    (page) => page.status === "archived"
  ).length;

  return (
    <AdminShell
      activeGroup="information"
      title="Content Management"
      description="Create, edit, publish and organize website content pages."
    >
      <main className="cm-page">
        <section className="cm-hero">
          <span className="cm-eyebrow">WEBSITE CONTENT WORKSPACE</span>
          <h2>Content Management</h2>
          <p>
            Website-এর Information Page, Legal Page, Custom Content
            এবং SEO Information এক জায়গা থেকে পরিচালনা করুন।
          </p>

          <div className="cm-stats">
            <div>
              <strong>{pages.length}</strong>
              <span>Total Pages</span>
            </div>
            <div>
              <strong>{publishedCount}</strong>
              <span>Published</span>
            </div>
            <div>
              <strong>{draftCount}</strong>
              <span>Drafts</span>
            </div>
            <div>
              <strong>{archivedCount}</strong>
              <span>Archived</span>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="cm-message cm-error" role="alert">
            {errorMessages[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="cm-message cm-success" role="status">
            {successMessages[params.success] || "পরিবর্তন সংরক্ষিত হয়েছে।"}
          </div>
        )}

        <section className="cm-panel">
          <div className="cm-section-heading">
            <div>
              <span className="cm-eyebrow">CREATE NEW CONTENT</span>
              <h2>Create Website Page</h2>
            </div>
            <span className="cm-section-number">01</span>
          </div>

          <form action={createPage} className="cm-form">
            <label>
              Page Title
              <input
                name="title"
                required
                maxLength={180}
                placeholder="Example: About Us"
              />
            </label>

            <label>
              Page Slug
              <input
                name="slug"
                required
                maxLength={180}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="about-us"
              />
              <small>
                শুধু ছোট হাতের English Letter, Number এবং Hyphen ব্যবহার করুন।
              </small>
            </label>

            <label>
              Short Description
              <textarea
                name="excerpt"
                rows={3}
                maxLength={2000}
                placeholder="Write a short introduction for this page..."
              />
            </label>

            <label>
              Page Content
              <textarea
                name="content"
                rows={12}
                required
                maxLength={100000}
                placeholder="Write your website page content here..."
              />
              <small>
                এখানে Plain Text Content সংরক্ষিত হবে। এটি নিজে থেকে HTML
                বা JavaScript হিসেবে চালানো হবে না।
              </small>
            </label>

            <div className="cm-divider" />

            <div className="cm-section-heading">
              <div>
                <span className="cm-eyebrow">SEARCH ENGINE OPTIMIZATION</span>
                <h3>SEO Information</h3>
              </div>
            </div>

            <label>
              SEO Title
              <input
                name="seoTitle"
                maxLength={180}
                placeholder="Search engine title"
              />
            </label>

            <label>
              SEO Description
              <textarea
                name="seoDescription"
                rows={3}
                maxLength={1000}
                placeholder="Describe this page for search engines..."
              />
            </label>

            <label>
              SEO Keywords
              <input
                name="seoKeywords"
                maxLength={1000}
                placeholder="website, information, dimension nexus"
              />
            </label>

            <label>
              Canonical URL
              <input
                name="canonicalUrl"
                type="url"
                placeholder="https://example.com/about-us"
              />
            </label>

            <div className="cm-divider" />

            <label>
              Publication Status
              <select name="status" defaultValue="draft">
                <option value="draft">Save as Draft</option>
                <option value="published">Publish Page</option>
                <option value="archived">Archive Page</option>
              </select>
            </label>

            <button className="cm-primary-button" type="submit">
              Create Content Page
            </button>
          </form>
        </section>

        <section className="cm-panel">
          <div className="cm-section-heading">
            <div>
              <span className="cm-eyebrow">CONTENT LIBRARY</span>
              <h2>Existing Website Pages</h2>
              <p className="cm-muted">
                প্রতিটি পেজ আলাদাভাবে সম্পাদনা ও পরিচালনা করুন।
              </p>
            </div>
            <span className="cm-count">{pages.length} Pages</span>
          </div>

          {pages.length === 0 ? (
            <div className="cm-empty">
              <div className="cm-empty-icon">▤</div>
              <h3>No Content Pages Yet</h3>
              <p>
                প্রথম Website Content Page তৈরি করলে সেটি এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="cm-list">
              {pages.map((page) => (
                <article className="cm-card" key={page.id}>
                  <div className="cm-card-top">
                    <div className="cm-card-title">
                      <span className={`cm-status ${page.status}`}>
                        {statusLabel(page.status)}
                      </span>
                      <h3>{page.title}</h3>
                      <span className="cm-slug">/{page.slug}</span>
                    </div>

                    <div className="cm-updated">
                      <small>Last Updated</small>
                      <strong>{toDate(page.updatedAt)}</strong>
                    </div>
                  </div>

                  {page.excerpt && (
                    <p className="cm-excerpt">{page.excerpt}</p>
                  )}

                  <div className="cm-card-meta">
                    <span>
                      Created: {toDate(page.createdAt)}
                    </span>
                    <span>
                      {page.publishedAt
                        ? `Published: ${toDate(page.publishedAt)}`
                        : "Not published"}
                    </span>
                  </div>

                  <details className="cm-edit">
                    <summary>Edit Content Page</summary>

                    <form action={updatePage} className="cm-form cm-edit-form">
                      <input
                        type="hidden"
                        name="id"
                        value={page.id}
                      />

                      <label>
                        Page Title
                        <input
                          name="title"
                          required
                          maxLength={180}
                          defaultValue={page.title}
                        />
                      </label>

                      <label>
                        Page Slug
                        <input
                          name="slug"
                          required
                          maxLength={180}
                          pattern="[a-z0-9]+(-[a-z0-9]+)*"
                          defaultValue={page.slug}
                        />
                      </label>

                      <label>
                        Short Description
                        <textarea
                          name="excerpt"
                          rows={3}
                          maxLength={2000}
                          defaultValue={page.excerpt || ""}
                        />
                      </label>

                      <label>
                        Page Content
                        <textarea
                          name="content"
                          rows={10}
                          required
                          maxLength={100000}
                          defaultValue={page.content}
                        />
                      </label>

                      <div className="cm-divider" />

                      <span className="cm-eyebrow">SEO INFORMATION</span>

                      <label>
                        SEO Title
                        <input
                          name="seoTitle"
                          maxLength={180}
                          defaultValue={page.seoTitle || ""}
                        />
                      </label>

                      <label>
                        SEO Description
                        <textarea
                          name="seoDescription"
                          rows={3}
                          maxLength={1000}
                          defaultValue={page.seoDescription || ""}
                        />
                      </label>

                      <label>
                        SEO Keywords
                        <input
                          name="seoKeywords"
                          maxLength={1000}
                          defaultValue={page.seoKeywords || ""}
                        />
                      </label>

                      <label>
                        Canonical URL
                        <input
                          name="canonicalUrl"
                          type="url"
                          defaultValue={page.canonicalUrl || ""}
                        />
                      </label>

                      <label>
                        Publication Status
                        <select
                          name="status"
                          defaultValue={page.status}
                        >
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                          <option value="archived">Archived</option>
                        </select>
                      </label>

                      <button className="cm-primary-button" type="submit">
                        Save Page Changes
                      </button>
                    </form>
                  </details>

                  <details className="cm-delete">
                    <summary>Delete Content Page</summary>
                    <p>
                      এই পেজটি স্থায়ীভাবে মুছে যাবে। এই কাজ ফিরিয়ে আনা যাবে না।
                    </p>
                    <form action={deletePage}>
                      <input
                        type="hidden"
                        name="id"
                        value={page.id}
                      />
                      <button className="cm-danger-button" type="submit">
                        Confirm Delete
                      </button>
                    </form>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="cm-footnote">
          Content Database-এ সংরক্ষিত হচ্ছে। Public Website-এ পেজ দেখানোর
          জন্য সংশ্লিষ্ট Public Page Rendering Integration প্রয়োজন।
        </p>
      </main>

      <style>{`
        .cm-page {
          max-width: 1000px;
          margin: 0 auto;
          padding-bottom: 25px;
          color: #eaf4ff;
        }

        .cm-hero, .cm-panel {
          padding: 21px;
          margin-bottom: 18px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .cm-hero {
          background: linear-gradient(125deg,#102943,#0b182b);
        }

        .cm-eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .cm-hero h2, .cm-panel h2 {
          margin: 9px 0 12px;
          font-size: 20px;
        }

        .cm-hero p, .cm-muted {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .cm-stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 10px;
          margin-top: 20px;
        }

        .cm-stats div {
          display: grid;
          gap: 5px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #09182a;
        }

        .cm-stats strong {
          color: #70e4e1;
          font-size: 22px;
        }

        .cm-stats span {
          color: #91a8c2;
          font-size: 10px;
        }

        .cm-section-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
        }

        .cm-section-heading h2 {
          margin-bottom: 5px;
        }

        .cm-section-heading h3 {
          margin: 8px 0;
          font-size: 17px;
        }

        .cm-section-number, .cm-count {
          padding: 7px 11px;
          border: 1px solid #28516a;
          border-radius: 10px;
          background: #102b40;
          color: #8be7f4;
          font-size: 10px;
          font-weight: 800;
        }

        .cm-form {
          display: grid;
          gap: 15px;
        }

        .cm-form label {
          display: grid;
          gap: 8px;
          color: #c2d1e1;
          font-size: 12px;
          font-weight: 700;
        }

        .cm-form input, .cm-form textarea, .cm-form select {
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

        .cm-form input:focus, .cm-form textarea:focus,
        .cm-form select:focus {
          border-color: #22d3ee;
        }

        .cm-form textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .cm-form small {
          color: #7f9ab5;
          font-size: 10px;
          line-height: 1.6;
          font-weight: 400;
        }

        .cm-divider {
          height: 1px;
          margin: 7px 0;
          background: #263d54;
        }

        .cm-primary-button {
          min-height: 47px;
          padding: 12px 17px;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
          font-size: 12px;
          font-weight: 900;
          cursor: pointer;
        }

        .cm-primary-button:hover {
          filter: brightness(1.07);
        }

        .cm-message {
          padding: 13px 15px;
          margin-bottom: 16px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
        }

        .cm-error {
          color: #ffb3bd;
          background: #4b1e2a;
          border: 1px solid #8c4554;
        }

        .cm-success {
          color: #8af0c9;
          background: #10372f;
          border: 1px solid #286b5b;
        }

        .cm-empty {
          padding: 40px 15px;
          text-align: center;
          border: 1px dashed #34516b;
          border-radius: 13px;
          background: #09182a;
        }

        .cm-empty-icon {
          display: grid;
          place-items: center;
          width: 48px;
          height: 48px;
          margin: 0 auto 12px;
          border-radius: 14px;
          background: #123448;
          color: #69e3e2;
          font-size: 23px;
        }

        .cm-empty h3 {
          margin: 0 0 8px;
          font-size: 15px;
        }

        .cm-empty p {
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.6;
        }

        .cm-list {
          display: grid;
          gap: 14px;
        }

        .cm-card {
          min-width: 0;
          padding: 17px;
          border: 1px solid #29445d;
          border-radius: 14px;
          background: #09182a;
        }

        .cm-card-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }

        .cm-card-title {
          min-width: 0;
        }

        .cm-card-title h3 {
          margin: 10px 0 6px;
          font-size: 16px;
          overflow-wrap: anywhere;
        }

        .cm-status {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .cm-status.published {
          color: #8af0c9;
          background: #10372f;
        }

        .cm-status.draft {
          color: #f8d78a;
          background: #40351c;
        }

        .cm-status.archived {
          color: #bdc9d8;
          background: #263447;
        }

        .cm-slug {
          color: #71cbd5;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .cm-updated {
          display: grid;
          flex-shrink: 0;
          gap: 5px;
          text-align: right;
        }

        .cm-updated small, .cm-card-meta {
          color: #829bb5;
          font-size: 10px;
        }

        .cm-updated strong {
          color: #d6e6f5;
          font-size: 10px;
        }

        .cm-excerpt {
          margin: 14px 0;
          color: #a8bdd3;
          font-size: 12px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .cm-card-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px 17px;
          padding-top: 12px;
          border-top: 1px solid #20364c;
        }

        .cm-edit, .cm-delete {
          margin-top: 14px;
          border: 1px solid #29445d;
          border-radius: 10px;
          overflow: hidden;
        }

        .cm-edit summary, .cm-delete summary {
          padding: 13px;
          color: #83e0e2;
          background: #10243a;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .cm-edit[open] summary, .cm-delete[open] summary {
          border-bottom: 1px solid #29445d;
        }

        .cm-edit-form {
          padding: 15px;
        }

        .cm-delete {
          border-color: #68404b;
        }

        .cm-delete summary {
          color: #ff9ba9;
          background: #291d2b;
        }

        .cm-delete p {
          padding: 0 13px;
          color: #d4a8b1;
          font-size: 11px;
          line-height: 1.6;
        }

        .cm-danger-button {
          min-height: 40px;
          margin: 0 13px 13px;
          padding: 9px 14px;
          border: 1px solid #a34b5e;
          border-radius: 9px;
          background: #552331;
          color: #ffd9df;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .cm-footnote {
          padding: 12px 14px;
          border: 1px solid #263d54;
          border-radius: 10px;
          color: #829bb5;
          background: #09182a;
          font-size: 10px;
          line-height: 1.7;
        }

        @media(max-width:600px) {
          .cm-hero, .cm-panel {
            padding: 16px;
          }

          .cm-stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .cm-card {
            padding: 13px;
          }

          .cm-card-top {
            flex-direction: column;
          }

          .cm-updated {
            text-align: left;
          }
        }
      `}</style>
    </AdminShell>
  );
}
