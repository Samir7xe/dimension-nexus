
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    where: {
      status: "PUBLISHED",
      isVisible: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main id="dn-products-page">
      <style>{`
        #dn-products-page {
          min-height: 100vh;
          background: #080f1d;
          color: #f1f5f9;
          padding: 55px 20px;
          font-family: Arial, sans-serif;
        }

        #dn-products-page * {
          box-sizing: border-box;
        }

        .dn-container {
          max-width: 1150px;
          margin: auto;
        }

        .dn-header {
          text-align: center;
          margin-bottom: 45px;
        }

        .dn-header h1 {
          font-size: clamp(30px, 5vw, 48px);
          margin: 0 0 14px;
          font-weight: 800;
        }

        .dn-header h1 span {
          color: #22d3ee;
        }

        .dn-header p {
          color: #94a3b8;
          font-size: 15px;
          line-height: 1.7;
        }

        .dn-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
        }

        .dn-card {
          background: #111c2e;
          border: 1px solid #26364c;
          border-radius: 18px;
          padding: 23px;
          transition: .2s ease;
          min-width: 0;
        }

        .dn-card:hover {
          transform: translateY(-4px);
          border-color: #22d3ee;
        }

        .dn-card-top {
          display: flex;
          align-items: center;
          gap: 15px;
          margin-bottom: 20px;
        }

        .dn-logo {
          width: 58px;
          height: 58px;
          border-radius: 15px;
          background: #1e293b;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          flex-shrink: 0;
          font-size: 24px;
        }

        .dn-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .dn-card h2 {
          font-size: 19px;
          margin: 0 0 7px;
          overflow-wrap: anywhere;
        }

        .dn-category {
          color: #22d3ee;
          font-size: 12px;
        }

        .dn-description {
          color: #94a3b8;
          font-size: 14px;
          line-height: 1.7;
          min-height: 48px;
          overflow-wrap: anywhere;
        }

        .dn-status {
          display: inline-block;
          background: #123b35;
          color: #5eead4;
          padding: 6px 11px;
          border-radius: 20px;
          font-size: 11px;
          margin: 12px 0 18px;
        }

        .dn-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .dn-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          padding: 11px 17px;
          border-radius: 10px;
          background: #0891b2;
          color: white;
          text-decoration: none;
          font-size: 13px;
          font-weight: 700;
        }

        .dn-button:hover {
          background: #06b6d4;
        }

        .dn-empty {
          text-align: center;
          padding: 65px 20px;
          border: 1px dashed #334155;
          border-radius: 18px;
          color: #94a3b8;
        }

        .dn-empty h2 {
          color: #f1f5f9;
          font-size: 23px;
        }

        .dn-footer {
          text-align: center;
          color: #64748b;
          font-size: 12px;
          margin-top: 60px;
        }

        @media (max-width: 900px) {
          .dn-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          #dn-products-page {
            padding: 35px 15px;
          }

          .dn-grid {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .dn-card {
            padding: 19px;
          }

          .dn-header {
            margin-bottom: 30px;
          }
        }
      `}</style>

      <div className="dn-container">
        <header className="dn-header">
          <h1>
            Explore <span>Our Products</span>
          </h1>
          <p>
            Discover our collection of products, tools and digital experiences.
          </p>
        </header>

        {products.length > 0 ? (
          <section className="dn-grid">
            {products.map((product) => (
              <article className="dn-card" key={product.id}>
                <div className="dn-card-top">
                  <div className="dn-logo">
                    {product.logo ? (
                      <img src={product.logo} alt={product.name} />
                    ) : (
                      "✦"
                    )}
                  </div>

                  <div>
                    <h2>{product.name}</h2>
                    <div className="dn-category">
                      {product.category || product.type || "Product"}
                    </div>
                  </div>
                </div>

                <p className="dn-description">
                  {product.shortDescription ||
                    product.description ||
                    "Explore this product and discover its features."}
                </p>

                <span className="dn-status">● Published</span>

                <div className="dn-actions">
                  <Link
                    className="dn-button"
                    href={`/products/${product.slug}`}
                  >
                    Explore Product →
                  </Link>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <div className="dn-empty">
            <h2>No Products Available Yet</h2>
            <p>
              New products will appear here once they are published.
            </p>
          </div>
        )}

        <footer className="dn-footer">
          © {new Date().getFullYear()} Dimensions AI. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
