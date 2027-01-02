
export default function OfferRibbon({
  variant = "default",
}: {
  variant?: "default" | "card";
}) {
  const isCard = variant === "card";

  return (
    <span
      className={`offer-ribbon ${isCard ? "offer-ribbon-card" : ""}`}
      aria-label="Weekly Offer"
    >
      <span className="offer-ribbon-string offer-string-left" />
      <span className="offer-ribbon-string offer-string-right" />
      <span className="offer-ribbon-knot" />
      <span className="offer-ribbon-tag">
        <span className="offer-ribbon-hole" />
        Big New Year
      </span>

      <style>{`
        .offer-ribbon {
          position: absolute;
          top: 5px;
          right: 5px;
          z-index: 5;
          width: 104px;
          height: 43px;
          pointer-events: none;
          filter: drop-shadow(0 2px 3px rgba(0,0,0,.4));
        }

        .offer-ribbon-string {
          position: absolute;
          top: 1px;
          width: 24px;
          height: 17px;
          border-top: 2px solid #ffe9a8;
          border-radius: 50% 50% 0 0;
          filter: drop-shadow(0 0 2px rgba(255,215,130,.8));
        }

        .offer-string-left {
          left: 29px;
          transform: rotate(24deg);
        }

        .offer-string-right {
          right: 29px;
          transform: rotate(-24deg);
        }

        .offer-ribbon-knot {
          position: absolute;
          top: 10px;
          left: 49px;
          z-index: 2;
          width: 9px;
          height: 9px;
          border: 1.5px solid #fff2c5;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #fff1b7, #d18a25 70%);
          box-shadow: 0 0 7px rgba(255,213,115,.9);
        }

        .offer-ribbon-tag {
          position: absolute;
          top: 21px;
          left: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          width: 88px;
          height: 20px;
          box-sizing: border-box;
          transform: rotate(-3deg);
          border: 1px solid #ffe8a5;
          border-radius: 5px 3px 6px 3px;
          background: linear-gradient(110deg, #ffbd42, #f07819 52%, #dc3c27);
          color: #351405;
          font-size: 8px;
          font-weight: 1000;
          letter-spacing: .55px;
          white-space: nowrap;
          text-shadow: 0 1px 0 rgba(255,255,255,.25);
          box-shadow:
            0 2px 6px rgba(0,0,0,.35),
            0 0 9px rgba(255,159,47,.55),
            inset 0 1px 2px rgba(255,255,255,.55);
        }

        .offer-ribbon-hole {
          width: 4px;
          height: 4px;
          flex: 0 0 4px;
          border: 1px solid rgba(255,245,205,.9);
          border-radius: 50%;
          background: #8c3517;
          box-shadow: inset 0 0 2px #321005;
        }

        /* Compact folded ribbon for product cards only */
        .offer-ribbon-card {
          width: 86px;
          height: 36px;
        }

        .offer-ribbon-card .offer-ribbon-string {
          width: 19px;
          height: 13px;
        }

        .offer-ribbon-card .offer-string-left {
          left: 24px;
        }

        .offer-ribbon-card .offer-string-right {
          right: 24px;
        }

        .offer-ribbon-card .offer-ribbon-knot {
          top: 8px;
          left: 40px;
          width: 8px;
          height: 8px;
        }

        .offer-ribbon-card .offer-ribbon-tag {
          top: 17px;
          left: 7px;
          width: 72px;
          height: 17px;
          gap: 3px;
          font-size: 6.5px;
          letter-spacing: .35px;
        }

        .offer-ribbon-card .offer-ribbon-tag::before,
        .offer-ribbon-card .offer-ribbon-tag::after {
          content: "";
          position: absolute;
          top: 2px;
          z-index: -1;
          width: 9px;
          height: 13px;
          background: linear-gradient(110deg, #e87824, #b94324);
          border: 1px solid #ffe8a5;
        }

        .offer-ribbon-card .offer-ribbon-tag::before {
          left: -6px;
          transform: skewY(25deg);
          clip-path: polygon(0 0, 100% 15%, 100% 100%, 0 75%);
        }

        .offer-ribbon-card .offer-ribbon-tag::after {
          right: -6px;
          transform: skewY(-25deg);
          clip-path: polygon(0 15%, 100% 0, 100% 75%, 0 100%);
        }
      `}</style>
    </span>
  );
}
