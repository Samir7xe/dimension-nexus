
import Link from "next/link";

export default function FashionEntryCard() {
  return (
    <section
      className="fashion-entry-section"
      aria-labelledby="fashion-entry-title"
    >
      <div className="fashion-entry-card">
        <div className="fashion-entry-content">
          <span className="fashion-entry-eyebrow">
            DIMENSION NEXUS / STYLE COLLECTION
          </span>

          <h2 id="fashion-entry-title">
            FASHION
          </h2>

          <h3>
            Discover Your <span>Style.</span>
          </h3>

          <p>
            Explore fashion products, discover new collections
            and find pieces that express your individuality.
          </p>

          <Link href="/fashion" className="fashion-entry-button">
            Explore Fashion <span aria-hidden="true">↗</span>
          </Link>

          <span className="fashion-entry-footnote">
            STYLE / EXPRESSION / IDENTITY
          </span>
        </div>

        <div className="fashion-entry-visual" aria-hidden="true">
          <div className="fashion-visual-glow" />

          <div className="fashion-visual-frame">
            <svg
              viewBox="0 0 420 440"
              role="img"
              aria-label="Fashion clothing illustration"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="fashionFabric" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8ce8e3" />
                  <stop offset="55%" stopColor="#35b9c8" />
                  <stop offset="100%" stopColor="#12627c" />
                </linearGradient>

                <linearGradient id="fashionShadow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#173e52" />
                  <stop offset="100%" stopColor="#071b2a" />
                </linearGradient>

                <linearGradient id="fashionMetal" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#d5ffff" />
                  <stop offset="100%" stopColor="#48aab7" />
                </linearGradient>
              </defs>

              <ellipse
                cx="210"
                cy="390"
                rx="130"
                ry="19"
                fill="#020d18"
                opacity=".55"
              />

              <path
                d="M120 78 L300 78 L330 355 L90 355 Z"
                fill="url(#fashionShadow)"
                opacity=".55"
              />

              <path
                d="M210 38 C210 38 194 52 194 68
                   L210 85 L226 68 C226 52 210 38 210 38Z"
                fill="none"
                stroke="url(#fashionMetal)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M210 85 L210 110"
                stroke="url(#fashionMetal)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M210 110
                   C184 110 165 123 145 143
                   L112 174
                   L139 211
                   L164 192
                   L164 330
                   Q210 351 256 330
                   L256 192
                   L281 211
                   L308 174
                   L275 143
                   C255 123 236 110 210 110Z"
                fill="url(#fashionFabric)"
                stroke="#a9f8ef"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              <path
                d="M164 192 L139 211 L112 174 L145 143"
                fill="none"
                stroke="#c3fff5"
                strokeWidth="3"
                opacity=".75"
              />

              <path
                d="M256 192 L281 211 L308 174 L275 143"
                fill="none"
                stroke="#c3fff5"
                strokeWidth="3"
                opacity=".75"
              />

              <path
                d="M190 112 L210 146 L230 112"
                fill="none"
                stroke="#d6fff8"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              <path
                d="M210 146 L210 328"
                stroke="#d6fff8"
                strokeWidth="2"
                opacity=".45"
              />

              <path
                d="M175 225 Q210 242 245 225"
                fill="none"
                stroke="#d6fff8"
                strokeWidth="2"
                opacity=".65"
              />

              <path
                d="M178 270 Q210 286 242 270"
                fill="none"
                stroke="#d6fff8"
                strokeWidth="2"
                opacity=".45"
              />

              <path
                d="M145 143 L164 192 M275 143 L256 192"
                stroke="#0c5269"
                strokeWidth="5"
                opacity=".5"
              />

              <circle cx="210" cy="178" r="4" fill="#e4ffff" />
              <circle cx="210" cy="198" r="4" fill="#e4ffff" />
              <circle cx="210" cy="218" r="4" fill="#e4ffff" />

              <path
                d="M90 355 L330 355"
                stroke="url(#fashionMetal)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M210 355 L210 390"
                stroke="url(#fashionMetal)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M150 390 L270 390"
                stroke="url(#fashionMetal)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              <path
                d="M84 95 L96 107 M90 101 L78 113"
                stroke="#78e4df"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <path
                d="M326 115 L338 127 M332 121 L320 133"
                stroke="#78e4df"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <path
                d="M330 285 L340 285 M335 280 L335 290"
                stroke="#78e4df"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <span className="fashion-visual-label">
            THE FASHION EDIT
          </span>
        </div>

        <div className="fashion-entry-corner">DN / 01</div>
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
          display: grid;
          grid-template-columns: 1.05fr .95fr;
          align-items: center;
          min-height: 390px;
          overflow: hidden;
          border: 1px solid rgba(56,223,245,.25);
          border-radius: 22px;
          background:
            radial-gradient(circle at 78% 45%, rgba(22,143,189,.22), transparent 36%),
            linear-gradient(125deg, #0b2935, #061923 75%);
        }

        .fashion-entry-content {
          position: relative;
          z-index: 2;
          padding: 45px;
        }

        .fashion-entry-eyebrow {
          color: #79d7d1;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .2em;
        }

        .fashion-entry-content h2 {
          margin: 17px 0 5px;
          color: #f0fbfa;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(48px, 7vw, 76px);
          font-weight: 900;
          line-height: 1;
          letter-spacing: -.07em;
        }

        .fashion-entry-content h3 {
          margin: 13px 0 12px;
          color: #eaf8f8;
          font-size: clamp(20px, 3vw, 29px);
          font-weight: 750;
          letter-spacing: -.04em;
        }

        .fashion-entry-content h3 span {
          color: #38dff5;
        }

        .fashion-entry-content p {
          max-width: 420px;
          margin: 0;
          color: #9bb4b9;
          font-size: 13px;
          line-height: 1.9;
        }

        .fashion-entry-button {
          min-height: 47px;
          width: fit-content;
          margin-top: 25px;
          padding: 0 19px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          border: 1px solid rgba(56,223,245,.4);
          border-radius: 8px;
          background: rgba(56,223,245,.11);
          color: #b8f5f4;
          font-size: 11px;
          font-weight: 850;
          text-decoration: none;
          transition: background .2s ease, transform .2s ease;
        }

        .fashion-entry-button:hover {
          transform: translateY(-2px);
          background: rgba(56,223,245,.2);
        }

        .fashion-entry-footnote {
          display: block;
          margin-top: 25px;
          color: #668c98;
          font-size: 8px;
          font-weight: 750;
          letter-spacing: .2em;
        }

        .fashion-entry-visual {
          position: relative;
          display: grid;
          place-items: center;
          min-height: 350px;
          overflow: hidden;
        }

        .fashion-visual-glow {
          position: absolute;
          width: 270px;
          height: 270px;
          border-radius: 50%;
          background: rgba(56,223,245,.12);
          filter: blur(55px);
        }

        .fashion-visual-frame {
          position: relative;
          z-index: 1;
          display: grid;
          place-items: center;
          width: min(100%, 360px);
          height: 330px;
          border: 1px solid rgba(56,223,245,.18);
          border-radius: 48% 48% 22px 22px;
          background: linear-gradient(150deg, rgba(21,74,87,.38), rgba(5,25,36,.35));
        }

        .fashion-visual-frame svg {
          width: 100%;
          max-width: 320px;
          height: 100%;
          filter: drop-shadow(0 15px 22px rgba(0,0,0,.28));
        }

        .fashion-visual-label {
          position: absolute;
          bottom: 12px;
          color: #79b5bb;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .22em;
        }

        .fashion-entry-corner {
          position: absolute;
          top: 17px;
          right: 19px;
          color: rgba(121,215,209,.65);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .15em;
        }

        @media (max-width: 700px) {
          .fashion-entry-section {
            padding: 18px 19px 55px;
          }

          .fashion-entry-card {
            grid-template-columns: 1fr;
            min-height: auto;
          }

          .fashion-entry-content {
            padding: 30px 23px 5px;
          }

          .fashion-entry-content h2 {
            font-size: 57px;
          }

          .fashion-entry-content h3 {
            font-size: 22px;
          }

          .fashion-entry-content p {
            font-size: 12px;
          }

          .fashion-entry-visual {
            min-height: 270px;
          }

          .fashion-visual-frame {
            width: min(85%, 310px);
            height: 250px;
          }

          .fashion-visual-frame svg {
            max-width: 245px;
          }

          .fashion-entry-footnote {
            margin-top: 18px;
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
