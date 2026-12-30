
export default function OfferRibbon() {
  return (
    <span className="offer-ribbon" aria-label="Special Offer">
      <span className="offer-ribbon-thread" />
      <span className="offer-ribbon-knot">✦</span>
      <span className="offer-ribbon-tag">OFFER</span>

      <style>{`
        .offer-ribbon {
          position: absolute;
          top: 7px;
          right: 7px;
          z-index: 5;
          width: 43px;
          height: 43px;
          pointer-events: none;
        }

        .offer-ribbon-thread {
          position: absolute;
          top: 1px;
          right: 8px;
          width: 25px;
          height: 19px;
          border-top: 1.5px solid #f7d98b;
          border-right: 1.5px solid #f7d98b;
          border-radius: 0 12px 0 0;
          transform: rotate(12deg);
          filter: drop-shadow(0 1px 1px rgba(0,0,0,.4));
        }

        .offer-ribbon-knot {
          position: absolute;
          top: 12px;
          right: 8px;
          z-index: 2;
          display: grid;
          width: 11px;
          height: 11px;
          place-items: center;
          border: 1px solid #ffe9ae;
          border-radius: 50%;
          background: #b77b28;
          color: #fff2c9;
          font-size: 7px;
          box-shadow: 0 1px 4px rgba(0,0,0,.35);
        }

        .offer-ribbon-tag {
          position: absolute;
          top: 23px;
          right: 0;
          display: grid;
          width: 39px;
          height: 17px;
          place-items: center;
          transform: rotate(-9deg);
          border: 1px solid #ffe1a0;
          border-radius: 5px 2px 5px 2px;
          background: linear-gradient(135deg, #e84a4d, #a90d27);
          color: #fff5d9;
          font-size: 7px;
          font-weight: 1000;
          letter-spacing: 1px;
          text-shadow: 0 1px 2px rgba(70,0,0,.6);
          box-shadow:
            0 2px 5px rgba(0,0,0,.3),
            inset 0 1px 2px rgba(255,255,255,.2);
        }
      `}</style>
    </span>
  );
}
