import type { Metadata } from "next";
import ProductComparison from "@/components/ProductComparison";

export const metadata: Metadata = {
  title: "Compare Products | Dimension Nexus",
  description:
    "Compare applications, websites, online tools and digital products side by side.",
};

export default function ComparePage() {
  return (
    <main className="compare-page">
      <header className="compare-header">
        <span className="compare-eyebrow">
          DIMENSION NEXUS / PRODUCT COMPARISON
        </span>

        <h1>
          Compare <span>Products</span>
        </h1>

        <p>
          Compare up to four products side by side.
          Explore their specifications, platforms, pricing,
          ratings and available resources before choosing.
        </p>
      </header>

      <section className="compare-content">
        <ProductComparison />
      </section>

      <footer className="compare-footer">
        <strong>DIMENSION NEXUS</strong>
        <span>Make informed digital choices.</span>
      </footer>

      <style>{`
        .compare-page {
          min-height: 100vh;
          min-height: 100dvh;
          padding: 35px 17px 55px;
          color: #eaf4ff;
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(0, 190, 210, 0.13),
              transparent 43%
            ),
            #07111f;
          font-family:
            Inter, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .compare-header {
          max-width: 950px;
          margin: 0 auto 32px;
          text-align: center;
        }

        .compare-eyebrow {
          color: #22d3ee;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.8px;
        }

        .compare-header h1 {
          margin: 15px 0 12px;
          color: #f1f7ff;
          font-size: clamp(30px, 6vw, 46px);
          font-weight: 850;
          letter-spacing: -1.4px;
        }

        .compare-header h1 span {
          color: #22d3ee;
        }

        .compare-header p {
          max-width: 650px;
          margin: 0 auto;
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.9;
        }

        .compare-content {
          max-width: 1150px;
          margin: 0 auto;
        }

        .compare-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          max-width: 1150px;
          margin: 42px auto 0;
          padding-top: 18px;
          border-top: 1px solid #20344a;
          color: #7189a3;
          font-size: 10px;
        }

        .compare-footer strong {
          color: #22d3ee;
          letter-spacing: 1.4px;
        }

        @media(max-width: 600px) {
          .compare-page {
            padding: 27px 12px 40px;
          }

          .compare-header {
            margin-bottom: 24px;
          }

          .compare-header p {
            font-size: 12px;
          }
        }
      `}</style>
    </main>
  );
}
