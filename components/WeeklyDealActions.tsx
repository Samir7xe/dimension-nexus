
import Link from "next/link";

export default function WeeklyDealActions() {
  return (
    <div className="weekly-home-actions">
      <Link
        href="/weekly-best-deals"
        className="weekly-home-button weekly-home-best"
      >
        <span className="best-offer-thread thread-left" aria-hidden="true" />
        <span className="best-offer-thread thread-right" aria-hidden="true" />
        <span className="best-offer-knot" aria-hidden="true" />

        <span className="best-offer-sparkle sparkle-left" aria-hidden="true">
          ✦
        </span>

        <span className="weekly-home-best-icon" aria-hidden="true">
          ✧
        </span>

        <span className="weekly-home-label">Best Offer</span>

        <span className="best-offer-sparkle sparkle-right" aria-hidden="true">
          ✦
        </span>
      </Link>

      <Link
        href="/fashion/getups"
        className="weekly-home-button weekly-home-getup"
      >
        <span className="weekly-home-getup-icon" aria-hidden="true">
          ✧
        </span>
        <span className="weekly-home-label">All Getup</span>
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
          isolation: isolate;
          min-width: 0;
          min-height: 49px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 9px 7px;
          overflow: hidden;
          border-radius: 12px;
          font: inherit;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: .025em;
          text-align: center;
          text-decoration: none;
          -webkit-tap-highlight-color: transparent;
          transition:
            transform .22s ease,
            border-color .22s ease,
            box-shadow .22s ease;
        }

        /* Weekly Offer tag-inspired Best Offer button */
        .weekly-home-best {
          border: 1px solid #ffe8a5;
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(255,255,220,.42),
              transparent 68%
            ),
            linear-gradient(
              110deg,
              #ffbd42,
              #f07819 52%,
              #dc3c27
            );
          color: #351405;
          box-shadow:
            0 3px 10px rgba(0,0,0,.25),
            0 0 12px rgba(255,159,47,.38),
            inset 0 1px 3px rgba(255,255,255,.55);
        }

        .weekly-home-best::before {
          content: "";
          position: absolute;
          inset: 3px;
          z-index: -1;
          border: 1px solid rgba(255,245,205,.45);
          border-radius: 9px;
          pointer-events: none;
        }

        .weekly-home-best::after {
          content: "";
          position: absolute;
          top: 0;
          left: 15%;
          width: 70%;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            #fff5c9,
            transparent
          );
          opacity: .95;
        }

        /* Decorative tied thread */
        .best-offer-thread {
          position: absolute;
          top: 1px;
          width: 25px;
          height: 13px;
          border-top: 2px solid #fff0b7;
          border-radius: 50% 50% 0 0;
          filter: drop-shadow(0 0 3px rgba(255,215,130,.95));
          pointer-events: none;
        }

        .thread-left {
          left: calc(50% - 24px);
          transform: rotate(24deg);
        }

        .thread-right {
          right: calc(50% - 24px);
          transform: rotate(-24deg);
        }

        .best-offer-knot {
          position: absolute;
          top: 8px;
          left: calc(50% - 4px);
          z-index: 2;
          width: 8px;
          height: 8px;
          border: 1.5px solid #fff2c5;
          border-radius: 50%;
          background: radial-gradient(
            circle at 35% 30%,
            #fff1b7,
            #d18a25 70%
          );
          box-shadow: 0 0 7px rgba(255,213,115,.9);
          pointer-events: none;
        }

        .weekly-home-best-icon {
          position: relative;
          z-index: 2;
          color: #4b1b08;
          font-size: 19px;
          line-height: 1;
          text-shadow: 0 1px 0 rgba(255,255,255,.3);
        }

        .weekly-home-label {
          position: relative;
          z-index: 2;
          white-space: nowrap;
        }

        .best-offer-sparkle {
          position: absolute;
          z-index: 2;
          color: #fff5c9;
          font-size: 10px;
          text-shadow: 0 0 8px currentColor;
          pointer-events: none;
        }

        .sparkle-left {
          bottom: 6px;
          left: 9px;
        }

        .sparkle-right {
          right: 9px;
          bottom: 6px;
          color: #fff1b7;
        }

        .weekly-home-best:hover {
          border-color: #fff5c9;
          box-shadow:
            0 4px 14px rgba(0,0,0,.3),
            0 0 19px rgba(255,159,47,.55),
            inset 0 1px 4px rgba(255,255,255,.65);
          transform: translateY(-2px);
        }

        /* All Getup button remains unchanged */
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
            min-height: 46px;
            padding: 8px 4px;
            font-size: 11px;
          }

          .best-offer-sparkle {
            font-size: 8px;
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
