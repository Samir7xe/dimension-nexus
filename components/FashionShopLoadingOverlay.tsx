
"use client";

import BrandLogo from "@/components/BrandLogo";

type FashionShopLoadingOverlayProps = {
  visible: boolean;
};

export default function FashionShopLoadingOverlay({
  visible,
}: FashionShopLoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className="fashion-shop-loading-overlay"
      role="status"
      aria-live="polite"
      aria-label="Opening shop"
    >
      <div className="fashion-shop-loading-content">
        <div className="fashion-shop-animation">
          <div className="fashion-shop-logo">
            <BrandLogo size={76} />
          </div>

          <div className="fashion-shop-arrows" aria-hidden="true">
            <span className="fashion-shop-arrow arrow-one" />
            <span className="fashion-shop-arrow arrow-two" />
            <span className="fashion-shop-arrow arrow-three" />
          </div>

          <div className="fashion-shop-bag" aria-hidden="true">
            <span className="fashion-shop-bag-handle" />
            <span className="fashion-shop-bag-mark">F</span>
          </div>
        </div>

        <p className="fashion-shop-loading-text">
          Taking you to the shop
        </p>
        <span className="fashion-shop-loading-dots">
          <i />
          <i />
          <i />
        </span>
      </div>

      <style jsx>{`
        .fashion-shop-loading-overlay {
          position: fixed;
          inset: 0;
          z-index: 2147483000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(3, 10, 22, 0.58);
          backdrop-filter: blur(15px);
          -webkit-backdrop-filter: blur(15px);
          animation: shop-overlay-in 0.25s ease both;
        }

        .fashion-shop-loading-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 18px;
        }

        .fashion-shop-animation {
          position: relative;
          width: 270px;
          height: 150px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .fashion-shop-logo {
          position: relative;
          z-index: 3;
          width: 88px;
          height: 88px;
          display: grid;
          place-items: center;
          border-radius: 22px;
          background: rgba(8, 25, 43, 0.82);
          border: 1px solid rgba(56, 223, 245, 0.35);
          box-shadow:
            0 0 25px rgba(56, 223, 245, 0.18),
            0 0 55px rgba(0, 140, 255, 0.12);
          animation: shop-logo-pulse 1.8s ease-in-out infinite;
        }

        .fashion-shop-arrows {
          position: absolute;
          left: 87px;
          right: 58px;
          top: 50%;
          height: 45px;
          transform: translateY(-50%);
          overflow: visible;
        }

        .fashion-shop-arrow {
          position: absolute;
          left: 0;
          top: 50%;
          width: 100%;
          height: 2px;
          border-radius: 10px;
          transform: translateY(-50%);
          transform-origin: left center;
          background: linear-gradient(
            90deg,
            rgba(8, 231, 217, 0),
            #08e7d9 35%,
            #078bea 75%,
            rgba(0, 230, 168, 0)
          );
          animation: shop-arrow-move 1.15s ease-in-out infinite;
        }

        .fashion-shop-arrow::after {
          content: "";
          position: absolute;
          right: -1px;
          top: 50%;
          width: 8px;
          height: 8px;
          border-top: 2px solid #08e7d9;
          border-right: 2px solid #08e7d9;
          transform: translateY(-50%) rotate(45deg);
        }

        .arrow-two {
          top: 32%;
          opacity: 0.55;
          animation-delay: 0.2s;
        }

        .arrow-three {
          top: 68%;
          opacity: 0.35;
          animation-delay: 0.4s;
        }

        .fashion-shop-bag {
          position: relative;
          z-index: 2;
          width: 49px;
          height: 55px;
          margin-top: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 7px 7px 11px 11px;
          background: linear-gradient(145deg, #1687ff, #0754bd);
          box-shadow:
            0 8px 24px rgba(0, 100, 255, 0.3),
            inset 0 1px 2px rgba(255,255,255,0.35);
          animation: shop-bag-arrive 1.8s ease-in-out infinite;
        }

        .fashion-shop-bag-handle {
          position: absolute;
          top: -13px;
          left: 13px;
          width: 23px;
          height: 19px;
          border: 3px solid #f5c84b;
          border-bottom: 0;
          border-radius: 14px 14px 0 0;
        }

        .fashion-shop-bag-mark {
          color: #ffd34e;
          font-size: 28px;
          font-weight: 950;
          font-style: italic;
          line-height: 1;
          text-shadow: 0 1px 3px rgba(0,0,0,0.25);
        }

        .fashion-shop-loading-text {
          margin: 0;
          color: #ffffff;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.04em;
          text-align: center;
        }

        .fashion-shop-loading-dots {
          display: flex;
          gap: 6px;
        }

        .fashion-shop-loading-dots i {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #38dff5;
          animation: shop-dot 0.9s ease-in-out infinite;
        }

        .fashion-shop-loading-dots i:nth-child(2) {
          animation-delay: 0.15s;
        }

        .fashion-shop-loading-dots i:nth-child(3) {
          animation-delay: 0.3s;
        }

        @keyframes shop-overlay-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes shop-logo-pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 25px rgba(56,223,245,.18);
          }
          50% {
            transform: scale(1.055);
            box-shadow: 0 0 38px rgba(56,223,245,.32);
          }
        }

        @keyframes shop-arrow-move {
          0% {
            opacity: 0;
            transform: translate(-8px, -50%) scaleX(0.15);
          }
          35% {
            opacity: 1;
            transform: translate(0, -50%) scaleX(0.65);
          }
          100% {
            opacity: 0;
            transform: translate(12px, -50%) scaleX(1);
          }
        }

        @keyframes shop-bag-arrive {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        @keyframes shop-dot {
          0%, 80%, 100% {
            opacity: 0.3;
            transform: translateY(0);
          }
          40% {
            opacity: 1;
            transform: translateY(-4px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .fashion-shop-loading-overlay *,
          .fashion-shop-loading-overlay *::before,
          .fashion-shop-loading-overlay *::after {
            animation-duration: 1.8s !important;
          }
        }
      `}</style>
    </div>
  );
}
