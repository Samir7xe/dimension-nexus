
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
          <linearGradient
            id="dnN"
            x1="0"
            y1="0"
            x2="155"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#00D5E8" />
            <stop offset="100%" stopColor="#079DEB" />
          </linearGradient>

          <linearGradient
            id="dnE"
            x1="170"
            y1="0"
            x2="325"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#08D7E5" />
            <stop offset="100%" stopColor="#087DCE" />
          </linearGradient>

          <linearGradient
            id="dnX"
            x1="330"
            y1="0"
            x2="515"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#087ED0" />
            <stop offset="100%" stopColor="#08D5D8" />
          </linearGradient>

          <linearGradient
            id="dnU"
            x1="515"
            y1="0"
            x2="680"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#08D8D4" />
            <stop offset="100%" stopColor="#00D99A" />
          </linearGradient>

          <linearGradient
            id="dnS"
            x1="680"
            y1="0"
            x2="840"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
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
          d="M5 87 H36 L119 163 V87 H149 V197 H118 L35 121 V197 H5 Z"
        />

        {/* E */}
        <path
          fill="url(#dnE)"
          d="
            M178 87 H323 L304 116 H178 Z
            M178 128 H307 L290 155 H178 Z
            M178 168 H323 L304 197 H178 Z
          "
        />

        {/* X */}
        <path
          fill="url(#dnX)"
          d="
            M334 87 H382 L423 125 L465 87 H513
            L446 142 L513 197 H465 L423 159
            L382 197 H334 L400 142 Z
          "
        />

        {/* U — unchanged */}
        <path
          fill="url(#dnU)"
          d="M525 87 H555 V150 C555 166 566 177 584 177 H612 C630 177 641 166 641 150 V87 H671 V151 C671 181 649 197 614 197 H582 C547 197 525 181 525 151 Z"
        />

        {/* S */}
        <path
          fill="url(#dnS)"
          d="
            M835 87 H730
            C700 87 686 102 686 124
            C686 146 700 158 729 163
            H795
            C802 163 807 167 807 174
            C807 181 802 187 792 187
            H698 L680 197 H795
            C824 197 840 181 840 159
            C840 137 825 126 797 126
            H728
            C720 126 715 122 715 116
            C715 109 721 105 730 105
            H817 Z
          "
        />
      </svg>
    </span>
  );
}
