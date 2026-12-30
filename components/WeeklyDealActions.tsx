
import Link from "next/link";

export default function WeeklyDealActions() {
  return (
    <div className="weekly-home-actions">
      <Link
        href="/weekly-best-deals"
        className="weekly-home-button weekly-home-best"
      >
        <span className="weekly-home-star" aria-hidden="true">★</span>
        <span>Best Offer</span>
      </Link>

      <button
        type="button"
        className="weekly-home-button weekly-home-placeholder"
        aria-label="Coming soon"
      >
        <span>Coming Soon</span>
      </button>

      <style>{`
        .weekly-home-actions {
          width: 94%;
          margin: 11px auto 0;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .weekly-home-button {
          position: relative;
          min-width: 0;
          min-height: 46px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 9px 8px;
          border: 1px solid rgba(229,173,67,.48);
          border-radius: 12px;
          background: linear-gradient(
            135deg,
            rgba(229,173,67,.15),
            rgba(20,35,48,.92)
          );
          color: var(--text);
          font: inherit;
          font-size: 12px;
          font-weight: 850;
          text-align: center;
          text-decoration: none;
          cursor: pointer;
          transition: border-color .2s ease, transform .2s ease;
        }

        .weekly-home-button:hover {
          border-color: #e5ad43;
          transform: translateY(-2px);
        }

        .weekly-home-star {
          color: #ffd36c;
          font-size: 17px;
          line-height: 1;
          filter: drop-shadow(0 0 7px rgba(229,173,67,.65));
        }

        .weekly-home-placeholder {
          border-color: var(--line);
          background: var(--surface);
          color: var(--muted);
          cursor: default;
        }

        .weekly-home-placeholder:hover {
          border-color: var(--line);
          transform: none;
        }

        @media(prefers-reduced-motion:reduce) {
          .weekly-home-button {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
