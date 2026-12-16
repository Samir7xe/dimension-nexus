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
        <div className="fashion-entry-background" aria-hidden="true">
          <span className="fashion-orbit fashion-orbit-one" />
          <span className="fashion-orbit fashion-orbit-two" />
          <span className="fashion-orbit fashion-orbit-three" />
          <span className="fashion-entry-glow" />
        </div>

        <div className="fashion-entry-content">
          <span className="fashion-entry-eyebrow">
            DIMENSION NEXUS / STYLE COLLECTION
          </span>

          <h2 id="fashion-entry-title">FASHION</h2>

          <p>
            Discover your style. Explore curated collections and
            find pieces that express your individuality.
          </p>

          <span className="fashion-entry-button">
            View Fashion
            <span aria-hidden="true">↗</span>
          </span>

          <span className="fashion-entry-footnote">
            STYLE / EXPRESSION / IDENTITY
          </span>
        </div>

        <div className="fashion-entry-visual" aria-hidden="true">
          <div className="fashion-visual-orbit" />

          <svg
            className="fashion-clothing-art"
            viewBox="0 0 520 390"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="fashionShirt" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#B9FFF1" />
                <stop offset="48%" stopColor="#42D8D0" />
                <stop offset="100%" stopColor="#167F9D" />
              </linearGradient>

              <linearGradient id="fashionJacket" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#DCE8FF" />
                <stop offset="100%" stopColor="#6684C8" />
              </linearGradient>

              <linearGradient id="fashionPants" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#426D91" />
                <stop offset="100%" stopColor="#17334F" />
              </linearGradient>

              <linearGradient id="fashionBag" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E8C99A" />
                <stop offset="100%" stopColor="#A8754D" />
              </linearGradient>

              <filter id="fashionShadow">
                <feGaussianBlur stdDeviation="9" />
              </filter>
            </defs>

            {/* Background shadows */}
            <ellipse
              cx="270"
              cy="338"
              rx="190"
              ry="19"
              fill="#000"
              opacity=".38"
              filter="url(#fashionShadow)"
            />

            {/* Jacket on the left */}
            <g transform="translate(34 72) rotate(-13 105 130)">
              <path
                d="M80 25 L112 8 L145 25 L177 55 L207 110 L177 131 L158 105 L164 244 L52 244 L58 105 L39 131 L9 110 L39 55 Z"
                fill="url(#fashionJacket)"
                stroke="#D9E7FF"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M112 8 L92 65 L112 91 L132 65 L145 25"
                stroke="#F0F5FF"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M112 91 L112 241"
                stroke="#D8E6FF"
                strokeWidth="2"
                opacity=".65"
              />
              <path
                d="M59 105 L82 128 M164 105 L142 128"
                stroke="#F0F5FF"
                strokeWidth="3"
              />
              <path
                d="M74 175 L96 175 M130 175 L151 175"
                stroke="#F0F5FF"
                strokeWidth="3"
                opacity=".7"
              />
              <circle cx="112" cy="121" r="3" fill="#F5FFFF" />
              <circle cx="112" cy="146" r="3" fill="#F5FFFF" />
            </g>

            {/* Main shirt */}
            <g transform="translate(184 38) rotate(5 105 140)">
              <path
                d="M105 20 C92 20 81 29 69 40 L27 70 L3 125 L43 147 L64 112 L61 278 Q105 296 149 278 L146 112 L167 147 L207 125 L183 70 L141 40 C129 29 118 20 105 20Z"
                fill="url(#fashionShirt)"
                stroke="#C9FFF4"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M78 35 L105 78 L132 35"
                stroke="#E5FFF9"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M105 78 L105 278"
                stroke="#D5FFF7"
                strokeWidth="2"
                opacity=".6"
              />
              <path
                d="M68 164 Q105 178 142 164"
                stroke="#E5FFF9"
                strokeWidth="2"
                opacity=".55"
              />
              <circle cx="105" cy="106" r="3" fill="#EFFFFF" />
              <circle cx="105" cy="128" r="3" fill="#EFFFFF" />
              <circle cx="105" cy="150" r="3" fill="#EFFFFF" />
            </g>

            {/* Pants on the right */}
            <g transform="translate(365 120) rotate(12 55 105)">
              <path
                d="M12 0 L113 0 L108 91 L91 211 L53 211 L48 91 L31 211 L-7 211 L-1 91 Z"
                fill="url(#fashionPants)"
                stroke="#8DBDD7"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M12 0 L10 27 L112 27 L113 0"
                stroke="#A9D9F0"
                strokeWidth="3"
              />
              <path
                d="M60 27 L48 91 M60 27 L91 91"
                stroke="#A9D9F0"
                strokeWidth="2"
                opacity=".65"
              />
            </g>

            {/* Floating bag */}
            <g transform="translate(360 22) rotate(13 42 42)">
              <path
                d="M13 37 L71 37 L79 104 L5 104 Z"
                fill="url(#fashionBag)"
                stroke="#FFE4BB"
                strokeWidth="3"
              />
              <path
                d="M25 38 C25 0 59 0 59 38"
                stroke="#EAC79A"
                strokeWidth="5"
                fill="none"
              />
              <path
                d="M27 61 L57 61"
                stroke="#FFE8C9"
                strokeWidth="3"
                opacity=".7"
              />
            </g>

            {/* Floating fashion details */}
            <g fill="#8DEFE3">
              <circle cx="67" cy="45" r="4" />
              <circle cx="456" cy="88" r="3" />
              <circle cx="448" cy="278" r="5" />
              <circle cx="162" cy="319" r="3" />
            </g>

            <g
              stroke="#8DEFE3"
              strokeWidth="3"
              strokeLinecap="round"
              opacity=".85"
            >
              <path d="M70 270 L86 286 M86 270 L70 286" />
              <path d="M450 158 L465 173 M465 158 L450 173" />
              <path d="M280 18 L292 30 M292 18 L280 30" />
            </g>
          </svg>

          <span className="fashion-visual-caption">
            THE FASHION EDIT
          </span>
        </div>

        <span className="fashion-entry-index">DN / 01</span>
      </Link>

      <style>{`
        .fashion-entry-section {
          width: 100%;
          max-width: 1320px;
          margin: 0 auto;
          padding: 24px 6.2% 48px;
        }

        .fashion-entry-card {
          position: relative;
          display: grid;
          grid-template-columns: 1.08fr .92fr;
          align-items: center;
          width: 100%;
          aspect-ratio: 16 / 9;
          min-height: 270px;
          max-height: 490px;
          overflow: hidden;
          isolation: isolate;
          border: 1px solid rgba(93, 226, 220, .25);
          border-radius: 23px;
          background:
            radial-gradient(
              ellipse at 77% 48%,
              rgba(28, 143, 160, .23),
              transparent 42%
            ),
            linear-gradient(120deg, #102F3B 0%, #071D29 57%, #061923 100%);
          text-decoration: none;
          color: inherit;
          -webkit-tap-highlight-color: transparent;
          transition:
            border-color .25s ease,
            transform .25s ease,
            box-shadow .25s ease;
        }

        .fashion-entry-card:hover {
          border-color: rgba(93, 226, 220, .55);
          transform: translateY(-3px);
          box-shadow: 0 18px 50px rgba(0, 0, 0, .2);
        }

        .fashion-entry-card:focus-visible {
          outline: 2px solid #58E5D9;
          outline-offset: 4px;
        }

        .fashion-entry-background {
          position: absolute;
          inset: 0;
          z-index: -1;
          overflow: hidden;
          pointer-events: none;
        }

        .fashion-entry-glow {
          position: absolute;
          width: 50%;
          aspect-ratio: 1;
          top: 8%;
          right: 3%;
          border-radius: 50%;
          background: rgba(37, 204, 196, .15);
          filter: blur(65px);
        }

        .fashion-orbit {
          position: absolute;
          border: 1px solid rgba(93, 226, 220, .12);
          border-radius: 50%;
          transform: rotate(-24deg);
        }

        .fashion-orbit-one {
          width: 390px;
          height: 180px;
          top: 8%;
          right: -5%;
        }

        .fashion-orbit-two {
          width: 330px;
          height: 150px;
          top: 25%;
          right: 5%;
          transform: rotate(34deg);
        }

        .fashion-orbit-three {
          width: 270px;
          height: 120px;
          top: 38%;
          right: 13%;
          transform: rotate(-48deg);
        }

        .fashion-entry-content {
          position: relative;
          z-index: 2;
          min-width: 0;
          padding: 35px 0 35px 9%;
        }

        .fashion-entry-eyebrow {
          display: block;
          color: #83D9D0;
          font-size: clamp(7px, .85vw, 10px);
          font-weight: 850;
          letter-spacing: .2em;
        }

        .fashion-entry-content h2 {
          margin: 17px 0 12px;
          color: #F3FFFC;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(43px, 7.2vw, 88px);
          font-weight: 900;
          line-height: .95;
          letter-spacing: -.075em;
          text-shadow: 0 8px 35px rgba(0, 0, 0, .2);
        }

        .fashion-entry-content p {
          max-width: 390px;
          margin: 0;
          color: #A7C2C5;
          font-size: clamp(9px, 1.1vw, 13px);
          line-height: 1.8;
        }

        .fashion-entry-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
          min-height: 40px;
          margin-top: 22px;
          padding: 0 17px;
          border: 1px solid rgba(91, 229, 219, .42);
          border-radius: 8px;
          background: rgba(67, 213, 204, .12);
          color: #C9FFF6;
          font-size: 10px;
          font-weight: 850;
          letter-spacing: .04em;
          transition: background .2s ease, gap .2s ease;
        }

        .fashion-entry-card:hover .fashion-entry-button {
          gap: 27px;
          background: rgba(67, 213, 204, .2);
        }

        .fashion-entry-footnote {
          display: block;
          margin-top: 22px;
          color: #709DA3;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .18em;
        }

        .fashion-entry-visual {
          position: relative;
          display: grid;
          place-items: center;
          width: 100%;
          height: 100%;
          min-width: 0;
          overflow: hidden;
        }

        .fashion-visual-orbit {
          position: absolute;
          width: 74%;
          aspect-ratio: 1;
          border: 1px solid rgba(111, 232, 220, .16);
          border-radius: 50%;
          box-shadow:
            0 0 0 22px rgba(111, 232, 220, .025),
            0 0 0 48px rgba(111, 232, 220, .02);
        }

        .fashion-clothing-art {
          position: relative;
          z-index: 1;
          display: block;
          width: 112%;
          max-width: 570px;
          height: auto;
          max-height: 100%;
          overflow: visible;
          filter: drop-shadow(0 18px 22px rgba(0, 0, 0, .28));
          animation: fashionArtFloat 5s ease-in-out infinite;
        }

        .fashion-visual-caption {
          position: absolute;
          right: 8%;
          bottom: 8%;
          color: #85BDB9;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .2em;
        }

        .fashion-entry-index {
          position: absolute;
          top: 18px;
          right: 20px;
          color: rgba(131, 217, 208, .65);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: .15em;
        }

        @keyframes fashionArtFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-7px);
          }
        }

        @media (max-width: 700px) {
          .fashion-entry-section {
            padding: 17px 19px 35px;
          }

          .fashion-entry-card {
            grid-template-columns: 1.05fr .95fr;
            min-height: 0;
            max-height: none;
            border-radius: 17px;
          }

          .fashion-entry-content {
            padding: 22px 0 20px 8%;
          }

          .fashion-entry-eyebrow {
            font-size: 6px;
            letter-spacing: .12em;
          }

          .fashion-entry-content h2 {
            margin: 13px 0 9px;
            font-size: clamp(30px, 8vw, 49px);
          }

          .fashion-entry-content p {
            max-width: 210px;
            font-size: clamp(7px, 1.9vw, 10px);
            line-height: 1.65;
          }

          .fashion-entry-button {
            min-height: 31px;
            margin-top: 13px;
            padding: 0 11px;
            gap: 10px;
            border-radius: 6px;
            font-size: 8px;
          }

          .fashion-entry-footnote {
            margin-top: 12px;
            font-size: 6px;
            letter-spacing: .1em;
          }

          .fashion-visual-caption {
            right: 7%;
            bottom: 6%;
            font-size: 6px;
          }

          .fashion-entry-index {
            top: 10px;
            right: 11px;
            font-size: 7px;
          }

          .fashion-clothing-art {
            width: 125%;
          }
        }

        @media (max-width: 390px) {
          .fashion-entry-section {
            padding-right: 15px;
            padding-left: 15px;
          }

          .fashion-entry-content h2 {
            font-size: 29px;
          }

          .fashion-entry-content p {
            font-size: 7px;
          }

          .fashion-entry-footnote {
            font-size: 5px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-clothing-art {
            animation: none;
          }

          .fashion-entry-card,
          .fashion-entry-button {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
