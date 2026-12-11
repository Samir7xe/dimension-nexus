import type { Metadata } from "next";
import ProductDiscovery from "@/components/ProductDiscovery";

export const metadata: Metadata = {
  title: "Discover Products | Dimension Nexus",
  description:
    "Discover apps, websites, online tools and digital products on Dimension Nexus.",
};

export default function DiscoverPage() {
  return (
    <main className="discover-page">
      <header className="discover-header">
        <span className="discover-eyebrow">
          DIMENSION NEXUS / DISCOVER
        </span>

        <h1>
          Discover Digital
          <span> Products</span>
        </h1>

        <p>
          Explore applications, websites, online tools and digital
          products. Search, filter and find what you need.
        </p>
      </header>

      <section className="discover-content">
        <ProductDiscovery />
      </section>

      <footer className="discover-footer">
        <span>DIMENSION NEXUS</span>
        <span>Explore beyond limits.</span>
      </footer>

      <style>{`
        .discover-page {
          min-height: 100vh;
          min-height: 100dvh;
          padding: 35px 18px 55px;
          color: #eaf4ff;
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(0, 190, 210, 0.13),
              transparent 42%
            ),
            #07111f;
          font-family:
            Inter, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
        }

        .discover-header {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto 35px;
          text-align: center;
        }

        .discover-eyebrow {
          color: #22d3ee;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 2px;
        }

        .discover-header h1 {
          margin: 15px 0 12px;
          color: #f1f7ff;
          font-size: clamp(30px, 6vw, 48px);
          font-weight: 850;
          letter-spacing: -1.5px;
          line-height: 1.15;
        }

        .discover-header h1 span {
          color: #22d3ee;
        }

        .discover-header p {
          max-width: 650px;
          margin: 0 auto;
          color: #91a8c2;
          font-size: 13px;
          line-height: 1.9;
        }

        .discover-content {
          width: 100%;
          max-width: 1150px;
          margin: 0 auto;
        }

        .discover-footer {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          max-width: 1150px;
          margin: 45px auto 0;
          padding-top: 18px;
          border-top: 1px solid #20344a;
          color: #7189a3;
          font-size: 10px;
          letter-spacing: 0.5px;
        }

        .discover-footer span:first-child {
          color: #22d3ee;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        @media (max-width: 600px) {
          .discover-page {
            padding: 28px 13px 40px;
          }

          .discover-header {
            margin-bottom: 25px;
          }

          .discover-header p {
            font-size: 12px;
          }
        }
      `}</style>
    </main>
  );
}
