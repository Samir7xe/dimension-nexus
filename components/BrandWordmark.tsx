
import React from "react";

type BrandWordmarkProps = {
  compact?: boolean;
  className?: string;
};

export default function BrandWordmark({
  compact = false,
  className = "",
}: BrandWordmarkProps) {
  return (
    <span
      className={`brand-wordmark ${compact ? "brand-wordmark-compact" : ""} ${className}`}
      style={{ display: "inline-block", width: "100%" }}
    >
      <svg
        viewBox="0 0 840 200"
        width="100%"
        role="img"
        aria-label="DIMENSION NEXUS"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="dnN" x1="0" y1="0" x2="155" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D5E8" />
            <stop offset="100%" stopColor="#079DEB" />
          </linearGradient>
          <linearGradient id="dnE" x1="170" y1="0" x2="325" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#08D7E5" />
            <stop offset="100%" stopColor="#087DCE" />
          </linearGradient>
          <linearGradient id="dnX" x1="330" y1="0" x2="515" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#087ED0" />
            <stop offset="100%" stopColor="#08D5D8" />
          </linearGradient>
          <linearGradient id="dnU" x1="515" y1="0" x2="680" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#08D8D4" />
            <stop offset="100%" stopColor="#00D99A" />
          </linearGradient>
          <linearGradient id="dnS" x1="680" y1="0" x2="840" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D99B" />
            <stop offset="100%" stopColor="#08D5D5" />
          </linearGradient>
        </defs>

        {/* DIMENSION */}
        <text
          x="420"
          y="65"
          textAnchor="middle"
          fill="#F4F5F7"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="58"
          fontWeight="300"
          letterSpacing="13"
          textLength="810"
          lengthAdjust="spacingAndGlyphs"
        >
          DIMENSION
        </text>

        {/* N */}
        <path
          fill="url(#dnN)"
          fillRule="evenodd"
          d="M5 87 H36 L149 197 H116 Z M5 87 H35 V197 H5 Z M119 87 H149 V197 H119 Z"
        />

        {/* E */}
        <path
          fill="url(#dnE)"
          d="M178 87 H323 L305 116 H178 Z M178 128 H307 L290 155 H178 Z M178 168 H323 L305 197 H178 Z M178 87 H208 V197 H178 Z"
        />

        {/* X */}
        <path
          fill="url(#dnX)"
          d="M334 87 H382 L512 197 H464 Z M465 87 H513 L382 197 H334 Z"
        />

        {/* U */}
        <path
          fill="url(#dnU)"
          d="M525 87 H555 V150 C555 166 566 177 584 177 H612 C630 177 641 166 641 150 V87 H671 V151 C671 181 649 197 614 197 H582 C547 197 525 181 525 151 Z"
        />

        {/* S */}
        <path
          fill="url(#dnS)"
          d="M835 87 H730 C701 87 687 102 687 125 C687 147 701 158 727 163 L794 176 C802 178 805 182 805 187 C805 194 799 197 789 197 H680 L698 168 H785 C793 168 798 165 798 160 C798 155 794 152 785 150 L720 138 C692 133 680 120 680 105 C680 93 688 87 704 87 H835 Z"
        />
      </svg>
    </span>
  );
}
