
import Link from "next/link";

export default function WeeklyDealActions() {
  return (
    <div className="weekly-home-actions">
      <Link
        href="/weekly-best-deals"
        className="weekly-home-button weekly-home-best"
      >
        <span className="rakhi-corner rakhi-tl" aria-hidden="true">
          <i />
        </span>
        <span className="rakhi-corner rakhi-tr" aria-hidden="true">
          <i />
        </span>
        <span className="rakhi-corner rakhi-bl" aria-hidden="true">
          <i />
        </span>
        <span className="rakhi-corner rakhi-br" aria-hidden="true">
          <i />
        </span>

        <span className="weekly-home-sparkle sparkle-left" aria-hidden="true">
          ✦
        </span>
        <span className="weekly-home-best-icon" aria-hidden="true">
          ✧
        </span>
        <span className="weekly-home-label">Best Offer</span>
        <span className="weekly-home-sparkle sparkle-right" aria-hidden="true">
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

        .weekly-home-button::before {
          content: "";
          position: absolute;
          inset: 3px;
          z-index: -1;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 9px;
          pointer-events: none;
        }

        .weekly-home-best {
          border: 1px solid rgba(238,195,105,.75);
          background:
            radial-gradient(
              ellipse at 50% 0%,
              rgba(255,211,125,.2),
              transparent 72%
            ),
            linear-gradient(
              120deg,
              #173b43,
              #142b38 52%,
              #352b1d
            );
          color: #ffe4a4;
          box-shadow:
            inset 0 0 15px rgba(255,204,108,.08),
            0 3px 13px rgba(198,145,57,.12);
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
            #ffe3a0,
            transparent
          );
          opacity: .8;
        }

        /* Small rakhi-style corner decorations */
        .rakhi-corner {
          position: absolute;
          z-index: 3;
          width: 17px;
          height: 15px;
          pointer-events: none;
        }

        .rakhi-corner::before {
          content: "";
          position: absolute;
          width: 11px;
          height: 7px;
          border: 1px solid #f6d58c;
          border-radius: 50%;
          opacity: .9;
        }

        .rakhi-corner i {
          position: absolute;
          display: block;
          width: 5px;
          height: 5px;
          border: 1px solid #fff0bd;
          border-radius: 50%;
          background: radial-gradient(circle, #ffe9a8, #b77b35);
          box-shadow: 0 0 5px rgba(255,218,139,.45);
        }

        .rakhi-tl {
          top: 3px;
          left: 3px;
          transform: rotate(-28deg);
        }

        .rakhi-tl::before {
          top: 2px;
          left: 1px;
          border-right-color: transparent;
        }

        .rakhi-tl i {
          top: 8px;
          left: 8px;
        }

        .rakhi-tr {
          top: 3px;
          right: 3px;
          transform: rotate(28deg);
        }

        .rakhi-tr::before {
          top: 2px;
          right: 1px;
          border-left-color: transparent;
        }

        .rakhi-tr i {
          top: 8px;
          right: 8px;
        }

        .rakhi-bl {
          bottom: 3px;
          left: 3px;
          transform: rotate(28deg);
        }

        .rakhi-bl::before {
          bottom: 2px;
          left: 1px;
          border-right-color: transparent;
        }

        .rakhi-bl i {
          bottom: 8px;
          left: 8px;
        }

        .rakhi-br {
          right: 3px;
          bottom: 3px;
          transform: rotate(-28deg);
        }

        .rakhi-br::before {
          right: 1px;
          bottom: 2px;
          border-left-color: transparent;
        }

        .rakhi-br i {
          right: 8px;
          bottom: 8px;
        }

        .weekly-home-best:hover {
          border-color: #ffe2a0;
          box-shadow:
            inset 0 0 18px rgba(255,204,108,.12),
            0 0 17px rgba(229,173,67,.2);
          transform: translateY(-2px);
        }

        .weekly-home-best-icon {
          color: #ffe3a0;
          font-size: 19px;
          line-height: 1;
          text-shadow: 0 0 10px rgba(255,211,108,.7);
        }

        .weekly-home-label {
          position: relative;
          z-index: 2;
          white-space: nowrap;
        }

        .weekly-home-sparkle {
          position: absolute;
          color: #ffe5a7;
          font-size: 10px;
          text-shadow: 0 0 8px currentColor;
          pointer-events: none;
        }

        .sparkle-left {
          top: 6px;
          left: 9px;
        }

        .sparkle-right {
          right: 9px;
          bottom: 6px;
          color: #79e9dc;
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

          .weekly-home-sparkle {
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
