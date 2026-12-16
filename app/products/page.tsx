import { prisma } from "@/lib/prisma";
import ProductDiscovery from "@/components/ProductDiscovery";
import SiteHeader from "@/components/SiteHeader";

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
      <SiteHeader variant="back" backHref="/" />

      <div className="products-container">
        <header className="products-heading">
          <span className="products-eyebrow">
            DISCOVER THE ECOSYSTEM
          </span>

          <h1>
            Explore <span>Products</span>
          </h1>

          <p>
            Discover applications, websites, online tools and digital
            products. Explore the ecosystem and find what you need.
          </p>
        </header>

        <ProductDiscovery categories={categories} />

        <footer className="products-footer">
          © {new Date().getFullYear()} DIMENSION NEXUS. All rights reserved.
        </footer>
      </div>

      <style>{`
        .products-page {
          min-height: 100vh;
          color: var(--text);
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(18, 95, 112, .16),
              transparent 48%
            ),
            var(--bg);
        }

        .products-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 28px 22px 65px;
        }

        .products-heading {
          margin: 0 auto 27px;
          text-align: center;
        }

        .products-eyebrow {
          display: inline-block;
          color: var(--cyan);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .2em;
        }

        .products-heading h1 {
          margin: 10px 0 8px;
          color: var(--text);
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(29px, 5vw, 43px);
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: -.055em;
        }

        .products-heading h1 span {
          color: var(--cyan);
        }

        .products-heading p {
          max-width: 560px;
          margin: 0 auto;
          color: var(--muted);
          font-size: 12px;
          line-height: 1.75;
        }

        .products-footer {
          margin-top: 45px;
          padding-top: 19px;
          border-top: 1px solid var(--line);
          color: #78949b;
          font-size: 10px;
          text-align: center;
        }

        @media (max-width: 600px) {
          .products-container {
            padding: 23px 14px 48px;
          }

          .products-heading {
            margin-bottom: 21px;
          }

          .products-heading h1 {
            font-size: 31px;
          }

          .products-heading p {
            max-width: 340px;
            font-size: 11px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .products-page {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </main>
  );
}
