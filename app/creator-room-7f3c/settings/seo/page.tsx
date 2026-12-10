
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/settings/seo";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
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

function getSeoStatus(item: {
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  canonicalUrl: string | null;
}) {
  const checks = [
    Boolean(item.seoTitle),
    Boolean(item.seoDescription),
    Boolean(item.seoKeywords),
    Boolean(item.canonicalUrl),
  ];

  const completed = checks.filter(Boolean).length;

  return {
    completed,
    total: checks.length,
    ready: completed === checks.length,
    configured: completed > 0,
    percentage: Math.round((completed / checks.length) * 100),
  };
}

function SeoRecordCard({
  item,
  type,
}: {
  item: {
    id: string;
    name: string;
    slug: string;
    seoTitle: string | null;
    seoDescription: string | null;
    seoKeywords: string | null;
    canonicalUrl: string | null;
    statusLabel: string;
  };
  type: "product" | "page";
}) {
  const status = getSeoStatus(item);

  return (
    <article className="record-card">
      <div className="record-top">
        <div className="record-info">
          <div className={`record-symbol ${type}`}>
            {type === "product" ? "P" : "W"}
          </div>

          <div className="record-name">
            <h3>{item.name}</h3>
            <p>
              {type === "product" ? "/products/" : "/"}
              {item.slug}
            </p>
            <span className="publish-label">{item.statusLabel}</span>
          </div>
        </div>

        <span className={`seo-status ${status.ready ? "ready" : status.configured ? "partial" : "missing"}`}>
          {status.ready
            ? "Complete"
            : status.configured
              ? "Incomplete"
              : "Not configured"}
        </span>
      </div>

      <div className="progress-area">
        <div className="progress-label">
          <span>SEO completion</span>
          <strong>{status.percentage}%</strong>
        </div>
        <div className="progress-track">
          <div
            className="progress-value"
            style={{ width: `${status.percentage}%` }}
          />
        </div>
        <div className="check-list">
          <span className={item.seoTitle ? "checked" : ""}>Title</span>
          <span className={item.seoDescription ? "checked" : ""}>Description</span>
          <span className={item.seoKeywords ? "checked" : ""}>Keywords</span>
          <span className={item.canonicalUrl ? "checked" : ""}>Canonical</span>
        </div>
      </div>

      <details className="editor">
        <summary>
          <span className="edit-icon">✎</span>
          <span>Edit SEO metadata</span>
          <span className="summary-status">
            {status.completed}/4 fields
          </span>
        </summary>

        <form action={saveSeo} className="seo-form">
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={item.id} />

          <div className="field">
            <div className="field-heading">
              <label htmlFor={`title-${type}-${item.id}`}>SEO Title</label>
              <span>Maximum 70 characters</span>
            </div>
            <input
              id={`title-${type}-${item.id}`}
              name="seoTitle"
              defaultValue={item.seoTitle || ""}
              maxLength={70}
              placeholder="Write a descriptive search title"
            />
          </div>

          <div className="field">
            <div className="field-heading">
              <label htmlFor={`description-${type}-${item.id}`}>
                Meta Description
              </label>
              <span>Maximum 320 characters</span>
            </div>
            <textarea
              id={`description-${type}-${item.id}`}
              name="seoDescription"
              defaultValue={item.seoDescription || ""}
              maxLength={320}
              rows={4}
              placeholder="Describe this content clearly for search visitors..."
            />
          </div>

          <div className="field">
            <div className="field-heading">
              <label htmlFor={`keywords-${type}-${item.id}`}>
                SEO Keywords
              </label>
              <span>Maximum 500 characters</span>
            </div>
            <input
              id={`keywords-${type}-${item.id}`}
              name="seoKeywords"
              defaultValue={item.seoKeywords || ""}
              maxLength={500}
              placeholder="keyword one, keyword two, keyword three"
            />
          </div>

          <div className="field">
            <div className="field-heading">
              <label htmlFor={`canonical-${type}-${item.id}`}>
                Canonical URL
              </label>
              <span>Optional</span>
            </div>
            <input
              id={`canonical-${type}-${item.id}`}
              type="url"
              name="canonicalUrl"
              defaultValue={item.canonicalUrl || ""}
              maxLength={500}
              placeholder="https://yourdomain.com/your-page"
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
  searchParams: Promise<{
    error?: string;
    success?: string;
    q?: string;
  }>;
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
        statuses.reduce((sum, item) => sum + item.percentage, 0) / total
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
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              WEBSITE OPTIMIZATION
            </div>
            <h1>SEO Management</h1>
            <p>
              আপনার Website-এর Products এবং Content Pages-এর
              Search Engine Metadata একটি জায়গা থেকে পরিচালনা করুন।
            </p>
          </div>

          <div className="hero-score">
            <div className="score-ring">
              <strong>{overallScore}%</strong>
              <span>SEO SCORE</span>
            </div>
          </div>
        </section>

        <section className="overview-grid">
          <div className="overview-card">
            <span className="overview-icon cyan">▤</span>
            <div>
              <span>Total Records</span>
              <strong>{total}</strong>
            </div>
          </div>

          <div className="overview-card">
            <span className="overview-icon blue">✎</span>
            <div>
              <span>Configured</span>
              <strong>{configured}</strong>
            </div>
          </div>

          <div className="overview-card">
            <span className="overview-icon green">✓</span>
            <div>
              <span>Fully Complete</span>
              <strong>{complete}</strong>
            </div>
          </div>

          <div className="overview-card">
            <span className="overview-icon orange">!</span>
            <div>
              <span>Needs Attention</span>
              <strong>{attention}</strong>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            <strong>Could not save SEO settings</strong>
            <p>
              {params.error === "invalid"
                ? "তথ্য, Character Limit অথবা Canonical URL পরীক্ষা করে আবার চেষ্টা করুন।"
                : "রেকর্ডটি পাওয়া যায়নি অথবা সংরক্ষণে সমস্যা হয়েছে।"}
            </p>
          </div>
        )}

        {params.success && (
          <div className="notice success" role="status">
            <strong>SEO settings saved successfully</strong>
            <p>আপনার পরিবর্তন ডেটাবেসে সংরক্ষণ করা হয়েছে।</p>
          </div>
        )}

        <section className="search-panel">
          <div className="search-copy">
            <span className="section-kicker">FIND YOUR CONTENT</span>
            <h2>Search SEO Records</h2>
            <p>Product অথবা Page-এর নাম কিংবা slug দিয়ে খুঁজুন।</p>
          </div>

          <form method="GET" className="search-form">
            <div className="search-input-wrap">
              <span>⌕</span>
              <input
                type="search"
                name="q"
                defaultValue={params.q || ""}
                placeholder="Search products and pages..."
              />
            </div>
            <button type="submit">Search</button>
            {query && (
              <a href={PAGE_PATH} className="clear-button">
                Clear
              </a>
            )}
          </form>
        </section>

        <section className="guidelines">
          <div className="guidelines-heading">
            <div>
              <span className="section-kicker">SEO REFERENCE</span>
              <h2>Metadata Guidelines</h2>
              <p>SEO তথ্য সম্পাদনার সময় এই সীমাগুলো অনুসরণ করুন।</p>
            </div>
            <span className="guidelines-mark">i</span>
          </div>

          <div className="guideline-grid">
            <div>
              <strong>70</strong>
              <span>Title characters</span>
            </div>
            <div>
              <strong>320</strong>
              <span>Description characters</span>
            </div>
            <div>
              <strong>500</strong>
              <span>Keywords characters</span>
            </div>
            <div>
              <strong>HTTP/S</strong>
              <span>Canonical URL protocol</span>
            </div>
          </div>
        </section>

        <section className="records-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">PRODUCT MANAGEMENT</span>
              <h2>Product SEO</h2>
              <p>আপনার প্রতিটি Product-এর Search Metadata পরিচালনা করুন।</p>
            </div>
            <span className="record-count">{filteredProducts.length} Products</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="empty-state">
              <span className="empty-symbol">P</span>
              <strong>No Products Found</strong>
              <p>আপনার অনুসন্ধানের সঙ্গে মেলে এমন Product পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="record-list">
              {filteredProducts.map((product) => (
                <SeoRecordCard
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
              <span className="section-kicker">CONTENT MANAGEMENT</span>
              <h2>Website Page SEO</h2>
              <p>Website-এর Content Pages-এর Search Metadata পরিচালনা করুন।</p>
            </div>
            <span className="record-count">{filteredPages.length} Pages</span>
          </div>

          {filteredPages.length === 0 ? (
            <div className="empty-state">
              <span className="empty-symbol page-symbol">W</span>
              <strong>No Pages Found</strong>
              <p>আপনার অনুসন্ধানের সঙ্গে মেলে এমন Page পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="record-list">
              {filteredPages.map((page) => (
                <SeoRecordCard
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

        <section className="integration-note">
          <div className="integration-icon">!</div>
          <div>
            <strong>SEO Metadata এবং Google Indexing</strong>
            <p>
              এই বিভাগে SEO metadata ডেটাবেসে সংরক্ষণ করা হয়।
              Google Search-এ তথ্য দেখানোর জন্য Public Page Metadata,
              Sitemap এবং Robots Configuration-এও সঠিক Integration
              প্রয়োজন। Metadata সংরক্ষণ করলেই Google Ranking বা
              Indexing নিশ্চিত হয় না।
            </p>
          </div>
        </section>
      </main>

      <style>{`
        .seo-page {
          width: 100%;
          max-width: 1080px;
          margin: 0 auto;
          color: #eaf3ff;
          padding-bottom: 30px;
        }

        .hero {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          padding: 27px;
          border: 1px solid #28506b;
          border-radius: 20px;
          background:
            radial-gradient(circle at 85% 15%, #16465b 0, transparent 36%),
            linear-gradient(125deg, #142d49, #0a192c 75%);
        }

        .hero-content {
          max-width: 650px;
        }

        .eyebrow,
        .section-kicker {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #36d8e9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .eyebrow-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #32d7e8;
          box-shadow: 0 0 12px #32d7e8;
        }

        .hero h1 {
          margin: 13px 0 9px;
          font-size: clamp(23px, 4vw, 31px);
          letter-spacing: -.8px;
        }

        .hero p {
          max-width: 570px;
          margin: 0;
          color: #9bb1c9;
          font-size: 12px;
          line-height: 1.8;
        }

        .hero-score {
          display: grid;
          place-items: center;
          width: 118px;
          height: 118px;
          flex-shrink: 0;
          border: 1px solid #2a647b;
          border-radius: 50%;
          background: #0c263b;
        }

        .score-ring {
          display: grid;
          justify-items: center;
          gap: 5px;
        }

        .score-ring strong {
          color: #45dce9;
          font-size: 28px;
        }

        .score-ring span {
          color: #91a9c1;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .overview-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-top: 17px;
        }

        .overview-card {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 16px 13px;
          border: 1px solid #263e57;
          border-radius: 14px;
          background: #0d1c30;
        }

        .overview-icon {
          display: grid;
          place-items: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border-radius: 11px;
          font-size: 17px;
          font-weight: 800;
        }

        .overview-icon.cyan {
          color: #36d8e9;
          background: #123847;
        }

        .overview-icon.blue {
          color: #9abaff;
          background: #1a2d4b;
        }

        .overview-icon.green {
          color: #7ee5b9;
          background: #15382f;
        }

        .overview-icon.orange {
          color: #f1c47c;
          background: #3b2c1c;
        }

        .overview-card div {
          display: grid;
          gap: 5px;
          min-width: 0;
        }

        .overview-card div span {
          color: #91a8c2;
          font-size: 10px;
        }

        .overview-card div strong {
          color: #edf6ff;
          font-size: 23px;
        }

        .notice {
          margin-top: 15px;
          padding: 14px 16px;
          border-radius: 12px;
        }

        .notice strong {
          font-size: 12px;
        }

        .notice p {
          margin: 5px 0 0;
          font-size: 11px;
          line-height: 1.7;
        }

        .notice.error {
          border: 1px solid #824352;
          background: #351d2a;
          color: #ffb8c2;
        }

        .notice.success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .search-panel,
        .guidelines {
          margin-top: 17px;
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 16px;
          background: #0d1c30;
        }

        .search-panel {
          display: grid;
          grid-template-columns: 1fr 1.25fr;
          align-items: center;
          gap: 20px;
        }

        .search-copy h2,
        .guidelines-heading h2 {
          margin: 7px 0 5px;
          font-size: 16px;
        }

        .search-copy p,
        .guidelines-heading p {
          margin: 0;
          color: #8fa7c0;
          font-size: 11px;
          line-height: 1.7;
        }

        .search-form {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .search-input-wrap {
          display: flex;
          align-items: center;
          flex: 1;
          min-width: 130px;
          min-height: 44px;
          padding: 0 12px;
          border: 1px solid #304761;
          border-radius: 10px;
          background: #081629;
        }

        .search-input-wrap span {
          color: #39d5e6;
          font-size: 22px;
        }

        .search-input-wrap input {
          width: 100%;
          min-width: 0;
          padding: 0 8px;
          border: 0;
          outline: none;
          background: transparent;
          color: #edf5ff;
          font-size: 11px;
        }

        .search-form button,
        .save-area button {
          min-height: 44px;
          padding: 0 17px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg, #72e5db, #76a9ff);
          color: #061526;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .clear-button {
          display: inline-flex;
          align-items: center;
          padding: 0 8px;
          color: #9ab7d4;
          font-size: 11px;
          text-decoration: none;
        }

        .guidelines {
          background: linear-gradient(120deg, #102638, #0d1c30);
          border-color: #285064;
        }

        .guidelines-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .guidelines-mark {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border: 1px solid #286078;
          border-radius: 11px;
          color: #36d8e9;
          background: #102e43;
          font-weight: 800;
        }

        .guideline-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-top: 17px;
        }

        .guideline-grid > div {
          display: grid;
          gap: 6px;
          padding: 12px;
          border: 1px solid #29445a;
          border-radius: 11px;
          background: #0a192b;
        }

        .guideline-grid strong {
          color: #36d8e9;
          font-size: 17px;
        }

        .guideline-grid span {
          color: #91a8c2;
          font-size: 10px;
        }

        .records-section {
          margin-top: 29px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 15px;
        }

        .section-heading h2 {
          margin: 7px 0 5px;
          font-size: 20px;
        }

        .section-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .record-count {
          flex-shrink: 0;
          padding: 7px 11px;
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

        .record-card {
          overflow: hidden;
          border: 1px solid #263e57;
          border-radius: 15px;
          background: #0d1c30;
        }

        .record-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 17px;
        }

        .record-info {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .record-symbol {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border: 1px solid #285064;
          border-radius: 12px;
          background: #102b40;
          color: #36d8e9;
          font-size: 14px;
          font-weight: 900;
        }

        .record-symbol.page {
          border-color: #3a4c75;
          background: #1c2844;
          color: #a9c2ff;
        }

        .record-name {
          min-width: 0;
        }

        .record-name h3 {
          overflow-wrap: anywhere;
          margin: 0 0 5px;
          color: #eaf4ff;
          font-size: 13px;
        }

        .record-name p {
          overflow-wrap: anywhere;
          margin: 0 0 5px;
          color: #8fa7c0;
          font-size: 10px;
        }

        .publish-label {
          color: #6f8ba7;
          font-size: 9px;
        }

        .seo-status {
          flex-shrink: 0;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .seo-status.ready {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .seo-status.partial {
          border: 1px solid #795c34;
          background: #342817;
          color: #f3ca82;
        }

        .seo-status.missing {
          border: 1px solid #70404a;
          background: #351f2a;
          color: #f3a7b3;
        }

        .progress-area {
          padding: 0 17px 16px;
        }

        .progress-label {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          color: #91a8c2;
          font-size: 10px;
        }

        .progress-label strong {
          color: #36d8e9;
        }

        .progress-track {
          height: 6px;
          overflow: hidden;
          border-radius: 10px;
          background: #20344a;
        }

        .progress-value {
          height: 100%;
          border-radius: 10px;
          background: linear-gradient(90deg, #35d8e7, #70e6c9);
        }

        .check-list {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 11px;
        }

        .check-list span {
          padding: 5px 8px;
          border: 1px solid #3a4350;
          border-radius: 7px;
          color: #8297ad;
          background: #101e30;
          font-size: 9px;
        }

        .check-list span.checked {
          border-color: #286b5b;
          color: #8af0c9;
          background: #10372f;
        }

        .editor {
          border-top: 1px solid #263e57;
        }

        .editor summary {
          display: flex;
          align-items: center;
          gap: 9px;
          min-height: 48px;
          padding: 0 17px;
          color: #b8cce0;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          list-style: none;
        }

        .editor summary::-webkit-details-marker {
          display: none;
        }

        .editor summary:hover {
          background: #11243a;
        }

        .edit-icon {
          display: grid;
          place-items: center;
          width: 25px;
          height: 25px;
          border-radius: 7px;
          background: #12374a;
          color: #36d8e9;
          font-size: 14px;
        }

        .summary-status {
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

        .field {
          display: grid;
          gap: 8px;
        }

        .field-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 7px;
        }

        .field label {
          color: #c3d3e5;
          font-size: 11px;
          font-weight: 800;
        }

        .field-heading span {
          color: #718ba6;
          font-size: 9px;
        }

        .field input,
        .field textarea {
          box-sizing: border-box;
          width: 100%;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #071527;
          color: #edf5ff;
          font: inherit;
          font-size: 11px;
        }

        .field textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .field input:focus,
        .field textarea:focus {
          border-color: #36d8e9;
          box-shadow: 0 0 0 2px #36d8e91a;
        }

        .save-area {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding-top: 13px;
          border-top: 1px solid #263e57;
        }

        .save-area p {
          margin: 0;
          color: #8199b2;
          font-size: 10px;
        }

        .save-area button {
          min-width: 150px;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 32px 15px;
          border: 1px dashed #38516a;
          border-radius: 14px;
          background: #0d1c30;
          text-align: center;
        }

        .empty-symbol {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: #123847;
          color: #36d8e9;
          font-weight: 900;
        }

        .empty-symbol.page-symbol {
          background: #1c2844;
          color: #a9c2ff;
        }

        .empty-state strong {
          color: #dceafa;
          font-size: 13px;
        }

        .empty-state p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
        }

        .integration-note {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-top: 24px;
          padding: 17px;
          border: 1px solid #6b5230;
          border-radius: 14px;
          background: #292317;
        }

        .integration-icon {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          flex-shrink: 0;
          border-radius: 9px;
          background: #49361e;
          color: #f5c875;
          font-weight: 900;
        }

        .integration-note strong {
          color: #f5c875;
          font-size: 11px;
        }

        .integration-note p {
          margin: 7px 0 0;
          color: #d2c2a5;
          font-size: 10px;
          line-height: 1.8;
        }

        @media (max-width: 760px) {
          .overview-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .search-panel {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 520px) {
          .hero {
            padding: 19px;
          }

          .hero-score {
            width: 83px;
            height: 83px;
          }

          .score-ring strong {
            font-size: 21px;
          }

          .score-ring span {
            font-size: 7px;
          }

          .overview-card {
            padding: 12px 10px;
            gap: 9px;
          }

          .overview-icon {
            width: 33px;
            height: 33px;
          }

          .overview-card div span {
            font-size: 9px;
          }

          .overview-card div strong {
            font-size: 20px;
          }

          .guideline-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .record-top {
            align-items: flex-start;
            padding: 14px;
          }

          .seo-status {
            font-size: 8px;
          }

          .section-heading h2 {
            font-size: 17px;
          }

          .save-area {
            align-items: stretch;
          }

          .save-area button {
            width: 100%;
          }
        }

        @media (max-width: 360px) {
          .hero-score {
            width: 70px;
            height: 70px;
          }

          .hero-score strong {
            font-size: 18px;
          }

          .record-top {
            flex-direction: column;
          }
        }
      `}</style>
    </AdminShell>
  );
}
