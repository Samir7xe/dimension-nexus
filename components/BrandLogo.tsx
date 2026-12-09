
import React from "react";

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
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      focusable="false"
    >
      <defs>
        <linearGradient
          id="dimensionNexusEmblemGradient"
          x1="8"
          y1="8"
          x2="152"
          y2="152"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#08E4D4" />
          <stop offset="0.48" stopColor="#078BEA" />
          <stop offset="1" stopColor="#00E6A8" />
        </linearGradient>
      </defs>

      <path
        fill="url(#dimensionNexusEmblemGradient)"
        fillRule="evenodd"
        clipRule="evenodd"
        d="
          M 8 8
          H 78
          C 119 8 152 40 152 80
          C 152 120 119 152 78 152
          H 8
          Z

          M 80 27
          C 85 55 96 68 130 80
          C 96 92 85 105 80 133
          C 75 105 64 92 30 80
          C 64 68 75 55 80 27
          Z
        "
      />
    </svg>
  );
}
