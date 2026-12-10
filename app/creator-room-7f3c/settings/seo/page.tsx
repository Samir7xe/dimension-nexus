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
      take: 100,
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
      take: 100,
    }),
  ]);

  const filteredProducts = products.filter((item) =>
    `${item.name} ${item.slug}`.toLowerCase().includes(query)
  );

  const filteredPages = pages.filter((item) =>
    `${item.title} ${item.slug}`.toLowerCase().includes(query)
  );

  const allRecords = [...products, ...pages];

  const configured = allRecords.filter(
    (item) => item.seoTitle || item.seoDescription
  ).length;

  const complete = allRecords.filter(
    (item) =>
      item.seoTitle &&
      item.seoDescription &&
      item.canonicalUrl
  ).length;

  const total = allRecords.length;
  const missing = total - configured;

  return (
    <AdminShell
      activeGroup="settings"
      title="SEO Management"
      description="Manage search metadata for products and website pages."
    >
      <main className="seo-page">
        <section className="hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">DIMENSION NEXUS / SEO</span>
              <h2>SEO Control Center</h2>
              <p>
                আপনার Website-এর Product এবং Content Page-এর
                search metadata এক জায়গা থেকে পরিচালনা করুন।
              </p>
            </div>
            <div className="hero-icon">⌕</div>
          </div>

          <div className="stats">
            <div className="stat">
              <span>Total Records</span>
              <strong>{total}</strong>
            </div>
            <div className="stat">
              <span>SEO Configured</span>
              <strong>{configured}</strong>
            </div>
            <div className="stat">
              <span>Fully Configured</span>
              <strong>{complete}</strong>
            </div>
            <div className="stat">
              <span>Needs Attention</span>
              <strong>{missing}</strong>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="message error" role="alert">
            {params.error === "invalid"
              ? "তথ্য সঠিক নয়। Character limit এবং Canonical URL পরীক্ষা করুন।"
              : "SEO তথ্য সংরক্ষণ করা যায়নি। রেকর্ডটি আবার পরীক্ষা করুন।"}
          </div>
        )}

        {params.success && (
          <div className="message success" role="status">
            SEO metadata সফলভাবে সংরক্ষণ করা হয়েছে।
          </div>
        )}

        <section className="search-panel">
          <div>
            <span className="eyebrow">RECORD SEARCH</span>
            <h3>Find SEO Records</h3>
            <p>নাম অথবা slug দিয়ে Product ও Page খুঁজুন।</p>
          </div>

          <form method="GET" className="search-form">
            <input
              type="search"
              name="q"
              defaultValue={params.q || ""}
              placeholder="Search by name or slug..."
            />
            <button type="submit">Search Records</button>
            {query && (
              <a href={PAGE_PATH} className="clear-search">
                Clear Search
              </a>
            )}
          </form>
        </section>

        <section className="guidelines">
          <div className="guideline-heading">
            <span className="guideline-icon">i</span>
            <div>
              <h3>SEO Guidelines</h3>
              <p>Search metadata লেখার জন্য প্রস্তাবিত সীমা।</p>
            </div>
          </div>

          <div className="guideline-grid">
            <div>
              <strong>70</strong>
              <span>Title characters maximum</span>
            </div>
            <div>
              <strong>320</strong>
              <span>Description characters maximum</span>
            </div>
            <div>
              <strong>500</strong>
              <span>Keywords characters maximum</span>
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
              <span className="eyebrow">PRODUCT MANAGEMENT</span>
              <h2>Product SEO</h2>
              <p>প্রতিটি Product-এর search metadata সম্পাদনা করুন।</p>
            </div>
            <span className="count">{filteredProducts.length} Records</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">⌕</span>
              <strong>No Products Found</strong>
              <p>এই অনুসন্ধানের সঙ্গে মেলে এমন Product পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="record-list">
              {filteredProducts.map((product) => {
                const configured = Boolean(
                  product.seoTitle || product.seoDescription
                );

                return (
                  <article className="record-card" key={product.id}>
                    <div className="record-heading">
                      <div className="record-identity">
                        <span className="record-icon">P</span>
                        <div>
                          <h3>{product.name}</h3>
                          <p>/products/{product.slug}</p>
                        </div>
                      </div>

                      <span className={`status ${configured ? "ready" : "pending"}`}>
                        {configured ? "SEO Configured" : "Needs SEO"}
                      </span>
                    </div>

                    <form action={saveSeo} className="seo-form">
                      <input type="hidden" name="type" value="product" />
                      <input type="hidden" name="id" value={product.id} />

                      <div className="field">
                        <label htmlFor={`pt-${product.id}`}>SEO Title</label>
                        <input
                          id={`pt-${product.id}`}
                          name="seoTitle"
                          defaultValue={product.seoTitle || ""}
                          maxLength={70}
                          placeholder="Enter product SEO title"
                        />
                        <small>Maximum 70 characters</small>
                      </div>

                      <div className="field">
                        <label htmlFor={`pd-${product.id}`}>Meta Description</label>
                        <textarea
                          id={`pd-${product.id}`}
                          name="seoDescription"
                          defaultValue={product.seoDescription || ""}
                          maxLength={320}
                          rows={3}
                          placeholder="Write a clear description for search results..."
                        />
                        <small>Maximum 320 characters</small>
                      </div>

                      <div className="field">
                        <label htmlFor={`pk-${product.id}`}>SEO Keywords</label>
                        <input
                          id={`pk-${product.id}`}
                          name="seoKeywords"
                          defaultValue={product.seoKeywords || ""}
                          maxLength={500}
                          placeholder="keyword one, keyword two"
                        />
                        <small>Separate keywords with commas.</small>
                      </div>

                      <div className="field">
                        <label htmlFor={`pc-${product.id}`}>Canonical URL</label>
                        <input
                          id={`pc-${product.id}`}
                          type="url"
                          name="canonicalUrl"
                          defaultValue={product.canonicalUrl || ""}
                          maxLength={500}
                          placeholder="https://example.com/products/example"
                        />
                      </div>

                      <div className="form-footer">
                        <span>Changes are saved to the database.</span>
                        <button type="submit">Save Product SEO</button>
                      </div>
                    </form>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="records-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PAGE BUILDER</span>
              <h2>Website Page SEO</h2>
              <p>Website-এর Content Page-এর metadata পরিচালনা করুন।</p>
            </div>
            <span className="count">{filteredPages.length} Records</span>
          </div>

          {filteredPages.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">▤</span>
              <strong>No Pages Found</strong>
              <p>এই অনুসন্ধানের সঙ্গে মেলে এমন Content Page পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="record-list">
              {filteredPages.map((page) => {
                const configured = Boolean(
                  page.seoTitle || page.seoDescription
                );

                return (
                  <article className="record-card" key={page.id}>
                    <div className="record-heading">
                      <div className="record-identity">
                        <span className="record-icon page-icon">W</span>
                        <div>
                          <h3>{page.title}</h3>
                          <p>/{page.slug}</p>
                        </div>
                      </div>

                      <span className={`status ${configured ? "ready" : "pending"}`}>
                        {configured ? "SEO Configured" : "Needs SEO"}
                      </span>
                    </div>

                    <form action={saveSeo} className="seo-form">
                      <input type="hidden" name="type" value="page" />
                      <input type="hidden" name="id" value={page.id} />

                      <div className="field">
                        <label htmlFor={`pt-${page.id}`}>SEO Title</label>
                        <input
                          id={`pt-${page.id}`}
                          name="seoTitle"
                          defaultValue={page.seoTitle || ""}
                          maxLength={70}
                          placeholder="Enter page SEO title"
                        />
                        <small>Maximum 70 characters</small>
                      </div>

                      <div className="field">
                        <label htmlFor={`pd-${page.id}`}>Meta Description</label>
                        <textarea
                          id={`pd-${page.id}`}
                          name="seoDescription"
                          defaultValue={page.seoDescription || ""}
                          maxLength={320}
                          rows={3}
                          placeholder="Write a description for search results..."
                        />
                        <small>Maximum 320 characters</small>
                      </div>

                      <div className="field">
                        <label htmlFor={`pk-${page.id}`}>SEO Keywords</label>
                        <input
                          id={`pk-${page.id}`}
                          name="seoKeywords"
                          defaultValue={page.seoKeywords || ""}
                          maxLength={500}
                          placeholder="keyword one, keyword two"
                        />
                        <small>Separate keywords with commas.</small>
                      </div>

                      <div className="field">
                        <label htmlFor={`pc-${page.id}`}>Canonical URL</label>
                        <input
                          id={`pc-${page.id}`}
                          type="url"
                          name="canonicalUrl"
                          defaultValue={page.canonicalUrl || ""}
                          maxLength={500}
                          placeholder="https://example.com/page"
                        />
                      </div>

                      <div className="form-footer">
                        <span>Changes are saved to the database.</span>
                        <button type="submit">Save Page SEO</button>
                      </div>
                    </form>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="notice">
          <strong>Important: Search Engine Integration</strong>
          <p>
            এই পেজ SEO metadata ডেটাবেসে সংরক্ষণ করে।
            Google indexing, dynamic public metadata, sitemap.xml
            এবং robots.txt আলাদা integration-এর বিষয়। এখানে তথ্য
            সংরক্ষণ করলেই Google ranking বা indexing নিশ্চিত হয় না।
          </p>
        </section>
      </main>

      <style>{`
        .seo-page {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero,
        .search-panel,
        .guidelines,
        .record-card,
        .notice {
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          padding: 22px;
          background: linear-gradient(135deg, #122b48, #0b192c);
          border-color: #28506b;
        }

        .hero-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .hero h2 {
          margin: 10px 0 7px;
          font-size: 23px;
          letter-spacing: -.5px;
        }

        .hero p,
        .section-heading p,
        .search-panel p {
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .hero-icon {
          display: grid;
          place-items: center;
          width: 49px;
          height: 49px;
          flex-shrink: 0;
          border: 1px solid #286078;
          border-radius: 14px;
          background: #102e43;
          color: #36d8e9;
          font-size: 28px;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-top: 23px;
        }

        .stat {
          display: grid;
          gap: 8px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0a192b;
        }

        .stat span {
          color: #91a8c2;
          font-size: 10px;
        }

        .stat strong {
          color: #28d4e8;
          font-size: 23px;
        }

        .message {
          margin-top: 14px;
          padding: 13px;
          border-radius: 10px;
          font-size: 12px;
        }

        .error {
          border: 1px solid #8c4554;
          background: #4b1e2a;
          color: #ffb3bd;
        }

        .success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .search-panel {
          display: grid;
          grid-template-columns: 1fr 1.2fr;
          align-items: center;
          gap: 20px;
          margin-top: 17px;
          padding: 18px;
        }

        .search-panel h3,
        .guideline-heading h3 {
          margin: 7px 0 5px;
          font-size: 15px;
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
          font-size: 12px;
        }

        .search-form input:focus {
          border-color: #22d3ee;
        }

        .search-form button,
        .seo-form button {
          min-height: 43px;
          padding: 0 16px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .clear-search {
          display: inline-flex;
          align-items: center;
          padding: 0 8px;
          color: #8db8d7;
          font-size: 11px;
          text-decoration: none;
        }

        .guidelines {
          margin-top: 17px;
          padding: 18px;
          border-color: #285064;
          background: #0b2030;
        }

        .guideline-heading {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .guideline-icon {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #12374a;
          color: #22d3ee;
          font-weight: 800;
        }

        .guideline-heading h3 {
          margin: 0 0 4px;
        }

        .guideline-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
        }

        .guideline-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 9px;
          margin-top: 16px;
        }

        .guideline-grid > div {
          display: grid;
          gap: 6px;
          padding: 11px;
          border: 1px solid #25445b;
          border-radius: 10px;
          background: #0b192b;
        }

        .guideline-grid strong {
          color: #31d4e5;
          font-size: 16px;
        }

        .guideline-grid span {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.5;
        }

        .records-section {
          margin-top: 27px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 15px;
        }

        .section-heading h2 {
          margin: 7px 0 5px;
          font-size: 19px;
        }

        .count {
          flex-shrink: 0;
          padding: 7px 10px;
          border: 1px solid #285064;
          border-radius: 20px;
          color: #22d3ee;
          background: #0b2030;
          font-size: 10px;
          font-weight: 700;
        }

        .record-list {
          display: grid;
          gap: 14px;
        }

        .record-card {
          padding: 18px;
        }

        .record-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 18px;
        }

        .record-identity {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .record-icon {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border: 1px solid #285064;
          border-radius: 11px;
          background: #102b40;
          color: #22d3ee;
          font-size: 13px;
          font-weight: 800;
        }

        .page-icon {
          background: #1c2844;
          color: #9bb8ff;
          border-color: #3a4c75;
        }

        .record-identity h3 {
          overflow-wrap: anywhere;
          margin: 0 0 5px;
          font-size: 14px;
        }

        .record-identity p {
          overflow-wrap: anywhere;
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
        }

        .status {
          flex-shrink: 0;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 700;
        }

        .ready {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .pending {
          border: 1px solid #795c34;
          background: #342817;
          color: #f3ca82;
        }

        .seo-form {
          display: grid;
          gap: 14px;
        }

        .field {
          display: grid;
          gap: 7px;
        }

        .field label {
          color: #b7c8dc;
          font-size: 11px;
          font-weight: 700;
        }

        .field input,
        .field textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 12px;
        }

        .field textarea {
          resize: vertical;
          line-height: 1.6;
        }

        .field input:focus,
        .field textarea:focus {
          border-color: #22d3ee;
        }

        .field small {
          color: #718ba6;
          font-size: 9px;
        }

        .form-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          padding-top: 13px;
          border-top: 1px solid #263b52;
        }

        .form-footer span {
          color: #7892ac;
          font-size: 10px;
        }

        .seo-form button {
          min-width: 145px;
        }

        .empty {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 30px 15px;
          border: 1px dashed #38516a;
          border-radius: 13px;
          color: #91a8c2;
          text-align: center;
        }

        .empty-icon {
          color: #22d3ee;
          font-size: 26px;
        }

        .empty strong {
          color: #d9e9f8;
          font-size: 13px;
        }

        .empty p {
          margin: 0;
          font-size: 11px;
        }

        .notice {
          margin-top: 23px;
          padding: 17px;
          border-color: #6b5230;
          background: #292317;
        }

        .notice strong {
          color: #f5c875;
          font-size: 11px;
        }

        .notice p {
          margin: 9px 0 0;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 650px) {
          .stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .search-panel {
            grid-template-columns: 1fr;
          }

          .guideline-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 430px) {
          .hero,
          .record-card {
            padding: 15px;
          }

          .hero h2 {
            font-size: 20px;
          }

          .record-heading {
            align-items: flex-start;
          }

          .status {
            font-size: 8px;
          }

          .form-footer {
            align-items: stretch;
          }

          .seo-form button {
            width: 100%;
          }

          .section-heading h2 {
            font-size: 17px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
