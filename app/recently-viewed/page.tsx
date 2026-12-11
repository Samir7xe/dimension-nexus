"use client";

import Link from "next/link";
import RecentlyViewed from "@/components/RecentlyViewed";

export default function RecentlyViewedPage() {
  return (
    <main className="page">
      <div className="container">
        <header className="header">
          <span className="eyebrow">YOUR BROWSING HISTORY</span>
          <h1>Recently <span>Viewed</span></h1>
          <p>
            Quickly return to products you explored recently.
          </p>
        </header>

        <RecentlyViewed
          title="Your Recently Viewed Products"
          limit={12}
        />

        <div className="actions">
          <Link href="/discover">Explore Products →</Link>
          <Link href="/">Back to Home</Link>
        </div>

        <p className="privacy-note">
          Your recently viewed list is stored locally in this browser.
          It is not shared across devices or browsers.
        </p>
      </div>

      <style jsx>{`
        .page {
          min-height: 100vh;
          padding: 55px 18px 90px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .container {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
        }

        .header {
          margin-bottom: 30px;
        }

        .eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        h1 {
          margin: 10px 0;
          font-size: clamp(32px, 6vw, 46px);
        }

        h1 span {
          color: #35d5e9;
        }

        .header p {
          color: #9fb5c9;
          line-height: 1.7;
        }

        .actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 28px;
        }

        .actions a {
          padding: 11px 16px;
          border: 1px solid #31566b;
          border-radius: 9px;
          color: #35d5e9;
          background: #0b2035;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
        }

        .actions a:hover {
          border-color: #35d5e9;
        }

        .privacy-note {
          margin-top: 28px;
          color: #7894aa;
          font-size: 12px;
          line-height: 1.6;
        }

        @media (max-width: 500px) {
          .page {
            padding: 35px 14px 70px;
          }
        }
      `}</style>
    </main>
  );
}
