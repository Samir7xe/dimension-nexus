
import Link from "next/link";
import FashionArtwork from "./FashionArtwork";

function FashionHangers() {
  return (
    <svg viewBox="0 0 112 150" width="112" height="150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="hangerGold" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FFE9A6" />
          <stop offset="1" stopColor="#B98235" />
        </linearGradient>
        <linearGradient id="jacketColor" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#42CFC4" />
          <stop offset="1" stopColor="#126B78" />
        </linearGradient>
        <linearGradient id="dressColor" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#D98BAE" />
          <stop offset="1" stopColor="#873C70" />
        </linearGradient>
      </defs>

      <path d="M10 17H102" stroke="#D9B66C" strokeOpacity=".65" strokeWidth="1.5" />
      <path d="M24 17V11C24 7 30 7 30 11" stroke="url(#hangerGold)" strokeWidth="1.8" />
      <path d="M56 17V11C56 7 62 7 62 11" stroke="url(#hangerGold)" strokeWidth="1.8" />
      <path d="M88 17V11C88 7 94 7 94 11" stroke="url(#hangerGold)" strokeWidth="1.8" />

      <path d="M30 11L10 29L30 24L50 29L30 11Z" stroke="url(#hangerGold)" strokeWidth="1.4" />
      <path d="M62 11L42 29L62 24L82 29L62 11Z" stroke="url(#hangerGold)" strokeWidth="1.4" />
      <path d="M94 11L74 29L94 24L112 29L94 11Z" stroke="url(#hangerGold)" strokeWidth="1.4" />

      <path d="M13 30L20 36L17 45L20 54L15 91L45 91L40 54L43 45L40 36L47 30L37 33L30 38L23 33L13 30Z" fill="#E8EAF0" fillOpacity=".95" stroke="#B8C5D0" />
      <path d="M25 39L30 45L35 39M30 45V87M23 55H37" stroke="#A7B4C0" strokeWidth="1.2" />

      <path d="M45 30L52 36L49 45L53 53L47 91H79L73 53L77 45L74 36L81 30L70 33L63 39L56 33L45 30Z" fill="url(#jacketColor)" stroke="#70E4D8" />
      <path d="M56 39L63 47L70 39L67 88H59L56 39Z" fill="#0B3444" />
      <path d="M63 47V87M52 57L60 61M74 57L66 61" stroke="#B5F2E8" strokeWidth="1" />
      <circle cx="66" cy="58" r="1.2" fill="#F5D88F" />

      <path d="M78 30L85 36L82 45L87 53L79 91H109L101 53L106 45L102 36L109 30L98 33L94 38L89 33L78 30Z" fill="url(#dressColor)" stroke="#F0B6D0" />
      <path d="M89 39L94 46L99 39L94 43L89 39Z" fill="#F8D5E4" />
      <path d="M84 57Q94 62 104 57M82 78Q94 83 107 78" stroke="#F6C6DB" />

      <path d="M10 105H102" stroke="#E4C77F" strokeOpacity=".3" strokeDasharray="2 4" />
      <path d="M18 119L21 122L18 125L15 122L18 119Z" fill="#E7C477" />
      <path d="M96 111L99 114L96 117L93 114L96 111Z" fill="#62D9CF" />
      <circle cx="56" cy="127" r="2" fill="#E8C77C" />
      <path d="M56 132V139M52.5 135.5H59.5" stroke="#E8C77C" strokeOpacity=".7" />
    </svg>
  );
}

