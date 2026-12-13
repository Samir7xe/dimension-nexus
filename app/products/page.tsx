import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ProductDiscovery from "@/components/ProductDiscovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ProductsPage() {
  const categories = await prisma.category.findMany({
    where: {
      isVisible: true,
      products: {
        some: {
          publishStatus: "published",
          isVisible: true,
        },
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
    orderBy: [
      {
        displayOrder: "asc",
      },
      {
        name: "asc",
      },
    ],
  });

  return (
    <main className="products-page">
      <style>{`
        .products-page {
          min-height: 100vh;
          padding: 42px 18px 70px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .products-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
        }

        .products-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 38px;
        }

        .products-brand {
          color: #e8f5ff;
          font-size: 14px;
          font-weight: 900;
          letter-spacing: 1.5px;
          text-decoration: none;
        }

        .products-brand span {
          color: #35d5e9;
        }

        .home-link {
          padding: 9px 14px;
          border: 1px solid #31536e;
          border-radius: 9px;
          color: #b8d8e8;
          background: #0b2035;
          font-size: 12px;
          font-weight: 700;
          text-decoration: none;
        }

        .products-heading {
          margin-bottom: 30px;
          text-align: center;
        }

        .products-eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .products-heading h1 {
          margin: 12px 0;
          color: #f1f8ff;
          font-size: clamp(30px, 6vw, 48px);
          font-weight: 900;
        }

        .products-heading h1 span {
          color: #35d5e9;
        }

        .products-heading p {
          max-width: 650px;
          margin: 0 auto;
          color: #9fb5c9;
          font-size: 14px;
          line-height: 1.8;
        }

        .products-footer {
          margin-top: 55px;
          padding-top: 20px;
          border-top: 1px solid #1d354b;
          color: #7891a7;
          font-size: 12px;
          text-align: center;
        }

        @media (max-width: 600px) {
          .products-page {
            padding: 28px 13px 55px;
          }

          .products-topbar {
            margin-bottom: 30px;
          }

          .products-heading {
            margin-bottom: 24px;
          }
        }
      `}</style>

      <div className="products-container">
        <nav className="products-topbar" aria-label="Main navigation">
          <Link href="/" className="products-brand">
            DIMENSION <span>NEXUS</span>
          </Link>

          <Link href="/" className="home-link">
            ← Home
          </Link>
        </nav>

        <header className="products-heading">
          <span className="products-eyebrow">
            DISCOVER THE ECOSYSTEM
          </span>

          <h1>
            Explore <span>Products</span>
          </h1>

          <p>
            Discover applications, websites, online tools and digital
            products. Search, filter and find what you need.
          </p>
        </header>

        <ProductDiscovery categories={categories} />

        <footer className="products-footer">
          © {new Date().getFullYear()} DIMENSION NEXUS. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
