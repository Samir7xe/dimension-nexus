
"use client";

import React, { useId } from "react";

type BrandWordmarkProps = {
  compact?: boolean;
  className?: string;
};

export default function BrandWordmark({
  compact = false,
  className = "",
}: BrandWordmarkProps) {
  const id = useId().replace(/:/g, "");

  const nexusGradient = `dn-nexus-${id}`;

  return (
    <span
      className={[
        "brand-wordmark",
        compact ? "brand-wordmark-compact" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        display: "inline-block",
        width: "100%",
        lineHeight: 0,
        verticalAlign: "middle",
      }}
    >
      <svg
        viewBox="0 0 840 200"
        width="100%"
        height="auto"
        role="img"
        aria-label="DIMENSION NEXUS"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          overflow: "visible",
        }}
      >
        <defs>
          <linearGradient
            id={nexusGradient}
            x1="0"
            y1="0"
            x2="840"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#08E0DF" />
            <stop offset="28%" stopColor="#079FE8" />
            <stop offset="53%" stopColor="#087DCE" />
            <stop offset="75%" stopColor="#08D8CE" />
            <stop offset="100%" stopColor="#00E6A2" />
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
          fill={`url(#${nexusGradient})`}
          d="
            M5 87 H36
            L119 163 V87
            H149 V197 H118
            L35 121 V197
            H5 Z
          "
        />

        {/* E */}
        <path
          fill={`url(#${nexusGradient})`}
          d="
            M178 87 H323 L304 116 H178 Z
            M178 128 H307 L290 155 H178 Z
            M178 168 H323 L304 197 H178 Z
          "
        />

        {/* X */}
        <path
          fill={`url(#${nexusGradient})`}
          d="
            M334 87 H382
            L423 125 L465 87 H513
            L446 142 L513 197 H465
            L423 159 L382 197 H334
            L400 142 Z
          "
        />

        {/* U */}
        <path
          fill={`url(#${nexusGradient})`}
          d="
            M525 87 H555 V150
            C555 166 566 177 584 177
            H612 C630 177 641 166 641 150
            V87 H671 V151
            C671 181 649 197 614 197
            H582 C547 197 525 181 525 151 Z
          "
        />

        {/* S */}
        <path
          fill={`url(#${nexusGradient})`}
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
