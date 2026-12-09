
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
          <stop offset="0%" stopColor="#08E4D4" />
          <stop offset="48%" stopColor="#078BEA" />
          <stop offset="100%" stopColor="#00E6A8" />
        </linearGradient>
      </defs>

      <path
        fill="url(#dimensionNexusEmblemGradient)"
        fillRule="evenodd"
        d="
          M 8 8
          H 78
          C 119 8 152 40 152 80
          C 152 120 119 152 78 152
          H 8
          Z

          M 80 16
          C 86 48 101 65 144 80
          C 101 95 86 112 80 144
          C 74 112 59 95 16 80
          C 59 65 74 48 80 16
          Z
        "
      />
    </svg>
  );
}
