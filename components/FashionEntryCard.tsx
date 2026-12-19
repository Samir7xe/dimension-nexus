
import Link from "next/link";
import FashionArtwork from "./FashionArtwork";

export default function FashionEntryCard() {
  return (
    <section
      className="fashion-entry-section"
      aria-labelledby="fashion-entry-title"
    >
      <Link
        href="/fashion"
        className="fashion-entry-card"
        aria-label="Explore Fashion — Open Fashion collections"
      >
        <div className="fashion-entry-glow" aria-hidden="true" />

        <span className="fashion-entry-eyebrow">
          DIMENSION NEXUS
        </span>

        <h2 id="fashion-entry-title" className="fashion-entry-heading">
          FASHION
        </h2>

        <div className="fashion-art">
          <FashionArtwork />
        </div>

        <span className="fashion-entry-button">
          Explore Fashion
        </span>
      </Link>

      <style>{`
        .fashion-entry-section {
          width: 100%;
          max-width: 1320px;
          margin: 0 auto;
          padding: 12px 5px 24px;
          display: flex;
          justify-content: center;
        }

        .fashion-entry-card {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          gap: 4px;
          width: 350px;
          max-width: 100%;
          height: 250px;
          min-height: 250px;
          padding: 13px 10px 12px;
          overflow: hidden;
          isolation: isolate;
          border: 1px solid rgba(93, 226, 220, .3);
          border-radius: 19px;
          background:
            radial-gradient(ellipse at 50% 45%, rgba(28, 143, 160, .2), transparent 62%),
            linear-gradient(120deg, #102F3B 0%, #071D29 60%, #061923 100%);
          color: inherit;
          text-decoration: none;
          -webkit-tap-highlight-color: transparent;
          transition: border-color .25s ease, transform .25s ease, box-shadow .25s ease;
        }

        .fashion-entry-card:hover {
          border-color: rgba(93, 226, 220, .6);
          transform: translateY(-2px);
          box-shadow: 0 14px 35px rgba(0, 0, 0, .2);
        }

        .fashion-entry-card:focus-visible {
          outline: 2px solid #58E5D9;
          outline-offset: 4px;
        }

        .fashion-entry-glow {
          position: absolute;
          z-index: -1;
          top: 15%;
          left: 20%;
          width: 60%;
          height: 55%;
          border-radius: 50%;
          background: rgba(37, 204, 196, .16);
          filter: blur(48px);
          pointer-events: none;
        }

        .fashion-entry-eyebrow {
          position: relative;
          z-index: 2;
          color: #83D9D0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .22em;
        }

        .fashion-entry-heading {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        .fashion-art {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 165px;
          flex: 0 0 165px;
          overflow: hidden;
        }

        .fashion-art canvas {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .fashion-entry-button {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 150px;
          min-height: 34px;
          margin-top: auto;
          border: 1px solid rgba(91, 229, 219, .48);
          border-radius: 8px;
          background: rgba(67, 213, 204, .13);
          color: #C9FFF6;
          font-size: 10px;
          font-weight: 850;
          letter-spacing: .02em;
          transition: background .2s ease, border-color .2s ease;
        }

        .fashion-entry-card:hover .fashion-entry-button {
          background: rgba(67, 213, 204, .24);
          border-color: rgba(91, 229, 219, .8);
        }

        @media (max-width: 600px) {
          .fashion-entry-section {
            padding: 9px 5px 20px;
          }

          .fashion-entry-card {
            width: 350px;
            height: 250px;
            min-height: 250px;
            padding: 13px 8px 12px;
            border-radius: 15px;
          }

          .fashion-art {
            height: 165px;
            flex-basis: 165px;
          }
        }

        @media (max-width: 350px) {
          .fashion-entry-card {
            width: 100%;
          }

          .fashion-art {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-entry-card,
          .fashion-entry-button {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
