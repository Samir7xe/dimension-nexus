
"use client";

import React from "react";
import BrandLogo from "./BrandLogo";
import BrandWordmark from "./BrandWordmark";

type IntroAnimationProps = {
  onComplete?: () => void;
};

export default function IntroAnimation({
  onComplete,
}: IntroAnimationProps) {
  return (
    <div
      className="intro-animation"
      role="status"
      aria-label="Dimension Nexus introduction"
      onAnimationEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.animationName === "introAnimationExit"
        ) {
          onComplete?.();
        }
      }}
    >
      {/* Background glow */}
      <div className="intro-animation-glow" />

      {/* Floating particles */}
      <div className="intro-animation-particles" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => (
          <span
            key={index}
            className={`intro-particle particle-${index + 1}`}
          />
        ))}
      </div>

      {/* Moving light trails */}
      <div className="intro-light-trail trail-one" />
      <div className="intro-light-trail trail-two" />
      <div className="intro-light-trail trail-three" />

      {/* Light flare */}
      <div className="intro-flare" />

      {/* Brand reveal */}
      <div className="intro-animation-brand">
        <div className="intro-emblem-reveal">
          <div className="intro-emblem-aura" />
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
