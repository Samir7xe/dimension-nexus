import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/settings/seo";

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

function validCanonicalUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname)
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
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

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

  const configured = [...products, ...pages].filter(
    (item) => item.seoTitle || item.seoDescription
  ).length;

  const total = products.length + pages.length;

  return (
    <AdminShell
      activeGroup="settings"
      title="SEO Management"
      description="Manage search metadata for products and website pages."
    >
      <main className="seo-page">
        <section className="hero">
          <span className="eyebrow">SEARCH ENGINE OPTIMIZATION</span>
          <h2>SEO Control Center</h2>
          <p>
            Product এবং Content Page-এর search metadata
            আলাদাভাবে পরিচালনা করুন।
          </p>

          <div className="stats">
            <div>
              <strong>{total}</strong>
              <span>Loaded Records</span>
            </div>
            <div>
              <strong>{configured}</strong>
              <span>SEO Configured</span>
            </div>
            <div>
              <strong>{total - configured}</strong>
              <span>Not Configured</span>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="message error" role="alert">
            {params.error === "invalid"
              ? "SEO তথ্য সঠিক নয়। URL এবং character limit পরীক্ষা করুন।"
              : "SEO তথ্য সংরক্ষণ করা যায়নি। রেকর্ডটি আবার পরীক্ষা করুন।"}
          </div>
        )}

        {params.success && (
          <div className="message success" role="status">
            SEO metadata সফলভাবে সংরক্ষণ করা হয়েছে।
          </div>
        )}

        <section className="guidelines">
          <strong>SEO Writing Guidelines</strong>
          <ul>
            <li>SEO Title: সর্বোচ্চ ৭০ অক্ষর।</li>
            <li>Meta Description: সর্বোচ্চ ৩২০ অক্ষর।</li>
            <li>Keywords: সর্বোচ্চ ৫০০ অক্ষর।</li>
            <li>Canonical URL: সম্পূর্ণ HTTP অথবা HTTPS URL হতে হবে।</li>
          </ul>
        </section>

        <section className="records-section">
          <div className="section-heading">
            <span className="eyebrow">PRODUCT SEO</span>
            <h2>Product Metadata</h2>
            <p>প্রতিটি Product-এর SEO তথ্য আলাদাভাবে সংরক্ষণ করুন।</p>
          </div>

          {products.length === 0 ? (
            <div className="empty">
              এখনো কোনো Product পাওয়া যায়নি।
            </div>
          ) : (
            <div className="record-list">
              {products.map((product) => (
                <article className="record-card" key={product.id}>
                  <div className="record-heading">
                    <div>
                      <h3>{product.name}</h3>
                      <p>/products/{product.slug}</p>
                    </div>
                    <span className="type-badge">PRODUCT</span>
                  </div>

                  <form action={saveSeo} className="seo-form">
                    <input type="hidden" name="type" value="product" />
                    <input type="hidden" name="id" value={product.id} />

                    <label>
                      SEO Title
                      <input
                        name="seoTitle"
                        defaultValue={product.seoTitle || ""}
                        maxLength={70}
                        placeholder="Enter search title"
                      />
                      <small>Maximum 70 characters</small>
                    </label>

                    <label>
                      Meta Description
                      <textarea
                        name="seoDescription"
                        defaultValue={product.seoDescription || ""}
                        maxLength={320}
                        rows={3}
                        placeholder="Describe this product for search engines"
                      />
                      <small>Maximum 320 characters</small>
                    </label>

                    <label>
                      SEO Keywords
                      <input
                        name="seoKeywords"
                        defaultValue={product.seoKeywords || ""}
                        maxLength={500}
                        placeholder="keyword one, keyword two"
                      />
                    </label>

                    <label>
                      Canonical URL
                      <input
                        type="url"
                        name="canonicalUrl"
                        defaultValue={product.canonicalUrl || ""}
                        maxLength={500}
                        placeholder="https://example.com/products/example"
                      />
                    </label>

                    <button type="submit">Save Product SEO</button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="records-section">
          <div className="section-heading">
            <span className="eyebrow">CONTENT PAGE SEO</span>
            <h2>Website Page Metadata</h2>
            <p>Page Builder-এর তৈরি পেজগুলোর SEO পরিচালনা করুন।</p>
          </div>

          {pages.length === 0 ? (
            <div className="empty">
              এখনো কোনো Content Page পাওয়া যায়নি।
            </div>
          ) : (
            <div className="record-list">
              {pages.map((page) => (
                <article className="record-card" key={page.id}>
                  <div className="record-heading">
                    <div>
                      <h3>{page.title}</h3>
                      <p>/{page.slug}</p>
                    </div>
                    <span className="type-badge">PAGE</span>
                  </div>

                  <form action={saveSeo} className="seo-form">
                    <input type="hidden" name="type" value="page" />
                    <input type="hidden" name="id" value={page.id} />

                    <label>
                      SEO Title
                      <input
                        name="seoTitle"
                        defaultValue={page.seoTitle || ""}
                        maxLength={70}
                        placeholder="Enter search title"
                      />
                      <small>Maximum 70 characters</small>
                    </label>

                    <label>
                      Meta Description
                      <textarea
                        name="seoDescription"
                        defaultValue={page.seoDescription || ""}
                        maxLength={320}
                        rows={3}
                        placeholder="Describe this page for search engines"
                      />
                      <small>Maximum 320 characters</small>
                    </label>

                    <label>
                      SEO Keywords
                      <input
                        name="seoKeywords"
                        defaultValue={page.seoKeywords || ""}
                        maxLength={500}
                        placeholder="keyword one, keyword two"
                      />
                    </label>

                    <label>
                      Canonical URL
                      <input
                        type="url"
                        name="canonicalUrl"
                        defaultValue={page.canonicalUrl || ""}
                        maxLength={500}
                        placeholder="https://example.com/page"
                      />
                    </label>

                    <button type="submit">Save Page SEO</button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="notice">
          <strong>Implementation Note</strong>
          <p>
            এই মডিউল SEO metadata ডেটাবেসে সংরক্ষণ করে।
            Public Website-এর প্রতিটি Product ও Page-এর
            dynamic metadata, sitemap.xml, robots.txt এবং
            search engine indexing integration আলাদা ধাপে
            সম্পন্ন করতে হবে। এখানে তথ্য সংরক্ষণ হলেই
            Google-এ ranking বা indexing নিশ্চিত হয় না।
          </p>
        </section>
      </main>

      <style jsx>{`
        .seo-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero,
        .guidelines,
        .record-card,
        .notice {
          border: 1px solid #243951;
          border-radius: 16px;
          background: #0d1c30;
        }

        .hero {
          padding: 20px;
          background: linear-gradient(125deg, #10243e, #0b182b);
          border-color: #24445d;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h2 {
          margin: 9px 0;
          font-size: 20px;
        }

        .hero > p,
        .section-heading p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 9px;
          margin-top: 20px;
        }

        .stats > div {
          display: grid;
          gap: 5px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #0b192b;
        }

        .stats strong {
          color: #22d3ee;
          font-size: 21px;
        }

        .stats span {
          color: #91a8c2;
          font-size: 9px;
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

        .guidelines {
          margin-top: 18px;
          padding: 17px;
          border-color: #285064;
          background: #0b2030;
        }

        .guidelines strong {
          color: #22d3ee;
          font-size: 12px;
        }

        .guidelines ul {
          margin: 10px 0 0;
          padding-left: 19px;
          color: #a4b8cd;
          font-size: 11px;
          line-height: 2;
        }

        .records-section {
          margin-top: 24px;
        }

        .section-heading {
          margin-bottom: 15px;
        }

        .section-heading h2 {
          margin-bottom: 5px;
        }

        .section-heading p {
          margin: 0;
        }

        .record-list {
          display: grid;
          gap: 14px;
        }

        .record-card {
          padding: 16px;
        }

        .record-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 17px;
        }

        .record-heading h3 {
          overflow-wrap: anywhere;
          margin: 0 0 6px;
          font-size: 15px;
        }

        .record-heading p {
          overflow-wrap: anywhere;
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
        }

        .type-badge {
          flex-shrink: 0;
          padding: 6px 8px;
          border: 1px solid #285064;
          border-radius: 20px;
          color: #22d3ee;
          font-size: 9px;
          font-weight: 800;
        }

        .seo-form {
          display: grid;
          gap: 13px;
        }

        .seo-form label {
          display: grid;
          gap: 7px;
          color: #b7c8dc;
          font-size: 11px;
        }

        .seo-form input,
        .seo-form textarea {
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

        .seo-form textarea {
          resize: vertical;
          line-height: 1.6;
        }

        .seo-form input:focus,
        .seo-form textarea:focus {
          border-color: #22d3ee;
        }

        .seo-form small {
          color: #718ba6;
          font-size: 9px;
        }

        .seo-form button {
          min-height: 44px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .empty {
          padding: 20px;
          border: 1px dashed #38516a;
          border-radius: 12px;
          color: #91a8c2;
          font-size: 12px;
          text-align: center;
        }

        .notice {
          margin-top: 22px;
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

        @media (max-width: 430px) {
          .hero,
          .record-card {
            padding: 15px;
          }

          .stats {
            gap: 7px;
          }

          .stats > div {
            padding: 10px 8px;
          }

          .stats strong {
            font-size: 18px;
          }

          .stats span {
            font-size: 8px;
          }
        }
      `}</style>
    </AdminShell>
  );
    }
                      
