import Link from "next/link";

export default function FashionEntryCard() {
  return (
    <section className="fashion-entry-section" aria-labelledby="fashion-entry-title">
      <div className="fashion-entry-card">
        <div className="fashion-entry-content">
          <span className="fashion-entry-eyebrow">
            DIMENSION NEXUS / FASHION
          </span>

          <h2 id="fashion-entry-title">
            Discover Your <span>Style.</span>
          </h2>

          <p>
            Explore fashion products, discover new collections
            and find something that matches your style.
          </p>

          <Link href="/fashion" className="fashion-entry-button">
            Explore Fashion <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="fashion-entry-visual" aria-hidden="true">
          <div className="fashion-entry-orbit fashion-entry-orbit-one" />
          <div className="fashion-entry-orbit fashion-entry-orbit-two" />
          <div className="fashion-entry-symbol">✦</div>
          <span className="fashion-entry-caption">STYLE / EXPRESSION</span>
        </div>
      </div>

      <style>{`
        .fashion-entry-section {
          width: 100%;
          max-width: 1320px;
          margin: 0 auto;
          padding: 30px 6.2% 75px;
        }

        .fashion-entry-card {
          position: relative;
          min-height: 310px;
          display: grid;
          grid-template-columns: 1.1fr .9fr;
          align-items: center;
          overflow: hidden;
          border: 1px solid rgba(56,223,245,.2);
          border-radius: 18px;
          background:
            radial-gradient(circle at 82% 50%, rgba(22,143,189,.2), transparent 35%),
            linear-gradient(125deg, #0b2935, #061923 75%);
        }

        .fashion-entry-content {
          position: relative;
          z-index: 2;
          padding: 42px;
        }

        .fashion-entry-eyebrow {
          color: #79d7d1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        .fashion-entry-content h2 {
          margin: 17px 0 12px;
          color: #f0fbfa;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(30px, 4vw, 47px);
          line-height: 1.15;
          letter-spacing: -.05em;
        }

        .fashion-entry-content h2 span {
          color: #38dff5;
        }

        .fashion-entry-content p {
          max-width: 430px;
          margin: 0;
          color: #9bb4b9;
          font-size: 13px;
          line-height: 1.9;
        }

        .fashion-entry-button {
          min-height: 45px;
          width: fit-content;
          margin-top: 25px;
          padding: 0 18px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          border: 1px solid rgba(56,223,245,.35);
          border-radius: 7px;
          background: rgba(56,223,245,.1);
          color: #a8edf1;
          font-size: 11px;
          font-weight: 800;
          transition: background .2s ease, transform .2s ease;
        }

        .fashion-entry-button:hover {
          transform: translateY(-2px);
          background: rgba(56,223,245,.18);
        }

        .fashion-entry-visual {
          position: relative;
          min-height: 270px;
          display: grid;
          place-items: center;
          overflow: hidden;
        }

        .fashion-entry-orbit {
          position: absolute;
          width: 210px;
          height: 210px;
          border: 1px solid rgba(56,223,245,.22);
          border-radius: 50%;
          transform: rotate(-25deg) scaleY(.7);
        }

        .fashion-entry-orbit-one {
          width: 250px;
          height: 250px;
        }

        .fashion-entry-orbit-two {
          width: 180px;
          height: 280px;
          border-color: rgba(76,227,160,.2);
          transform: rotate(45deg) scaleY(.7);
        }

        .fashion-entry-symbol {
          position: relative;
          z-index: 1;
          width: 112px;
          height: 112px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.35);
          border-radius: 30px;
          background: linear-gradient(145deg, rgba(19,83,96,.8), rgba(6,27,38,.9));
          box-shadow: 0 0 55px rgba(56,223,245,.16);
          color: #38dff5;
          font-size: 55px;
        }

        .fashion-entry-caption {
          position: absolute;
          bottom: 18px;
          color: #79aeb2;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .2em;
        }

        @media (max-width: 650px) {
          .fashion-entry-section {
            padding: 15px 19px 55px;
          }

          .fashion-entry-card {
            grid-template-columns: 1fr;
            min-height: auto;
          }

          .fashion-entry-content {
            padding: 27px 23px 8px;
          }

          .fashion-entry-content h2 {
            font-size: 32px;
          }

          .fashion-entry-content p {
            font-size: 12px;
          }

          .fashion-entry-visual {
            min-height: 190px;
          }

          .fashion-entry-symbol {
            width: 85px;
            height: 85px;
            border-radius: 23px;
            font-size: 42px;
          }

          .fashion-entry-orbit-one {
            width: 190px;
            height: 190px;
          }

          .fashion-entry-orbit-two {
            width: 140px;
            height: 220px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-entry-button {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
