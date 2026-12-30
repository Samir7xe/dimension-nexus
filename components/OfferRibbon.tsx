export default function OfferRibbon() {
  return (
    <span className="offer-ribbon" aria-label="Special Offer">
      <span className="offer-ribbon-text">OFFER</span>

      <style>{`
        .offer-ribbon {
          position: absolute;
          top: 13px;
          right: -34px;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 132px;
          height: 31px;
          overflow: hidden;
          transform: rotate(45deg);
          transform-origin: center;
          background:
            linear-gradient(
              180deg,
              #f34b52 0%,
              #cf172b 48%,
              #a90d22 100%
            );
          border-top: 1px solid #ffd98a;
          border-bottom: 1px solid #ffd98a;
          box-shadow:
            0 3px 8px rgba(0,0,0,.32),
            inset 0 1px 2px rgba(255,255,255,.25);
          pointer-events: none;
        }

        .offer-ribbon::before {
          content: "";
          position: absolute;
          inset: 4px 0;
          border-top: 1px dashed #ffe6a5;
          border-bottom: 1px dashed #ffe6a5;
          opacity: .95;
        }

        .offer-ribbon::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255,255,255,.16),
            transparent
          );
        }

        .offer-ribbon-text {
          position: relative;
          z-index: 1;
          color: #fff4d6;
          font-size: 11px;
          font-weight: 1000;
          letter-spacing: 2.5px;
          text-shadow: 0 1px 3px rgba(75,0,0,.65);
        }
      `}</style>
    </span>
  );
}
