import Link from "next/link";
import ProductGalleryViewer from "@/components/ProductGalleryViewer";

type FashionMediaItem = {
  id: string;
  name: string;
  altText: string | null;
  mediaType: string;
  mimeType: string | null;
  url: string | null;
};

type Props = {
  name: string;
  slug: string;
  typeLabel: string;
  categoryName: string;
  subcategoryName: string | null;
  status: string;
  shortDescription: string | null;
  descriptionPreview: string;
  logoUrl: string | null;
  logoAlt: string | null;
  imageGalleryItems: FashionMediaItem[];
  videoGalleryItems: FashionMediaItem[];
  actionUrl: string | null;
  actionLabel: string;
  comingSoon: boolean;
};

export default function FashionProductDetails({
  name,
  slug,
  typeLabel,
  categoryName,
  subcategoryName,
  status,
  shortDescription,
  descriptionPreview,
  logoUrl,
  logoAlt,
  imageGalleryItems,
  videoGalleryItems,
  actionUrl,
  actionLabel,
  comingSoon,
}: Props) {
  return (
    <main className="fashion-detail-page">
      <header className="fashion-detail-header">
        <nav className="fashion-detail-nav">
          <Link href="/fashion" className="fashion-detail-brand">
            DIMENSION <span>NEXUS</span>
          </Link>

          <Link href="/fashion" className="fashion-back-link">
            ← FASHION COLLECTIONS
          </Link>
        </nav>

        <div className="fashion-detail-hero">
          <div className="fashion-detail-copy">
            <span className="fashion-detail-eyebrow">
              DIMENSION NEXUS / FASHION
            </span>

            <span className="fashion-detail-status">{status}</span>

            <h1>{name}</h1>

            <p className="fashion-detail-category">
              {categoryName}
              {subcategoryName ? ` / ${subcategoryName}` : ""}
            </p>

            {shortDescription && (
              <p className="fashion-detail-summary">
                {shortDescription}
              </p>
            )}

            <div className="fashion-detail-actions">
              {comingSoon ? (
                <span className="fashion-detail-disabled">
                  {actionLabel}
                </span>
              ) : actionUrl ? (
                <a
                  href={actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fashion-detail-primary"
                >
                  {actionLabel} <span>↗</span>
                </a>
              ) : null}

              <Link
                href="/fashion"
                className="fashion-detail-secondary"
              >
                Explore Fashion
              </Link>
            </div>
          </div>

          <div className="fashion-detail-art">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={logoAlt || `${name} image`}
              />
            ) : (
              <div className="fashion-detail-placeholder">✦</div>
            )}
            <span>STYLE / EXPRESSION / IDENTITY</span>
          </div>
        </div>
      </header>

      <section className="fashion-detail-content">
        <div className="fashion-detail-section-heading">
          <span>01 / PRODUCT INFORMATION</span>
          <h2>Discover the Details</h2>
        </div>

        <section className="fashion-description-section">
          <h3>About this Product</h3>

          <div className="fashion-description-frame">
            <iframe
              title={`${name} description`}
              srcDoc={descriptionPreview}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              loading="lazy"
            />
          </div>
        </section>

        {imageGalleryItems.length > 0 && (
          <section className="fashion-gallery-section">
            <div className="fashion-detail-section-heading">
              <span>02 / VISUAL COLLECTION</span>
              <h2>Product Gallery</h2>
            </div>

            <ProductGalleryViewer
              items={imageGalleryItems}
              productName={name}
            />
          </section>
        )}

        {videoGalleryItems.length > 0 && (
          <section className="fashion-video-section">
            <div className="fashion-detail-section-heading">
              <span>03 / VIDEO COLLECTION</span>
              <h2>Product Videos</h2>
            </div>

            <div className="fashion-video-grid">
              {videoGalleryItems.map((item) => (
                <article className="fashion-video-card" key={item.id}>
                  <video
                    src={item.url || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={
                      item.altText ||
                      item.name ||
                      `${name} video`
                    }
                  />
                  {item.name && <span>{item.name}</span>}
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="fashion-product-overview">
          <span>PRODUCT OVERVIEW</span>
          <div>
            <p>
              <small>Product</small>
              <strong>{name}</strong>
            </p>

            <p>
              <small>Category</small>
              <strong>{categoryName}</strong>
            </p>

            {subcategoryName && (
              <p>
                <small>Subcategory</small>
                <strong>{subcategoryName}</strong>
              </p>
            )}

            <p>
              <small>Product Type</small>
              <strong>{typeLabel}</strong>
            </p>

            <p>
              <small>Product ID</small>
              <strong>{slug}</strong>
            </p>
          </div>
        </section>

        <div className="fashion-detail-bottom">
          <Link href="/fashion">← Back to Fashion</Link>
          <Link href="/products">Explore All Products ↗</Link>
        </div>
      </section>

      <footer className="fashion-detail-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>

      <style>{`
        .fashion-detail-page {
          min-height: 100vh;
          overflow: hidden;
          background: #04131b;
          color: #effafa;
        }

        .fashion-detail-header {
          padding: 0 max(20px, calc((100% - 1180px) / 2));
          border-bottom: 1px solid rgba(169,220,220,.13);
          background:
            radial-gradient(ellipse at 80% 45%, rgba(14,106,113,.25), transparent 40%),
            linear-gradient(125deg, #092631, #04131b 75%);
        }

        .fashion-detail-nav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          min-height: 72px;
          border-bottom: 1px solid rgba(169,220,220,.12);
        }

        .fashion-detail-brand {
          color: #f0fbfa;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: .12em;
        }

        .fashion-detail-brand span {
          color: #38dff5;
        }

        .fashion-back-link {
          color: #9fc2c5;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .08em;
        }

        .fashion-detail-hero {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(260px, .8fr);
          align-items: center;
          gap: 40px;
          min-height: 440px;
          padding: 55px 0;
        }

        .fashion-detail-copy {
          min-width: 0;
        }

        .fashion-detail-eyebrow,
        .fashion-detail-section-heading > span,
        .fashion-product-overview > span {
          display: block;
          color: #70d5cb;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .18em;
        }

        .fashion-detail-status {
          display: inline-flex;
          margin-top: 18px;
          padding: 6px 9px;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 5px;
          background: rgba(56,223,245,.08);
          color: #a8edf1;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .1em;
        }

        .fashion-detail-copy h1 {
          margin: 17px 0 10px;
          font-size: clamp(34px, 6vw, 58px);
          line-height: 1.08;
          letter-spacing: -.055em;
          overflow-wrap: anywhere;
        }

        .fashion-detail-category {
          color: #70d5cb;
          font-size: 11px;
          font-weight: 800;
        }

        .fashion-detail-summary {
          max-width: 540px;
          margin-top: 20px;
          color: #a1b9bd;
          font-size: 12px;
          line-height: 1.9;
          overflow-wrap: anywhere;
        }

        .fashion-detail-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 25px;
        }

        .fashion-detail-primary,
        .fashion-detail-secondary,
        .fashion-detail-disabled {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 43px;
          padding: 0 15px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 900;
        }

        .fashion-detail-primary {
          border: 1px solid #38dff5;
          background: #38dff5;
          color: #04131b;
        }

        .fashion-detail-secondary,
        .fashion-detail-disabled {
          border: 1px solid rgba(56,223,245,.3);
          background: rgba(56,223,245,.07);
          color: #a8edf1;
        }

        .fashion-detail-disabled {
          opacity: .7;
        }

        .fashion-detail-art {
          position: relative;
          display: grid;
          place-items: center;
          min-height: 300px;
          padding: 20px;
          border: 1px solid rgba(56,223,245,.2);
          border-radius: 18px;
          background: linear-gradient(145deg, #103440, #071923);
          box-shadow: 0 20px 70px rgba(0,0,0,.18);
        }

        .fashion-detail-art img {
          display: block;
          width: 100%;
          max-height: 330px;
          object-fit: contain;
          border-radius: 10px;
        }

        .fashion-detail-placeholder {
          color: #38dff5;
          font-size: 100px;
        }

        .fashion-detail-art > span {
          position: absolute;
          right: 12px;
          bottom: 12px;
          left: 12px;
          color: #78aeb2;
          font-size: 8px;
          text-align: center;
          letter-spacing: .15em;
        }

        .fashion-detail-content {
          width: min(1180px, 100%);
          margin: 0 auto;
          padding: 65px 20px 80px;
        }

        .fashion-detail-section-heading {
          margin-bottom: 22px;
        }

        .fashion-detail-section-heading h2 {
          margin: 9px 0 0;
          font-size: clamp(24px, 4vw, 34px);
          letter-spacing: -.04em;
        }

        .fashion-description-section,
        .fashion-gallery-section,
        .fashion-video-section {
          margin-top: 35px;
        }

        .fashion-description-section h3 {
          margin: 0 0 13px;
          font-size: 16px;
        }

        .fashion-description-frame {
          width: 100%;
          overflow: hidden;
          border: 1px solid #29465d;
          border-radius: 12px;
          background: #fff;
        }

        .fashion-description-frame iframe {
          display: block;
          width: 100%;
          min-height: 420px;
          border: 0;
          background: #fff;
        }

        .fashion-video-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 15px;
        }

        .fashion-video-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid rgba(169,220,220,.15);
          border-radius: 11px;
          background: #091e29;
        }

        .fashion-video-card video {
          display: block;
          width: 100%;
          max-height: 420px;
          background: #020b12;
          object-fit: contain;
        }

        .fashion-video-card span {
          display: block;
          padding: 10px;
          color: #a8c7ca;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .fashion-product-overview {
          margin-top: 45px;
          padding: 20px;
          border: 1px solid rgba(56,223,245,.2);
          border-radius: 12px;
          background: linear-gradient(145deg, #0b2631, #071923);
        }

        .fashion-product-overview > div {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin-top: 17px;
        }

        .fashion-product-overview p {
          display: grid;
          gap: 6px;
          min-width: 0;
          margin: 0;
          padding: 12px;
          border: 1px solid rgba(169,220,220,.1);
          border-radius: 8px;
          background: rgba(2,13,20,.35);
        }

        .fashion-product-overview small {
          color: #70b6b7;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .1em;
          text-transform: uppercase;
        }

        .fashion-product-overview strong {
          color: #e5f7f6;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .fashion-detail-bottom {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
          margin-top: 35px;
        }

        .fashion-detail-bottom a {
          color: #8ce8e3;
          font-size: 10px;
          font-weight: 850;
        }

        .fashion-detail-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 23px max(20px, calc((100% - 1180px) / 2));
          border-top: 1px solid rgba(169,220,220,.12);
          color: #9bb4b9;
          font-size: 10px;
        }

        .fashion-detail-footer a {
          color: #7ce0ce;
          font-weight: 900;
        }

        @media (max-width: 700px) {
          .fashion-detail-hero {
            grid-template-columns: 1fr;
            gap: 25px;
            padding: 45px 0;
          }

          .fashion-detail-art {
            min-height: 240px;
          }

          .fashion-detail-art img {
            max-height: 260px;
          }

          .fashion-detail-content {
            padding: 45px 16px 60px;
          }

          .fashion-description-frame iframe {
            min-height: 360px;
          }
        }

        @media (max-width: 430px) {
          .fashion-detail-nav {
            min-height: 62px;
          }

          .fashion-back-link {
            font-size: 8px;
          }

          .fashion-detail-copy h1 {
            font-size: 36px;
          }

          .fashion-product-overview {
            padding: 14px;
          }

          .fashion-product-overview > div {
            grid-template-columns: 1fr;
          }

          .fashion-detail-footer {
            flex-direction: column;
            padding: 20px 16px;
          }
        }
      `}</style>
    </main>
  );
      }
