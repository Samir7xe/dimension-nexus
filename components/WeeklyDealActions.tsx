
import Link from "next/link";
import OfferRibbon from "./OfferRibbon";

export default function WeeklyDealActions() {
  return (
    <div className="weekly-home-actions">
      <Link
        href="/weekly-best-deals"
        className="weekly-home-button weekly-home-best"
        aria-label="Weekly Offer"
      >
        <span className="weekly-home-offer-shell">
          <OfferRibbon />
        </span>
      </Link>

      <Link
        href="/fashion/getups"
        className="weekly-home-button weekly-home-getup"
      >
        <span className="weekly-home-getup-icon" aria-hidden="true">
          ✧
        </span>
        <span className="weekly-home-label">Outfit Combos</span>
        <span className="weekly-home-arrow" aria-hidden="true">
          ↗
        </span>
      </Link>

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
          box-sizing: border-box;
          min-width: 0;
          height: 49px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9px 7px;
          border-radius: 12px;
          font: inherit;
          font-size: 12px;
          font-weight: 900;
          text-align: center;
          text-decoration: none;
          -webkit-tap-highlight-color: transparent;
          transition: transform .22s ease, box-shadow .22s ease;
        }

        .weekly-home-best {
          overflow: visible;
          border: 1px solid rgba(255, 190, 75, .75);
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(255, 177, 58, .16),
              transparent 72%
            ),
            linear-gradient(
              120deg,
              #49301a,
              #34251b 55%,
              #49301a
            );
          box-shadow:
            inset 0 0 15px rgba(255, 177, 58, .08),
            0 3px 13px rgba(255, 159, 47, .1);
        }

        .weekly-home-offer-shell {
          position: relative;
          display: block;
          width: 100%;
          height: 100%;
          flex: 1 1 auto;
          overflow: visible;
        }

        
        .weekly-home-offer-shell .offer-ribbon {
          top: 0px;
          right: 50%;
          width: 104px;
          height: 43px;
          transform: translateX(50%) scale(1.15);
          transform-origin: center center;
        }

        .weekly-home-offer-shell .offer-ribbon-tag {
          top: 1px;
          left: 2px;
          width: 100px;
          height: 22px;
          font-size: 9px;
          transform: rotate(-3deg) scale(1.18);
          transform-origin: center center;
        }
                .weekly-home-offer-shell .offer-ribbon-string {
          top: -10px;
          z-index: 3;
        }

        .weekly-home-offer-shell .offer-ribbon-knot {
          top: -2px;
          z-index: 4;
        }


        .weekly-home-best:hover {
          border-color: #ffe1a0;
          box-shadow:
            inset 0 0 18px rgba(255, 177, 58, .13),
            0 0 17px rgba(255, 159, 47, .2);
          transform: translateY(-2px);
        }

        .weekly-home-getup {
          border: 1px solid rgba(92,218,210,.65);
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(91,224,213,.19),
              transparent 72%
            ),
            linear-gradient(
              120deg,
              #103c49,
              #102c3a 55%,
              #153d3d
            );
          color: #c7fff3;
          box-shadow:
            inset 0 0 15px rgba(79,221,209,.08),
            0 3px 13px rgba(51,192,183,.1);
        }

        .weekly-home-getup:hover {
          border-color: #8af5e8;
          box-shadow:
            inset 0 0 18px rgba(79,221,209,.13),
            0 0 17px rgba(51,192,183,.2);
          transform: translateY(-2px);
        }

        .weekly-home-getup-icon {
          color: #a1fff0;
          font-size: 18px;
          line-height: 1;
          text-shadow: 0 0 9px rgba(91,224,213,.7);
        }

        .weekly-home-label {
          position: relative;
          white-space: nowrap;
        }

        .weekly-home-arrow {
          color: #9df2e5;
          font-size: 14px;
          font-weight: 900;
        }

        @media(max-width: 360px) {
          .weekly-home-actions {
            gap: 7px;
          }

          .weekly-home-button {
            gap: 5px;
            height: 46px;
            padding: 8px 4px;
            font-size: 11px;
          }

          .weekly-home-offer-shell :global(.offer-ribbon) {
            transform: translateX(50%) scale(1);
          }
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
