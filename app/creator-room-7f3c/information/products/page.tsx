import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import AdminShell from "../../admin-shell";
import ProductManager from "../../product-manager";

const PRODUCT_TYPES = [
  {
    icon: "▣",
    title: "Android APK",
    description: "Android application",
  },
  {
    icon: "◉",
    title: "Play Store App",
    description: "Google Play applications",
  },
  {
    icon: "◎",
    title: "Website",
    description: "Websites and platforms",
  },
  {
    icon: "⌘",
    title: "Web App",
    description: "Interactive web applications",
  },
  {
    icon: "⚡",
    title: "Online Tool",
    description: "Browser-based tools",
  },
  {
    icon: "◇",
    title: "Digital Product",
    description: "Other digital products",
  },
];

export default async function ProductManagementPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Product Management"
      description="Create, organize and manage your digital products and applications."
    >
      <main className="product-page">
        <section className="product-intro">
          <div className="intro-content">
            <span className="eyebrow">INFORMATION CENTER / PRODUCTS</span>

            <h2>Product & Application Management</h2>

            <p>
              Manage every digital product from one workspace. Create new
              products, update existing information, control publishing
              status and organize product visibility.
            </p>
          </div>

          <div className="intro-footer">
            <div className="intro-icon">✦</div>

            <div>
              <strong>Centralized Product Workspace</strong>
              <span>
                One place for product information and publishing controls.
              </span>
            </div>
          </div>
        </section>

        <section className="supported-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SUPPORTED FORMATS</span>
              <h3>Product Types</h3>
            </div>

            <span className="type-count">06 TYPES</span>
          </div>

          <div className="type-grid">
            {PRODUCT_TYPES.map((item) => (
              <article className="type-card" key={item.title}>
                <span className="type-icon">{item.icon}</span>

                <div>
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="manager-section">
          <div className="manager-heading">
            <div>
              <span className="eyebrow">PRODUCT DATABASE</span>
              <h3>Manage Your Products</h3>
              <p>
                Add a new product or manage products already saved in the
                database.
              </p>
            </div>

            <span className="manager-status">
              <span className="status-dot" />
              ADMIN WORKSPACE
            </span>
          </div>

          <ProductManager />
        </section>
      </main>

      <style>{`
        .product-page {
          width: 100%;
          max-width: 1100px;
          margin: 0 auto;
          color: #eaf4ff;
          display: grid;
          gap: 25px;
        }

        .product-intro {
          padding: 25px;
          border: 1px solid #24445d;
          border-radius: 20px;
          background:
            radial-gradient(
              circle at 90% 10%,
              rgba(34, 211, 238, 0.12),
              transparent 35%
            ),
            linear-gradient(125deg, #10243e, #0b182b);
          overflow: hidden;
        }

        .eyebrow {
          display: block;
          color: #22d3ee;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
          line-height: 1.5;
        }

        .intro-content h2 {
          margin: 10px 0;
          font-size: clamp(21px, 4vw, 27px);
          line-height: 1.3;
          letter-spacing: -0.5px;
        }

        .intro-content p {
          max-width: 680px;
          margin: 0;
          color: #9db2c9;
          font-size: 12px;
          line-height: 1.9;
        }

        .intro-footer {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 22px;
          padding-top: 17px;
          border-top: 1px solid #263c53;
        }

        .intro-icon {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #236077;
          border-radius: 13px;
          background: #12364a;
          color: #22d3ee;
          font-size: 21px;
        }

        .intro-footer div:last-child {
          display: grid;
          gap: 5px;
        }

        .intro-footer strong {
          color: #eaf4ff;
          font-size: 12px;
        }

        .intro-footer span {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.5;
        }

        .supported-section {
          display: grid;
          gap: 14px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .section-heading h3,
        .manager-heading h3 {
          margin: 5px 0 0;
          font-size: 18px;
          letter-spacing: -0.3px;
        }

        .type-count {
          padding: 7px 10px;
          border: 1px solid #29445d;
          border-radius: 8px;
          background: #102238;
          color: #9dbbd0;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.8px;
          white-space: nowrap;
        }

        .type-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 11px;
        }

        .type-card {
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 14px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: linear-gradient(145deg, #102139, #0c192b);
        }

        .type-icon {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border: 1px solid #24536a;
          border-radius: 11px;
          background: #123247;
          color: #22d3ee;
          font-size: 18px;
        }

        .type-card div {
          min-width: 0;
          display: grid;
          gap: 5px;
        }

        .type-card strong {
          color: #eaf4ff;
          font-size: 11px;
          line-height: 1.4;
        }

        .type-card small {
          color: #8fa7bf;
          font-size: 9px;
          line-height: 1.5;
        }

        .manager-section {
          padding: 19px;
          border: 1px solid #263e57;
          border-radius: 18px;
          background: #0b1729;
          min-width: 0;
        }

        .manager-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          padding-bottom: 17px;
          border-bottom: 1px solid #263b55;
        }

        .manager-heading p {
          margin: 7px 0 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
        }

        .manager-status {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 10px;
          border: 1px solid #28566a;
          border-radius: 8px;
          background: #102b3a;
          color: #9be9f2;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 0.8px;
          white-space: nowrap;
        }

        .status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #22d3ee;
          box-shadow: 0 0 8px #22d3ee80;
        }

        @media (max-width: 760px) {
          .type-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 480px) {
          .product-page {
            gap: 20px;
          }

          .product-intro {
            padding: 19px;
            border-radius: 16px;
          }

          .type-grid {
            gap: 8px;
          }

          .type-card {
            padding: 11px 9px;
            gap: 8px;
          }

          .type-icon {
            width: 33px;
            height: 33px;
            font-size: 16px;
          }

          .type-card strong {
            font-size: 10px;
          }

          .type-card small {
            font-size: 8px;
          }

          .manager-section {
            padding: 13px;
            border-radius: 15px;
          }

          .manager-heading h3 {
            font-size: 17px;
          }
        }
      `}</style>
    </AdminShell>
  );
}
