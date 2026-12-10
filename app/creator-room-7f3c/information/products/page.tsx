import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import AdminShell from "../../../admin-shell";
import ProductManager from "../../../product-manager";

const COOKIE = "dimension_admin_session";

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

export default async function ProductManagementPage() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Product & Application Management"
      description="Create and manage all digital products and applications."
    >
      <main className="product-page">
        <section className="intro">
          <span className="eyebrow">PRODUCT CONTROL CENTER</span>
          <h2>Manage Your Products</h2>
          <p>
            Manage Android APKs, Play Store applications, websites,
            web applications, online tools and other digital products.
          </p>

          <div className="intro-note">
            <span>✦</span>
            <div>
              <strong>Centralized Product Management</strong>
              <small>
                Product creation and database management workspace.
              </small>
            </div>
          </div>
        </section>

        <section className="types-section">
          <div className="section-heading">
            <span className="eyebrow">SUPPORTED PRODUCT TYPES</span>
            <h2>Digital Product Categories</h2>
          </div>

          <div className="type-grid">
            <article className="type-card">
              <span>▣</span>
              <strong>Android APK</strong>
              <small>Android application downloads</small>
            </article>

            <article className="type-card">
              <span>◉</span>
              <strong>Play Store App</strong>
              <small>Google Play Store applications</small>
            </article>

            <article className="type-card">
              <span>◎</span>
              <strong>Website</strong>
              <small>Regular websites and platforms</small>
            </article>

            <article className="type-card">
              <span>⌘</span>
              <strong>Web App</strong>
              <small>Interactive web applications</small>
            </article>

            <article className="type-card">
              <span>⚡</span>
              <strong>Online Tool</strong>
              <small>Browser-based online utilities</small>
            </article>

            <article className="type-card">
              <span>◇</span>
              <strong>Digital Product</strong>
              <small>Other digital products and services</small>
            </article>
          </div>
        </section>

        <section className="workflow">
          <div className="section-heading">
            <span className="eyebrow">PRODUCT WORKFLOW</span>
            <h2>Management Capabilities</h2>
          </div>

          <div className="workflow-list">
            <div>01 <span>Product details, unique slug and descriptions</span></div>
            <div>02 <span>Logo, gallery and media association</span></div>
            <div>03 <span>Category and subcategory assignment</span></div>
            <div>04 <span>APK, Play Store or Coming Soon configuration</span></div>
            <div>05 <span>Announcements and SEO information</span></div>
            <div>06 <span>Display order, priority and featured status</span></div>
            <div>07 <span>Draft, publish, unpublish and visibility controls</span></div>
          </div>
        </section>

        <ProductManager />
      </main>

      <style jsx>{`
        .product-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .intro {
          padding: 23px;
          border: 1px solid #24445d;
          border-radius: 19px;
          background: linear-gradient(125deg, #10243e, #0b182b);
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
        }

        .intro h2 {
          margin: 10px 0;
          font-size: 24px;
        }

        .intro > p {
          margin: 0;
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.8;
        }

        .intro-note {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 20px;
          padding-top: 17px;
          border-top: 1px solid #263c53;
        }

        .intro-note > span {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: #22d3ee18;
          color: #22d3ee;
          font-size: 22px;
        }

        .intro-note div {
          display: grid;
          gap: 5px;
        }

        .intro-note strong {
          font-size: 12px;
        }

        .intro-note small {
          color: #91a8c2;
          font-size: 11px;
        }

        .types-section,
        .workflow {
          margin-top: 29px;
        }

        .section-heading {
          margin-bottom: 14px;
        }

        .section-heading h2 {
          margin: 7px 0 0;
          font-size: 19px;
        }

        .type-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .type-card {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-height: 112px;
          padding: 15px;
          border: 1px solid #243951;
          border-radius: 14px;
          background: #0d1c30;
        }

        .type-card > span {
          color: #22d3ee;
          font-size: 21px;
        }

        .type-card strong {
          font-size: 12px;
        }

        .type-card small {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.5;
        }

        .workflow-list {
          display: grid;
          gap: 9px;
        }

        .workflow-list > div {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 13px;
          border: 1px solid #243951;
          border-radius: 12px;
          background: #0d1c30;
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
        }

        .workflow-list span {
          color: #c2d0e1;
          font-size: 12px;
          font-weight: 400;
          line-height: 1.5;
        }

        @media (max-width: 430px) {
          .intro {
            padding: 19px;
          }

          .type-card {
            padding: 12px;
          }
        }
      `}</style>
    </AdminShell>
  );
            }
