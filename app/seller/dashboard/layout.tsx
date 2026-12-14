"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SellerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isFashionPage = pathname === "/seller/dashboard/fashion";

  return (
    <>
      {!isFashionPage && (
        <div className="fashion-entry">
          <Link href="/seller/dashboard/fashion" className="fashion-link">
            <span className="fashion-icon">✦</span>

            <span className="fashion-copy">
              <strong>Fashion Marketplace</strong>
              <small>
                Submit and manage your Fashion affiliate products.
              </small>
            </span>

            <span className="fashion-arrow">→</span>
          </Link>
        </div>
      )}

      {children}

      <style jsx global>{`
        .fashion-entry {
          position: relative;
          z-index: 5;
          padding: 14px 18px 0;
          background: #04131b;
        }

        .fashion-link {
          max-width: 1100px;
          min-height: 76px;
          margin: 0 auto;
          padding: 14px 17px;
          display: flex;
          align-items: center;
          gap: 13px;
          border: 1px solid rgba(56, 223, 245, 0.3);
          border-radius: 15px;
          background: linear-gradient(
            110deg,
            rgba(12, 65, 77, 0.8),
            rgba(7, 29, 39, 0.96)
          );
          color: #efffff;
          text-decoration: none;
          transition: border-color 0.2s ease, transform 0.2s ease;
        }

        .fashion-link:hover {
          border-color: #38dff5;
          transform: translateY(-2px);
        }

        .fashion-icon {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 12px;
          color: #04131b;
          background: linear-gradient(135deg, #38dff5, #4ce3a0);
          font-size: 23px;
          font-weight: 900;
        }

        .fashion-copy {
          min-width: 0;
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 5px;
        }

        .fashion-copy strong {
          color: #efffff;
          font-size: 14px;
          font-weight: 800;
        }

        .fashion-copy small {
          color: #9bbfc5;
          font-size: 11px;
          line-height: 1.5;
        }

        .fashion-arrow {
          color: #38dff5;
          font-size: 23px;
          font-weight: 700;
        }

        @media (max-width: 480px) {
          .fashion-entry {
            padding: 12px 12px 0;
          }

          .fashion-link {
            min-height: 70px;
            padding: 12px;
          }

          .fashion-copy strong {
            font-size: 13px;
          }

          .fashion-copy small {
            font-size: 10px;
          }
        }
      `}</style>
    </>
  );
}
