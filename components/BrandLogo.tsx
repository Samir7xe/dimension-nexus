
"use client";

import React, { useId } from "react";

type BrandLogoProps = {
  size?: number;
  className?: string;
  title?: string;
};

export default function BrandLogo({
  size = 64,
  className = "",
  title = "Dimension Nexus emblem",
}: BrandLogoProps) {
  const id = useId().replace(/:/g, "");
  const gradientId = `dn-emblem-${id}`;
  const cyanId = `dn-cyan-${id}`;
  const blueId = `dn-blue-${id}`;
  const tealId = `dn-teal-${id}`;

  const emblemPath = `
    M 8 8
    H 78
    C 119 8 152 40 152 80
    C 152 120 119 152 78 152
    H 8
    Z

    M 80 16
    C 88 43 104 63 144 80
    C 104 97 88 117 80 144
    C 72 117 56 97 16 80
    C 56 63 72 43 80 16
    Z
  `;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="8"
          y1="8"
          x2="152"
          y2="152"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#08E7D9" />
          <stop offset="45%" stopColor="#078BEA" />
          <stop offset="100%" stopColor="#00E6A8" />
        </linearGradient>

        <radialGradient
          id={cyanId}
          cx="28"
          cy="27"
          r="90"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#08E8DB" />
          <stop offset="100%" stopColor="#08E8DB" stopOpacity="0" />
        </radialGradient>

        <radialGradient
          id={blueId}
          cx="25"
          cy="133"
          r="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0875ED" />
          <stop offset="100%" stopColor="#0875ED" stopOpacity="0" />
        </radialGradient>

        <radialGradient
          id={tealId}
          cx="137"
          cy="131"
          r="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#00E6A8" />
          <stop offset="100%" stopColor="#00E6A8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Main emblem with transparent central cutout */}
      <path
        d={emblemPath}
        fill={`url(#${gradientId})`}
        fillRule="evenodd"
        clipRule="evenodd"
      />

      {/* Cyan upper-left refinement */}
      <path
        d={emblemPath}
        fill={`url(#${cyanId})`}
        fillRule="evenodd"
        clipRule="evenodd"
      />

      {/* Blue lower-left refinement */}
      <path
        d={emblemPath}
        fill={`url(#${blueId})`}
        fillRule="evenodd"
        clipRule="evenodd"
      />

      {/* Teal lower-right refinement */}
      <path
        d={emblemPath}
        fill={`url(#${tealId})`}
        fillRule="evenodd"
        clipRule="evenodd"
      />
    </svg>
  );
}