export default function FashionEntryCard() {
  return (
    <section className="fashion-entry-section" aria-labelledby="fashion-entry-title">
      <Link
        href="/fashion"
        className="fashion-entry-card"
        aria-label="Explore Fashion — Open Fashion collections"
      >
        <div className="fashion-entry-glow" aria-hidden="true" />
        <div className="fashion-entry-corner" aria-hidden="true" />
        <div className="fashion-entry-frame" aria-hidden="true" />
        <div className="fashion-entry-ornament fashion-ornament-left" aria-hidden="true" />
        <div className="fashion-entry-ornament fashion-ornament-right" aria-hidden="true" />
        <span className="fashion-sparkle sparkle-one" aria-hidden="true">✦</span>
        <span className="fashion-sparkle sparkle-two" aria-hidden="true">✧</span>
        <span className="fashion-sparkle sparkle-three" aria-hidden="true">✦</span>
        <span className="fashion-sparkle sparkle-four" aria-hidden="true">✧</span>

        <span className="fashion-entry-eyebrow">DIMENSION NEXUS</span>

        <h2 id="fashion-entry-title" className="fashion-entry-heading">
          FASHION
        </h2>

        <div className="fashion-entry-content">
          <div className="fashion-art">
            <FashionArtwork />
          </div>

          <div className="fashion-hangers">
            <FashionHangers />
          </div>
        </div>

        <span className="fashion-entry-button">Explore Fashion</span>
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
          align-items: stretch;
          width: 350px;
          max-width: 100%;
          height: 240px;
          min-height: 240px;
          padding: 12px 14px;
          overflow: hidden;
          isolation: isolate;
          border: 1px solid rgba(110, 224, 213, .38);
          border-radius: 18px;
          background:
            radial-gradient(ellipse at 82% 42%, rgba(194, 148, 66, .13), transparent 38%),
            radial-gradient(ellipse at 20% 52%, rgba(28, 143, 160, .2), transparent 62%),
            linear-gradient(120deg, #102F3B 0%, #071D29 60%, #061923 100%);
          color: inherit;
          text-decoration: none;
          box-shadow:
            inset 0 0 22px rgba(77, 204, 195, .055),
            0 8px 24px rgba(0, 0, 0, .13);
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
          -webkit-user-select: none;
          transition:
            border-color .25s ease,
            transform .25s ease,
            box-shadow .25s ease;
        }

        .fashion-entry-card::before {
          content: "";
          position: absolute;
          inset: 6px;
          z-index: 0;
          border: 1px solid rgba(224, 190, 116, .19);
          border-radius: 13px;
          pointer-events: none;
        }

        .fashion-entry-card::after {
          content: "";
          position: absolute;
          left: 22px;
          right: 22px;
          bottom: 54px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(224, 190, 116, .3), rgba(88, 220, 211, .25), transparent);
          pointer-events: none;
        }

        .fashion-entry-card:hover {
          border-color: rgba(238, 202, 125, .7);
          transform: translateY(-2px);
          box-shadow:
            inset 0 0 26px rgba(77, 204, 195, .08),
            0 14px 32px rgba(0, 0, 0, .23),
            0 0 18px rgba(224, 190, 116, .08);
        }

        .fashion-entry-card:active {
          transform: translateY(0) scale(.99);
          transition-duration: .1s;
        }

        .fashion-entry-card:focus-visible {
          outline: 2px solid #58E5D9;
          outline-offset: 4px;
        }

        .fashion-entry-glow {
          position: absolute;
          z-index: -1;
          top: 20%;
          left: 12%;
          width: 65%;
          height: 55%;
          border-radius: 50%;
          background: rgba(37, 204, 196, .17);
          filter: blur(38px);
          pointer-events: none;
        }

        .fashion-entry-corner {
          position: absolute;
          z-index: 0;
          top: -42px;
          right: -42px;
          width: 112px;
          height: 112px;
          border: 1px solid rgba(224, 190, 116, .3);
          border-radius: 50%;
          box-shadow:
            0 0 0 9px rgba(224, 190, 116, .045),
            0 0 0 19px rgba(224, 190, 116, .025);
          pointer-events: none;
        }

        .fashion-entry-frame {
          position: absolute;
          z-index: 0;
          top: 15px;
          right: 15px;
          width: 24px;
          height: 24px;
          border-top: 1px solid rgba(238, 202, 125, .7);
          border-right: 1px solid rgba(238, 202, 125, .7);
          pointer-events: none;
        }

        .fashion-entry-ornament {
          position: absolute;
          z-index: 0;
          width: 15px;
          height: 15px;
          border: 1px solid rgba(224, 190, 116, .48);
          transform: rotate(45deg);
          pointer-events: none;
        }

        .fashion-ornament-left {
          left: 13px;
          bottom: 15px;
          border-right: 0;
          border-top: 0;
        }

        .fashion-ornament-right {
          right: 13px;
          bottom: 15px;
          border-left: 0;
          border-bottom: 0;
        }

        .fashion-sparkle {
          position: absolute;
          z-index: 2;
          pointer-events: none;
          line-height: 1;
          text-shadow: 0 0 9px currentColor;
        }

        .sparkle-one {
          top: 57px;
          left: 13px;
          color: #EBD18F;
          font-size: 11px;
        }

        .sparkle-two {
          top: 91px;
          right: 13px;
          color: #75E7DC;
          font-size: 15px;
        }

        .sparkle-three {
          right: 37px;
          top: 34px;
          color: #EBD18F;
          font-size: 9px;
        }

        .sparkle-four {
          left: 46%;
          bottom: 59px;
          color: #75E7DC;
          font-size: 10px;
        }

        .fashion-entry-eyebrow {
          position: relative;
          z-index: 2;
          display: block;
          width: 100%;
          padding-left: 2px;
          color: #B6EEE4;
          font-size: 19px;
          line-height: 1.15;
          font-weight: 900;
          letter-spacing: .075em;
          text-align: left;
          text-shadow: 0 0 13px rgba(81, 222, 208, .2);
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

        .fashion-entry-content {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          height: 130px;
          min-height: 130px;
          margin-top: 1px;
        }

        .fashion-art {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 205px;
          height: 130px;
          flex: 0 0 205px;
          overflow: visible;
        }

        .fashion-art canvas {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center;
          background: transparent;
          transform: translateY(-35px) scale(1.30);
          transform-origin: center center;
        }

        .fashion-hangers {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 108px;
          height: 130px;
          flex: 0 0 108px;
          filter: drop-shadow(0 5px 8px rgba(0, 0, 0, .22));
        }

        .fashion-hangers svg {
          display: block;
          width: 100%;
          height: 100%;
        }

        .fashion-entry-button {
          position: absolute;
          z-index: 3;
          left: 50%;
          bottom: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 172px;
          min-height: 36px;
          transform: translateX(-50%);
          border: 1px solid rgba(224, 194, 125, .7);
          border-radius: 9px;
          background:
            linear-gradient(105deg, rgba(67, 213, 204, .23), rgba(197, 157, 82, .22));
          color: #F1E5C6;
          font-size: 14px;
          font-weight: 900;
          letter-spacing: .025em;
          box-shadow:
            0 3px 13px rgba(0, 0, 0, .16),
            inset 0 0 10px rgba(255, 224, 157, .06);
          transition:
            background .2s ease,
            border-color .2s ease,
            box-shadow .2s ease;
          pointer-events: none;
        }

        .fashion-entry-card:hover .fashion-entry-button {
          background: linear-gradient(105deg, rgba(67, 213, 204, .34), rgba(197, 157, 82, .3));
          border-color: rgba(238, 211, 151, .9);
          box-shadow: 0 0 15px rgba(224, 190, 116, .13);
        }

        @media (hover: none) {
          .fashion-entry-card:hover {
            transform: none;
          }
        }

        @media (max-width: 600px) {
          .fashion-entry-section {
            padding: 9px 5px 20px;
          }

          .fashion-entry-card {
            width: 350px;
            height: 240px;
            min-height: 240px;
            padding: 12px 11px;
            border-radius: 16px;
          }

          .fashion-entry-eyebrow {
            font-size: 18px;
          }

          .fashion-entry-content {
            height: 130px;
            min-height: 130px;
          }

          .fashion-art {
            width: 198px;
            flex-basis: 198px;
          }

          .fashion-hangers {
            width: 105px;
            flex-basis: 105px;
          }
        }

        @media (max-width: 350px) {
          .fashion-entry-card {
            width: 100%;
            padding-left: 8px;
            padding-right: 8px;
          }

          .fashion-entry-eyebrow {
            font-size: 16px;
          }

          .fashion-art {
            width: calc(100% - 105px);
            flex: 1 1 auto;
          }

          .fashion-hangers {
            width: 100px;
            flex-basis: 100px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-entry-card,
          .fashion-entry-button {
            transition: none;
          }

          .fashion-entry-card:hover,
          .fashion-entry-card:active {
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}
