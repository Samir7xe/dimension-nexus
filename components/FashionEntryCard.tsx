
import Link from "next/link";

export default function FashionEntryCard() {
  return (
    <section className="fashion-entry-section" aria-labelledby="fashion-entry-title">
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

        <div className="fashion-art" aria-hidden="true">
          <svg
            viewBox="0 0 700 330"
            role="img"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="scarfRed" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ff647c" />
                <stop offset=".3" stopColor="#a90032" />
                <stop offset=".65" stopColor="#e51d4e" />
                <stop offset="1" stopColor="#65001f" />
              </linearGradient>

              <linearGradient id="scarfGold" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#fff0a2" />
                <stop offset=".45" stopColor="#c99a38" />
                <stop offset="1" stopColor="#80531b" />
              </linearGradient>

              <linearGradient id="facebookBlue" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#4388ff" />
                <stop offset="1" stopColor="#1242a6" />
              </linearGradient>

              <linearGradient id="whiteText" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#ffffff" />
                <stop offset="1" stopColor="#dce4f3" />
              </linearGradient>

              <pattern id="scarfFlowers" width="58" height="48" patternUnits="userSpaceOnUse">
                <g fill="none" stroke="#f5d58a" strokeWidth="2" opacity=".85">
                  <circle cx="13" cy="12" r="3" />
                  <circle cx="20" cy="12" r="3" />
                  <circle cx="16.5" cy="6" r="3" />
                  <circle cx="16.5" cy="18" r="3" />
                  <circle cx="16.5" cy="12" r="2" fill="#f5d58a" />
                  <path d="M43 32l3-5 3 5-3 5z" />
                </g>
              </pattern>

              <filter id="logoShadow" x="-30%" y="-30%" width="160%" height="170%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="7" />
                <feOffset dy="7" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope=".5" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Decorative clothing rail */}
            <g opacity=".78" transform="translate(470 215)">
              <path d="M5 0H205" stroke="#c69b55" strokeWidth="5" strokeLinecap="round" />
              <path d="M18 0V13M190 0V13" stroke="#d8b46e" strokeWidth="4" />

              {/* Hangers */}
              <g fill="none" stroke="#e7c982" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M45 36q0-9 9-9q8 0 8 8l27 19-35-12-35 12z" />
                <path d="M112 36q0-9 9-9q8 0 8 8l27 19-35-12-35 12z" />
                <path d="M177 36q0-9 9-9q8 0 8 8l27 19-35-12-35 12z" />
              </g>

              {/* Hanging garments */}
              <path d="M54 53l-24 20 9 14-7 88q28 12 58 0l-7-88 9-14-24-20-7 12z"
                fill="#16a7b4" stroke="#8de9e4" strokeWidth="3" />
              <path d="M121 53l-24 20 9 14-7 88q28 12 58 0l-7-88 9-14-24-20-7 12z"
                fill="#a81746" stroke="#f3a0b6" strokeWidth="3" />
              <path d="M186 53l-24 20 9 14-7 88q28 12 58 0l-7-88 9-14-24-20-7 12z"
                fill="#c49a45" stroke="#ffe0a0" strokeWidth="3" />
              <path d="M54 53l7 12 7-12M121 53l7 12 7-12M186 53l7 12 7-12"
                fill="none" stroke="#fff0c6" strokeWidth="2" />
            </g>

            {/* Flowing red scarf with golden borders */}
            <g filter="url(#logoShadow)">
              <path
                d="M70 180 C5 70 120 48 220 130
                   C310 205 335 15 465 35
                   C570 48 610 105 655 155
                   C690 195 620 260 545 225
                   C455 185 430 290 325 275
                   C220 260 170 210 110 235"
                fill="none"
                stroke="url(#scarfGold)"
                strokeWidth="68"
                strokeLinecap="round"
              />

              <path
                d="M70 180 C5 70 120 48 220 130
                   C310 205 335 15 465 35
                   C570 48 610 105 655 155
                   C690 195 620 260 545 225
                   C455 185 430 290 325 275
                   C220 260 170 210 110 235"
                fill="none"
                stroke="url(#scarfRed)"
                strokeWidth="57"
                strokeLinecap="round"
              />

              <path
                d="M70 180 C5 70 120 48 220 130
                   C310 205 335 15 465 35
                   C570 48 610 105 655 155
                   C690 195 620 260 545 225
                   C455 185 430 290 325 275
                   C220 260 170 210 110 235"
                fill="none"
                stroke="url(#scarfGold)"
                strokeWidth="3"
                strokeDasharray="3 12"
                strokeLinecap="round"
              />

              {/* Scarf floral details */}
              <path
                d="M70 180 C5 70 120 48 220 130
                   C310 205 335 15 465 35
                   C570 48 610 105 655 155
                   C690 195 620 260 545 225
                   C455 185 430 290 325 275
                   C220 260 170 210 110 235"
                fill="none"
                stroke="url(#scarfFlowers)"
                strokeWidth="54"
                strokeLinecap="round"
                opacity=".8"
              />

              {/* Fabric fold highlights */}
              <path
                d="M65 166 C50 95 130 70 215 145
                   M350 70 C420 10 535 40 605 115
                   M610 190 C580 235 535 185 490 210
                   M300 265 C230 255 190 210 125 220"
                fill="none"
                stroke="#ff9cae"
                strokeWidth="5"
                opacity=".3"
                strokeLinecap="round"
              />

              {/* Tassels */}
              <g stroke="url(#scarfGold)" strokeWidth="3" fill="none">
                <path d="M105 230l-5 42m5-42l15 42m-15-42l-20 42" />
                <path d="M95 272l-12 27m12-27l8 29m-8-29l-3 30" />
                <path d="M550 220l-8 42m8-42l16 42m-16-42l-20 42" />
                <path d="M540 262l-12 28m12-28l8 30m-8-30l-3 31" />
              </g>
              <g fill="#e8c77e">
                <circle cx="105" cy="230" r="5" />
                <circle cx="550" cy="220" r="5" />
                <path d="M77 300l18-4 9 5-14 5zM520 291l18-4 9 5-14 5z" />
              </g>
            </g>

            {/* Facebook-style F and Fashion lettering */}
            <g filter="url(#logoShadow)">
              <text
                x="35"
                y="205"
                fontFamily="Arial, Helvetica, sans-serif"
                fontSize="245"
                fontWeight="900"
                fill="url(#facebookBlue)"
                stroke="#e6bd36"
                strokeWidth="12"
                paintOrder="stroke"
              >f</text>

              <text
                x="205"
                y="205"
                fontFamily="Arial, Helvetica, sans-serif"
                fontSize="145"
                fontWeight="800"
                fontStyle="italic"
                letterSpacing="-5"
                fill="url(#whiteText)"
                stroke="#ffffff"
                strokeWidth="1"
              >ashion</text>
            </g>

            {/* Small decorative sparkle */}
            <path d="M650 280l8 17 17 8-17 8-8 17-8-17-17-8 17-8z"
              fill="#d9e8ff" opacity=".75" />
          </svg>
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

        .fashion-art svg {
          display: block;
          width: 100%;
          height: 100%;
          overflow: visible;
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
