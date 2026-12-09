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
      className={`brand-wordmark ${
        compact ? "brand-wordmark-compact" : ""
      } ${className}`}
    >
      <svg
        viewBox="0 0 390 112"
        role="img"
        aria-label="DIMENSION NEXUS"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id="dnWordGradient"
            x1="0"
            y1="0"
            x2="1"
            y2="0"
          >
            <stop offset="0%" stopColor="#39def2" />
            <stop offset="52%" stopColor="#168fbd" />
            <stop offset="100%" stopColor="#4ce3a0" />
          </linearGradient>
        </defs>

        <text
          x="3"
          y="31"
          fill="#e8f7f7"
          fontFamily="Arial, sans-serif"
          fontSize="22"
          fontWeight="400"
          letterSpacing="8.2"
        >
          DIMENSION
        </text>

        <g fill="url(#dnWordGradient)">
          <path d="M4 49 H31 C50 49 62 61 62 80 C62 99 50 111 31 111 H4 Z M17 62 V98 H30 C42 98 49 91 49 80 C49 69 42 62 30 62 Z" />
          <path d="M72 49 H86 V111 H72 Z" />
          <path d="M97 111 V49 H112 L139 85 V49 H153 V111 H139 L111 75 V111 Z" />
          <path d="M164 49 H211 V62 H178 V73 H207 V86 H178 V98 H212 V111 H164 Z" />
          <path d="M222 49 H238 L268 88 V49 H282 V111 H267 L236 72 V111 H222 Z" />
          <path d="M293 49 H307 L322 70 L338 49 H355 L331 80 L356 111 H339 L322 90 L306 111 H289 L313 80 Z" />
          <path d="M364 49 H389 V62 H378 V98 H389 V111 H364 V98 H365 V62 H364 Z" />
        </g>
      </svg>
    </span>
  );
}
