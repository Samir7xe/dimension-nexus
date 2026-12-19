
import Link from "next/link";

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

        <div className="fashion-entry-orbit fashion-entry-orbit-one" aria-hidden="true" />
        <div className="fashion-entry-orbit fashion-entry-orbit-two" aria-hidden="true" />

        <div className="fashion-entry-content">
          <span className="fashion-entry-eyebrow">
            DIMENSION NEXUS
          </span>

          <h2 id="fashion-entry-title">FASHION</h2>

          <span className="fashion-entry-button">
            Explore Fashion
            <span aria-hidden="true">↗</span>
          </span>
        </div>

        <div className="fashion-entry-symbol" aria-hidden="true">
          <svg
            viewBox="0 0 160 160"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M55 25L69 17H91L105 25L132 42L119 73L105 65V137H55V65L41 73L28 42L55 25Z"
              fill="url(#fashion-entry-gradient)"
              stroke="#B9FFF1"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M69 17L80 42L91 17"
              stroke="#E4FFF9"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M80 42V137"
              stroke="#D5FFF7"
              strokeWidth="2"
              opacity=".55"
            />
            <path
              d="M55 65L68 78M105 65L92 78"
              stroke="#E4FFF9"
              strokeWidth="2"
              opacity=".8"
            />
            <defs>
              <linearGradient
                id="fashion-entry-gradient"
                x1="28"
                y1="17"
                x2="132"
                y2="137"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#B9FFF1" />
                <stop offset=".5" stopColor="#42D8D0" />
                <stop offset="1" stopColor="#167F9D" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </Link>

      <style>{`
        .fashion-entry-section {
          width: 100%;
          max-width: 1320px;
          margin: 0 auto;
          padding: 12px 5px 24px;
        }

        .fashion-entry-card {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 350px;
          max-width: 100%;
          height: 250px;
          min-height: 250px;
          padding: 25px 7%;
          overflow: hidden;
          isolation: isolate;
          border: 1px solid rgba(93, 226, 220, .25);
          border-radius: 19px;
          background:
            radial-gradient(
              ellipse at 82% 50%,
              rgba(28, 143, 160, .22),
              transparent 43%
            ),
            linear-gradient(
              120deg,
              #102F3B 0%,
              #071D29 60%,
              #061923 100%
            );
          color: inherit;
          text-decoration: none;
          -webkit-tap-highlight-color: transparent;
          transition:
            border-color .25s ease,
            transform .25s ease,
            box-shadow .25s ease;
        }

        .fashion-entry-card:hover {
          border-color: rgba(93, 226, 220, .55);
          transform: translateY(-2px);
          box-shadow: 0 14px 35px rgba(0, 0, 0, .18);
        }

        .fashion-entry-card:focus-visible {
          outline: 2px solid #58E5D9;
          outline-offset: 4px;
        }

        .fashion-entry-glow {
          position: absolute;
          z-index: -1;
          top: 0;
          right: 10%;
          width: 220px;
          height: 170px;
          border-radius: 50%;
          background: rgba(37, 204, 196, .17);
          filter: blur(65px);
          pointer-events: none;
        }

        .fashion-entry-orbit {
          position: absolute;
          z-index: -1;
          right: 5%;
          top: 50%;
          width: 190px;
          height: 110px;
          border: 1px solid rgba(93, 226, 220, .13);
          border-radius: 50%;
          pointer-events: none;
        }

        .fashion-entry-orbit-one {
          transform: translateY(-50%) rotate(-25deg);
        }

        .fashion-entry-orbit-two {
          width: 155px;
          height: 90px;
          transform: translateY(-50%) rotate(35deg);
        }

        .fashion-entry-content {
          position: relative;
          z-index: 2;
          min-width: 0;
        }

        .fashion-entry-eyebrow {
          display: block;
          color: #83D9D0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .2em;
        }

        .fashion-entry-content h2 {
          margin: 10px 0 15px;
          color: #F3FFFC;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(34px, 5vw, 55px);
          font-weight: 900;
          line-height: 1;
          letter-spacing: -.06em;
        }

        .fashion-entry-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          min-height: 36px;
          padding: 0 14px;
          border: 1px solid rgba(91, 229, 219, .42);
          border-radius: 7px;
          background: rgba(67, 213, 204, .12);
          color: #C9FFF6;
          font-size: 10px;
          font-weight: 850;
          transition:
            background .2s ease,
            gap .2s ease;
        }

        .fashion-entry-card:hover .fashion-entry-button {
          gap: 21px;
          background: rgba(67, 213, 204, .2);
        }

        .fashion-entry-symbol {
          position: relative;
          z-index: 1;
          display: grid;
          flex: 0 0 auto;
          width: clamp(95px, 17vw, 145px);
          aspect-ratio: 1;
          place-items: center;
          border: 1px solid rgba(111, 232, 220, .16);
          border-radius: 50%;
          background: rgba(111, 232, 220, .035);
          box-shadow:
            0 0 0 12px rgba(111, 232, 220, .025),
            0 0 35px rgba(37, 204, 196, .1);
        }

        .fashion-entry-symbol svg {
          display: block;
          width: 76%;
          height: 76%;
          filter: drop-shadow(0 9px 13px rgba(0, 0, 0, .25));
        }

        @media (max-width: 600px) {
          .fashion-entry-section {
            padding: 9px 5px 20px;
          }

          .fashion-entry-card {
            width: 350px;
            height: 250px;
            min-height: 250px;
            padding: 19px 7%;
            border-radius: 15px;
          }

          .fashion-entry-eyebrow {
            font-size: 7px;
          }

          .fashion-entry-content h2 {
            margin: 9px 0 12px;
            font-size: clamp(30px, 8vw, 42px);
          }

          .fashion-entry-button {
            min-height: 32px;
            padding: 0 10px;
            gap: 9px;
            font-size: 9px;
          }

          .fashion-entry-symbol {
            width: clamp(82px, 25vw, 112px);
          }

          .fashion-entry-orbit {
            right: 1%;
          }
        }

        @media (max-width: 350px) {
          .fashion-entry-card {
            width: 100%;
            padding: 15px 6%;
            min-height: 250px;
          }

          .fashion-entry-content h2 {
            font-size: 28px;
          }

          .fashion-entry-symbol {
            width: 75px;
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
