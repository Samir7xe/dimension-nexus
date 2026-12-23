
"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  type AnimationEvent,
} from "react";

import BrandLogo from "./BrandLogo";
import BrandWordmark from "./BrandWordmark";
import { useProductData } from "./ProductDataProvider";

type IntroAnimationProps = {
  onComplete?: () => void;
};

const PARTICLES = Array.from(
  { length: 18 },
  (_, index) => index + 1
);

export default function IntroAnimation({
  onComplete,
}: IntroAnimationProps) {
  const hasCompleted = useRef(false);

  const {
    productsReady,
    fashionReady,
    productsError,
    fashionError,
  } = useProductData();

  const dataSettled =
    (productsReady || productsError) &&
    (fashionReady || fashionError);

  useLayoutEffect(() => {
    document.documentElement.dataset.introState = "active";
  }, []);

  const handleAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLDivElement>) => {
      if (
        event.target !== event.currentTarget ||
        event.animationName !== "introAnimationExit" ||
        hasCompleted.current
      ) {
        return;
      }

      hasCompleted.current = true;
      onComplete?.();
    },
    [onComplete]
  );

  return (
    <div
      className="intro-animation"
      data-intro-animation="running"
      data-product-data-ready={dataSettled ? "true" : "false"}
      role="status"
      aria-label="Dimension Nexus introduction"
      aria-live="polite"
      onAnimationEnd={handleAnimationEnd}
      style={{
        animationPlayState: dataSettled ? "running" : "paused",
      }}
    >
      {/* Ambient background glow */}
      <div
        className="intro-animation-glow"
        aria-hidden="true"
      />

      {/* Floating particles */}
      <div
        className="intro-animation-particles"
        aria-hidden="true"
      >
        {PARTICLES.map((particle) => (
          <span
            key={particle}
            className={`intro-particle particle-${particle}`}
          />
        ))}
      </div>

      {/* Moving light trails */}
      <div
        className="intro-light-trail trail-one"
        aria-hidden="true"
      />

      <div
        className="intro-light-trail trail-two"
        aria-hidden="true"
      />

      <div
        className="intro-light-trail trail-three"
        aria-hidden="true"
      />

      {/* Central light flare */}
      <div
        className="intro-flare"
        aria-hidden="true"
      />

      {/* Brand reveal */}
      <div className="intro-animation-brand">
        <div className="intro-emblem-reveal">
          <div
            className="intro-emblem-aura"
            aria-hidden="true"
          />

          <BrandLogo
            size={150}
            className="intro-emblem"
          />
        </div>

        <div className="intro-wordmark-reveal">
          <BrandWordmark />
        </div>

        <p className="intro-tagline">
          INNOVATING BEYOND DIMENSIONS
        </p>
      </div>
    </div>
  );
}
