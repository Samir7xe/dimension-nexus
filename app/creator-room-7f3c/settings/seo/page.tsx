import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const PAGE_PATH = "/creator-room-7f3c/settings/seo";

type SearchParams = {
  error?: string;
  success?: string;
  q?: string;
};

type SeoFields = {
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  canonicalUrl: string | null;
};

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function cleanText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validCanonicalUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);

    return (
      ["https:", "http:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

async function saveSeo(formData: FormData) {
  "use server";

  await requireAdmin();

  const type = cleanText(formData.get("type"));
  const id = cleanText(formData.get("id"));
  const seoTitle = cleanText(formData.get("seoTitle"));
  const seoDescription = cleanText(formData.get("seoDescription"));
  const seoKeywords = cleanText(formData.get("seoKeywords"));
  const canonicalUrl = cleanText(formData.get("canonicalUrl"));

  if (
    !id ||
    !["product", "page"].includes(type) ||
    seoTitle.length > 70 ||
    seoDescription.length > 320 ||
    seoKeywords.length > 500 ||
    canonicalUrl.length > 500 ||
    !validCanonicalUrl(canonicalUrl)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const data = {
    seoTitle: seoTitle || null,
    seoDescription: seoDescription || null,
    seoKeywords: seoKeywords || null,
    canonicalUrl: canonicalUrl || null,
  };

  try {
    if (type === "product") {
      await prisma.product.update({
        where: { id },
        data,
      });
    } else {
      await prisma.contentPage.update({
        where: { id },
        data,
      });
    }
  } catch {
    redirect(`${PAGE_PATH}?error=save-failed`);
  }

  revalidatePath(PAGE_PATH);
  revalidatePath("/products");

  redirect(`${PAGE_PATH}?success=saved`);
}

function getSeoStatus(item: SeoFields) {
  const checks = [
    Boolean(item.seoTitle),
    Boolean(item.seoDescription),
    Boolean(item.seoKeywords),
    Boolean(item.canonicalUrl),
  ];

  const completed = checks.filter(Boolean).length;

  return {
    completed,
    ready: completed === 4,
    configured: completed > 0,
    percentage: Math.round((completed / 4) * 100),
  };
}

function SeoEditor({
  item,
  type,
}: {
  item: {
    id: string;
    name: string;
    slug: string;
    statusLabel: string;
  } & SeoFields;
  type: "product" | "page";
}) {
  const status = getSeoStatus(item);

  return (
    <article className="seo-record">
      <div className="record-header">
        <div className="record-info">
          <span className={`record-icon ${type}`}>
            {type === "product" ? "P" : "W"}
          </span>

          <div className="record-name">
            <h3>{item.name}</h3>
            <p>
              {type === "product" ? "/products/" : "/"}
              {item.slug}
            </p>
            <small>{item.statusLabel}</small>
          </div>
        </div>

        <span
          className={`status ${
            status.ready
              ? "complete"
              : status.configured
                ? "partial"
                : "missing"
          }`}
        >
          {status.ready
            ? "Complete"
            : status.configured
              ? "Incomplete"
              : "Not configured"}
        </span>
      </div>

      <div className="progress-area">
        <div className="progress-heading">
          <span>SEO Completion</span>
          <strong>{status.percentage}%</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${status.percentage}%` }}
          />
        </div>

        <div className="field-status">
          <span className={item.seoTitle ? "done" : ""}>Title</span>
          <span className={item.seoDescription ? "done" : ""}>
            Description
          </span>
          <span className={item.seoKeywords ? "done" : ""}>
            Keywords
          </span>
          <span className={item.canonicalUrl ? "done" : ""}>
            Canonical
          </span>
        </div>
      </div>

      <details className="seo-editor">
        <summary>
          <span>✎</span>
          Edit SEO Metadata
          <small>{status.completed}/4 fields</small>
        </summary>

        <form action={saveSeo} className="seo-form">
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={item.id} />

          <div className="form-field">
            <label htmlFor={`title-${type}-${item.id}`}>
              SEO Title
              <small>Maximum 70 characters</small>
            </label>

            <input
              id={`title-${type}-${item.id}`}
              name="seoTitle"
              defaultValue={item.seoTitle || ""}
              maxLength={70}
              placeholder="Write a descriptive search title"
            />
          </div>

          <div className="form-field">
            <label htmlFor={`description-${type}-${item.id}`}>
              Meta Description
              <small>Maximum 320 characters</small>
            </label>

            <textarea
              id={`description-${type}-${item.id}`}
              name="seoDescription"
              defaultValue={item.seoDescription || ""}
              maxLength={320}
              rows={4}
              placeholder="Describe this content for search visitors..."
            />
          </div>

          <div className="form-field">
            <label htmlFor={`keywords-${type}-${item.id}`}>
              SEO Keywords
              <small>Maximum 500 characters</small>
            </label>

            <input
              id={`keywords-${type}-${item.id}`}
              name="seoKeywords"
              defaultValue={item.seoKeywords || ""}
              maxLength={500}
              placeholder="keyword one, keyword two, keyword three"
            />
          </div>

          <div className="form-field">
            <label htmlFor={`canonical-${type}-${item.id}`}>
              Canonical URL
              <small>Optional · HTTP or HTTPS</small>
            </label>

            <input
              id={`canonical-${type}-${item.id}`}
              type="url"
              name="canonicalUrl"
              defaultValue={item.canonicalUrl || ""}
              maxLength={500}
              placeholder="https://dimension-nexus.vercel.app/page"
            />
          </div>

          <div className="save-area">
            <p>আপনার পরিবর্তন ডেটাবেসে সংরক্ষিত হবে।</p>
            <button type="submit">Save SEO Settings</button>
          </div>
        </form>
      </details>
    </article>
  );
}

export default async function SeoManagementPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const query = (params.q || "").trim().toLowerCase();

  const [products, pages] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        seoTitle: true,
        seoDescription: true,
        seoKeywords: true,
        canonicalUrl: true,
        publishStatus: true,
      },
      orderBy: { updatedAt: "desc" },
    }),

    prisma.contentPage.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        seoTitle: true,
        seoDescription: true,
        seoKeywords: true,
        canonicalUrl: true,
        status: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const filteredProducts = products.filter((item) =>
    `${item.name} ${item.slug}`.toLowerCase().includes(query)
  );

  const filteredPages = pages.filter((item) =>
    `${item.title} ${item.slug}`.toLowerCase().includes(query)
  );

  const allRecords = [...products, ...pages];
  const statuses = allRecords.map(getSeoStatus);

  const total = allRecords.length;
  const complete = statuses.filter((item) => item.ready).length;
  const configured = statuses.filter((item) => item.configured).length;
  const attention = total - complete;

  const overallScore = total
    ? Math.round(
        statuses.reduce((sum, item) => sum + item.percentage, 0) /
          total
      )
    : 0;

  return (
    <AdminShell
      activeGroup="settings"
      title="SEO Management"
      description="Manage search metadata and SEO readiness for your website."
    >
      <main className="seo-page">
        <section className="hero">
          <div>
            <span className="eyebrow">WEBSITE OPTIMIZATION</span>
            <h1>SEO Management</h1>
            <p>
              Products এবং Content Pages-এর Search Engine Metadata
              একটি জায়গা থেকে পরিচালনা করুন।
            </p>
          </div>

          <div className="score">
            <strong>{overallScore}%</strong>
            <span>SEO SCORE</span>
          </div>
        </section>

        <section className="overview">
          <div>
            <span>Total Records</span>
            <strong>{total}</strong>
          </div>

          <div>
            <span>Configured</span>
            <strong>{configured}</strong>
          </div>

          <div>
            <span>Complete</span>
            <strong>{complete}</strong>
          </div>

          <div>
            <span>Needs Attention</span>
            <strong>{attention}</strong>
          </div>
        </section>

        {params.error && (
          <div className="message error" role="alert">
            {params.error === "invalid"
              ? "তথ্য, Character Limit অথবা Canonical URL পরীক্ষা করুন।"
              : "রেকর্ডটি পাওয়া যায়নি অথবা সংরক্ষণে সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success && (
          <div className="message success" role="status">
            SEO Settings সফলভাবে সংরক্ষণ করা হয়েছে।
          </div>
        )}

        <section className="search-panel">
          <div>
            <span className="eyebrow">FIND YOUR CONTENT</span>
            <h2>Search SEO Records</h2>
            <p>Product অথবা Page-এর নাম কিংবা slug দিয়ে খুঁজুন।</p>
          </div>

          <form method="GET" className="search-form">
            <input
              type="search"
              name="q"
              defaultValue={params.q || ""}
              placeholder="Search products and pages..."
            />

            <button type="submit">Search</button>

            {query && (
              <a href={PAGE_PATH}>Clear</a>
            )}
          </form>
        </section>

        <section className="records-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PRODUCT MANAGEMENT</span>
              <h2>Product SEO</h2>
              <p>প্রতিটি Product-এর Search Metadata পরিচালনা করুন।</p>
            </div>

            <span className="count">
              {filteredProducts.length} Products
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="empty">
              কোনো Product পাওয়া যায়নি।
            </div>
          ) : (
            <div className="record-list">
              {filteredProducts.map((product) => (
                <SeoEditor
                  key={product.id}
                  type="product"
                  item={{
                    ...product,
                    name: product.name,
                    statusLabel: `Publish status: ${product.publishStatus}`,
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <section className="records-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CONTENT MANAGEMENT</span>
              <h2>Website Page SEO</h2>
              <p>Content Pages-এর Search Metadata পরিচালনা করুন।</p>
            </div>

            <span className="count">
              {filteredPages.length} Pages
            </span>
          </div>

          {filteredPages.length === 0 ? (
            <div className="empty">
              কোনো Content Page পাওয়া যায়নি।
            </div>
          ) : (
            <div className="record-list">
              {filteredPages.map((page) => (
                <SeoEditor
                  key={page.id}
                  type="page"
                  item={{
                    id: page.id,
                    name: page.title,
                    slug: page.slug,
                    seoTitle: page.seoTitle,
                    seoDescription: page.seoDescription,
                    seoKeywords: page.seoKeywords,
                    canonicalUrl: page.canonicalUrl,
                    statusLabel: `Page status: ${page.status}`,
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <section className="note">
          <strong>SEO Metadata এবং Google Indexing</strong>
          <p>
            এখানে SEO metadata ডেটাবেসে সংরক্ষণ করা হয়।
            Google Search-এ সঠিকভাবে দেখানোর জন্য Public Page Metadata,
            Sitemap এবং Robots Configuration-এও Integration প্রয়োজন।
            Metadata সংরক্ষণ করলেই Google Ranking বা Indexing নিশ্চিত হয় না।
          </p>
        </section>
      </main>

      <style>{`
        .seo-page {
          width: 100%;
          max-width: 1080px;
          margin: 0 auto;
          padding-bottom: 30px;
          color: #eaf3ff;
        }

        .hero {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 25px;
          border: 1px solid #28506b;
          border-radius: 20px;
          background:
            radial-gradient(circle at 85% 15%, #16465b 0, transparent 36%),
            linear-gradient(125deg, #142d49, #0a192c 75%);
        }

        .eyebrow {
          color: #36d8e9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .hero h1 {
          margin: 12px 0 8px;
          font-size: clamp(24px, 4vw, 32px);
        }

        .hero p {
          max-width: 580px;
          margin: 0;
          color: #9bb1c9;
          font-size: 12px;
          line-height: 1.8;
        }

        .score {
          display: grid;
          place-items: center;
          align-content: center;
          gap: 5px;
          width: 112px;
          height: 112px;
          flex-shrink: 0;
          border: 1px solid #2a647b;
          border-radius: 50%;
          background: #0c263b;
        }

        .score strong {
          color: #45dce9;
          font-size: 27px;
        }

        .score span {
          color: #91a9c1;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .overview {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 11px;
          margin-top: 16px;
        }

        .overview > div {
          display: grid;
          gap: 8px;
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #0d1c30;
        }

        .overview span {
          color: #91a8c2;
          font-size: 10px;
        }

        .overview strong {
          color: #36d8e9;
          font-size: 23px;
        }

        .message {
          margin-top: 15px;
          padding: 13px 15px;
          border-radius: 11px;
          font-size: 12px;
          line-height: 1.7;
        }

        .message.error {
          border: 1px solid #824352;
          background: #351d2a;
          color: #ffb8c2;
        }

        .message.success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .search-panel {
          display: grid;
          grid-template-columns: 1fr 1.2fr;
          align-items: center;
          gap: 18px;
          margin-top: 18px;
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 15px;
          background: #0d1c30;
        }

        .search-panel h2,
        .section-heading h2 {
          margin: 7px 0 5px;
          font-size: 18px;
        }

        .search-panel p,
        .section-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .search-form {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .search-form input {
          flex: 1;
          min-width: 130px;
          min-height: 43px;
          padding: 0 12px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font-size: 11px;
        }

        .search-form button,
        .save-area button {
          min-height: 43px;
          padding: 0 17px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg, #72e5db, #76a9ff);
          color: #061526;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .search-form a {
          display: inline-flex;
          align-items: center;
          padding: 0 8px;
          color: #9ab7d4;
          font-size: 11px;
          text-decoration: none;
        }

        .records-section {
          margin-top: 27px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }

        .count {
          flex-shrink: 0;
          padding: 7px 10px;
          border: 1px solid #285064;
          border-radius: 20px;
          background: #0b2030;
          color: #36d8e9;
          font-size: 10px;
          font-weight: 800;
        }

        .record-list {
          display: grid;
          gap: 13px;
        }

        .seo-record {
          overflow: hidden;
          border: 1px solid #263e57;
          border-radius: 15px;
          background: #0d1c30;
        }

        .record-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 16px;
        }

        .record-info {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .record-icon {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border: 1px solid #285064;
          border-radius: 12px;
          background: #102b40;
          color: #36d8e9;
          font-weight: 900;
        }

        .record-icon.page {
          border-color: #3a4c75;
          background: #1c2844;
          color: #a9c2ff;
        }

        .record-name {
          min-width: 0;
        }

        .record-name h3 {
          margin: 0 0 5px;
          overflow-wrap: anywhere;
          color: #eaf4ff;
          font-size: 13px;
        }

        .record-name p {
          margin: 0 0 5px;
          overflow-wrap: anywhere;
          color: #8fa7c0;
          font-size: 10px;
        }

        .record-name small {
          color: #6f8ba7;
          font-size: 9px;
        }

        .status {
          flex-shrink: 0;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .status.complete {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .status.partial {
          border: 1px solid #795c34;
          background: #342817;
          color: #f3ca82;
        }

        .status.missing {
          border: 1px solid #70404a;
          background: #351f2a;
          color: #f3a7b3;
        }

        .progress-area {
          padding: 0 16px 15px;
        }

        .progress-heading {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          color: #91a8c2;
          font-size: 10px;
        }

        .progress-heading strong {
          color: #36d8e9;
        }

        .progress-track {
          height: 6px;
          overflow: hidden;
          border-radius: 10px;
          background: #20344a;
        }

        .progress-fill {
          height: 100%;
          border-radius: 10px;
          background: linear-gradient(90deg, #35d8e7, #70e6c9);
        }

        .field-status {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 11px;
        }

        .field-status span {
          padding: 5px 8px;
          border: 1px solid #3a4350;
          border-radius: 7px;
          background: #101e30;
          color: #8297ad;
          font-size: 9px;
        }

        .field-status span.done {
          border-color: #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .seo-editor {
          border-top: 1px solid #263e57;
        }

        .seo-editor summary {
          display: flex;
          align-items: center;
          gap: 9px;
          min-height: 48px;
          padding: 0 16px;
          color: #b8cce0;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          list-style: none;
        }

        .seo-editor summary::-webkit-details-marker {
          display: none;
        }

        .seo-editor summary > span {
          color: #36d8e9;
        }

        .seo-editor summary small {
          margin-left: auto;
          color: #7994ae;
          font-size: 9px;
        }

        .seo-form {
          display: grid;
          gap: 15px;
          padding: 17px;
          border-top: 1px solid #263e57;
          background: #0a192b;
        }

        .form-field {
          display: grid;
          gap: 8px;
        }

        .form-field label {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 7px;
          color: #dceaff;
          font-size: 11px;
          font-weight: 700;
        }

        .form-field label small {
          color: #7f98b1;
          font-size: 9px;
          font-weight: 500;
        }

        .form-field input,
        .form-field textarea {
          width: 100%;
          min-width: 0;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font-family: inherit;
          font-size: 11px;
        }

        .form-field input:focus,
        .form-field textarea:focus,
        .search-form input:focus {
          border-color: #36d8e9;
        }

        .form-field textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .save-area {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 5px;
        }

        .save-area p {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
        }

        .empty {
          padding: 22px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 12px;
          text-align: center;
        }

        .note {
          margin-top: 25px;
          padding: 16px;
          border: 1px solid #6b5230;
          border-radius: 13px;
          background: #292317;
        }

        .note strong {
          color: #f5c875;
          font-size: 11px;
        }

        .note p {
          margin: 8px 0 0;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 650px) {
          .overview {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .search-panel {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 430px) {
          .hero {
            padding: 19px;
          }

          .score {
            width: 82px;
            height: 82px;
          }

          .score strong {
            font-size: 21px;
          }

          .score span {
            font-size: 7px;
          }

          .record-header {
            align-items: flex-start;
          }

          .status {
            font-size: 8px;
          }

          .save-area {
            align-items: stretch;
            flex-direction: column;
          }

          .save-area button {
            width: 100%;
          }
        }
      `}</style>
    </AdminShell>
  );
}
