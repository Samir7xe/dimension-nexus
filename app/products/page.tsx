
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
          padding: 20px 22px 65px;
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
            padding: 15px 14px 48px;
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
