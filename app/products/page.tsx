
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const STORAGE_BUCKET = "product-media";

function isValidStorageKey(value: string) {
  return /^(image|video)\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{1,10}$/i.test(
    value
  );
}

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function createSignedReadUrl(storageKey: string) {
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!baseUrl || !serviceKey || !isValidStorageKey(storageKey)) {
    return null;
  }

  try {
    const encodedPath = storageKey
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");

    const endpoint =
      `${baseUrl}/storage/v1/object/sign/${STORAGE_BUCKET}/${encodedPath}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expiresIn: 3600,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "Product listing signed URL failed:",
        response.status
      );
      return null;
    }

    const result = await response.json();

    const signedPath =
      typeof result.signedURL === "string"
        ? result.signedURL
        : typeof result.signedUrl === "string"
          ? result.signedUrl
          : "";

    if (!signedPath) {
      return null;
    }

    if (isSafeHttpUrl(signedPath)) {
      return signedPath;
    }

    if (signedPath.startsWith("/storage/v1/")) {
      return `${baseUrl}${signedPath}`;
    }

    if (signedPath.startsWith("/")) {
      return `${baseUrl}/storage/v1${signedPath}`;
    }

    return null;
  } catch (error) {
    console.error("Product listing media signing error:", error);
    return null;
  }
}

async function getProductLogoUrl(
  logo: {
    fileUrl: string;
    storageKey: string | null;
    folder: string | null;
  } | null
) {
  if (!logo) return null;

  if (
    logo.folder === STORAGE_BUCKET &&
    logo.storageKey
  ) {
    const signedUrl = await createSignedReadUrl(logo.storageKey);

    if (signedUrl) {
      return signedUrl;
    }

    return null;
  }

  if (isSafeHttpUrl(logo.fileUrl)) {
    return logo.fileUrl;
  }

  return null;
}

function getProductSummary(
  shortDescription: string | null,
  description: string | null
) {
  if (shortDescription?.trim()) {
    return shortDescription.trim();
  }

  if (description?.trim()) {
    try {
      const parsed = JSON.parse(description);

      if (
        parsed &&
        typeof parsed === "object" &&
        parsed.format === "dimension-nexus-description-v1"
      ) {
        return "Explore this product and discover its features.";
      }
    } catch {
      // Legacy plain-text description.
    }

    return description.trim();
  }

  return "Explore this product and discover its features.";
}

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    where: {
      publishStatus: "published",
      isVisible: true,
    },
    include: {
      logo: {
        select: {
          fileUrl: true,
          storageKey: true,
          folder: true,
          altText: true,
        },
      },
      category: {
        select: {
          name: true,
        },
      },
    },
    orderBy: [
      {
        displayOrder: "asc",
      },
      {
        priority: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
  });

  const productsWithMedia = await Promise.all(
    products.map(async (product) => ({
      ...product,
      logoUrl: await getProductLogoUrl(product.logo),
      summary: getProductSummary(
        product.shortDescription,
        product.description
      ),
    }))
  );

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
          min-width: 0;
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
          color: #22d3ee;
        }

        .dn-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .dn-product-heading {
          min-width: 0;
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

        {productsWithMedia.length > 0 ? (
          <section className="dn-grid">
            {productsWithMedia.map((product) => (
              <article className="dn-card" key={product.id}>
                <div className="dn-card-top">
                  <div className="dn-logo">
                    {product.logoUrl ? (
                      <img
                        src={product.logoUrl}
                        alt={
                          product.logo?.altText ||
                          product.name
                        }
                        loading="lazy"
                      />
                    ) : (
                      "✦"
                    )}
                  </div>

                  <div className="dn-product-heading">
                    <h2>{product.name}</h2>

                    <div className="dn-category">
                      {product.category?.name ||
                        product.type.replace(/_/g, " ") ||
                        "Product"}
                    </div>
                  </div>
                </div>

                <p className="dn-description">
                  {product.summary}
                </p>

                <span className="dn-status">
                  ● Published
                </span>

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
