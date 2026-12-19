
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
        <div className="fashion-card-shine" aria-hidden="true" />

        <div className="fashion-card-heading">
          <span className="fashion-card-label">THE STYLE COLLECTION</span>
          <h2 id="fashion-entry-title">FASHION</h2>
          <span className="fashion-card-subtitle">
            Discover your next look
          </span>
        </div>

        <div className="fashion-rack" aria-hidden="true">
          <svg
            viewBox="0 0 340 145"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="rackMetal" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#FFF9EF" />
                <stop offset=".45" stopColor="#B7A18B" />
                <stop offset="1" stopColor="#665344" />
              </linearGradient>

              <linearGradient id="creamFabric" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#FFF9E9" />
                <stop offset=".55" stopColor="#E8DCC8" />
                <stop offset="1" stopColor="#BFAE98" />
              </linearGradient>

              <linearGradient id="blackFabric" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#55505A" />
                <stop offset=".5" stopColor="#24232B" />
                <stop offset="1" stopColor="#111118" />
              </linearGradient>

              <linearGradient id="roseFabric" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#E9A5A0" />
                <stop offset=".55" stopColor="#B95F69" />
                <stop offset="1" stopColor="#783B4A" />
              </linearGradient>

              <linearGradient id="blueFabric" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#9BAFC5" />
                <stop offset=".55" stopColor="#526E8C" />
                <stop offset="1" stopColor="#293D57" />
              </linearGradient>

              <linearGradient id="brownFabric" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#C9A27E" />
                <stop offset=".55" stopColor="#926B4D" />
                <stop offset="1" stopColor="#624735" />
              </linearGradient>

              <filter id="clothShadow" x="-30%" y="-20%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>
            </defs>

            {/* Clothing rack */}
            <path
              d="M18 19H322"
              stroke="url(#rackMetal)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M27 20L18 139M313 20L322 139"
              stroke="url(#rackMetal)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M12 139H29M311 139H328"
              stroke="#8B7461"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Soft shadows behind clothes */}
            <ellipse
              cx="170"
              cy="128"
              rx="133"
              ry="5"
              fill="#382D2A"
              opacity=".13"
              filter="url(#clothShadow)"
            />

            {/* Hanger 1 */}
            <path
              d="M43 19C43 8 53 8 53 15L43 22L22 39H65L43 22"
              stroke="#B79A7B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Beige shirt */}
            <path
              d="M32 39L22 46L12 58L24 67L29 59V119H67V59L72 67L84 58L74 46L64 39L53 45L43 45L32 39Z"
              fill="url(#creamFabric)"
              stroke="#B7A58F"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M43 45L48 54L53 45" stroke="#A99680" strokeWidth="1.2" />
            <path d="M48 54V118" stroke="#C5B49D" strokeWidth="1" opacity=".65" />

            {/* Hanger 2 */}
            <path
              d="M93 19C93 8 103 8 103 15L93 22L72 39H115L93 22"
              stroke="#B79A7B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Black jacket */}
            <path
              d="M82 39L72 46L63 58L75 68L80 59V123H118V59L123 68L135 58L126 46L116 39L103 46L93 46L82 39Z"
              fill="url(#blackFabric)"
              stroke="#17161B"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M93 46L98 56L103 46L108 56L113 46" stroke="#B8A7A0" strokeWidth="1.1" />
            <path d="M98 56L96 123M108 56L111 123" stroke="#81757A" strokeWidth="1" opacity=".65" />
            <circle cx="102" cy="73" r="1.5" fill="#D5C2A8" />

            {/* Hanger 3 */}
            <path
              d="M143 19C143 8 153 8 153 15L143 22L122 39H165L143 22"
              stroke="#B79A7B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Rose dress */}
            <path
              d="M132 39L122 46L113 57L125 66L130 58L133 76L116 124H170L153 76L156 58L161 66L173 57L164 46L154 39L143 45L132 39Z"
              fill="url(#roseFabric)"
              stroke="#874C55"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M143 45V75M133 76H153" stroke="#F2C0B4" strokeWidth="1" opacity=".65" />
            <path d="M130 59L136 70M156 59L150 70" stroke="#F4C7BC" strokeWidth="1" opacity=".65" />

            {/* Hanger 4 */}
            <path
              d="M193 19C193 8 203 8 203 15L193 22L172 39H215L193 22"
              stroke="#B79A7B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Blue shirt */}
            <path
              d="M182 39L172 46L162 58L174 67L179 59V119H217V59L222 67L234 58L224 46L214 39L203 45L193 45L182 39Z"
              fill="url(#blueFabric)"
              stroke="#344B63"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M193 45L198 54L203 45" stroke="#D2DCE5" strokeWidth="1.1" />
            <path d="M198 54V119" stroke="#B6C8D8" strokeWidth="1" opacity=".55" />

            {/* Hanger 5 */}
            <path
              d="M243 19C243 8 253 8 253 15L243 22L222 39H265L243 22"
              stroke="#B79A7B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Brown coat */}
            <path
              d="M232 39L222 46L212 58L224 67L229 59V123H267V59L272 67L284 58L274 46L264 39L253 45L243 45L232 39Z"
              fill="url(#brownFabric)"
              stroke="#70533D"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M243 45L248 56L253 45L258 56L263 45" stroke="#E5C5A4" strokeWidth="1.1" />
            <path d="M248 56L246 123M258 56L261 123" stroke="#E2C3A4" strokeWidth="1" opacity=".5" />

            {/* Hanger 6 */}
            <path
              d="M293 19C293 8 303 8 303 15L293 22L272 39H315L293 22"
              stroke="#B79A7B"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Light shirt */}
            <path
              d="M282 39L272 46L263 58L275 67L280 59V119H318V59L323 67L335 58L325 46L314 39L303 45L293 45L282 39Z"
              fill="url(#creamFabric)"
              stroke="#B7A58F"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M293 45L298 54L303 45" stroke="#A99680" strokeWidth="1.1" />
          </svg>
        </div>

        <span className="fashion-card-button">
          Explore Fashion
          <span className="fashion-button-pulse" aria-hidden="true" />
        </span>
      </Link>

      <style>{`
        .fashion-entry-section {
          width: 100%;
          max-width: 1320px;
          margin: 0 auto;
          padding: 9px 5px 20px;
          display: flex;
          justify-content: center;
        }

        .fashion-entry-card {
          position: relative;
          isolation: isolate;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          width: 350px;
          max-width: 100%;
          height: 250px;
          min-height: 250px;
          padding: 15px 14px 12px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, .72);
          border-radius: 25px;
          background:
            radial-gradient(ellipse at 50% 60%, rgba(255,255,255,.9), transparent 60%),
            linear-gradient(145deg, #F9E8DC 0%, #E9CFC0 48%, #D6B7A5 100%);
          box-shadow:
            0 12px 30px rgba(73, 43, 34, .16),
            inset 0 1px 0 rgba(255,255,255,.9);
          color: #35231F;
          text-decoration: none;
          -webkit-tap-highlight-color: transparent;
          transition: transform .25s ease, box-shadow .25s ease;
        }

        .fashion-entry-card:hover {
          transform: translateY(-2px);
          box-shadow:
            0 17px 35px rgba(73, 43, 34, .22),
            inset 0 1px 0 rgba(255,255,255,.9);
        }

        .fashion-entry-card:focus-visible {
          outline: 3px solid #A65E55;
          outline-offset: 4px;
        }

        .fashion-card-shine {
          position: absolute;
          z-index: -1;
          top: -95px;
          right: -55px;
          width: 230px;
          height: 180px;
          border-radius: 50%;
          background: rgba(255,255,255,.45);
          filter: blur(35px);
          pointer-events: none;
        }

        .fashion-card-heading {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          line-height: 1;
        }

        .fashion-card-label {
          color: #8B5149;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .24em;
        }

        .fashion-card-heading h2 {
          margin: 5px 0 3px;
          color: #382521;
          font-family: "Space Grotesk", sans-serif;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: .12em;
          line-height: 1;
        }

        .fashion-card-subtitle {
          color: #76544B;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .04em;
        }

        .fashion-rack {
          position: relative;
          z-index: 1;
          width: min(100%, 320px);
          height: 116px;
          margin-top: 2px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .fashion-rack svg {
          display: block;
          width: 100%;
          height: 100%;
          overflow: visible;
          filter: drop-shadow(0 5px 5px rgba(69, 43, 32, .12));
        }

        .fashion-card-button {
          position: relative;
          z-index: 3;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 178px;
          min-height: 35px;
          margin-top: auto;
          border: 1px solid rgba(255,255,255,.75);
          border-radius: 999px;
          background: linear-gradient(105deg, #F05B74 0%, #B84F9C 48%, #665CE7 100%);
          box-shadow:
            0 5px 13px rgba(153, 65, 119, .25),
            inset 0 1px 0 rgba(255,255,255,.35);
          color: #FFFFFF;
          font-size: 11px;
          font-weight: 850;
          letter-spacing: .025em;
          transition: transform .2s ease, filter .2s ease;
        }

        .fashion-entry-card:hover .fashion-card-button {
          transform: scale(1.035);
          filter: brightness(1.08);
        }

        .fashion-button-pulse {
          position: absolute;
          inset: 3px;
          border: 1px solid rgba(255,255,255,.22);
          border-radius: inherit;
          pointer-events: none;
        }

        @media (max-width: 350px) {
          .fashion-entry-card {
            padding-left: 9px;
            padding-right: 9px;
            border-radius: 21px;
          }

          .fashion-rack {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-entry-card,
          .fashion-card-button {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
