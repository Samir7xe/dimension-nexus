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
          x1="10"
          y1="10"
          x2="150"
          y2="150"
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
          C 88 43 104 63 144 80
          C 104 97 88 117 80 144
          C 72 117 56 97 16 80
          C 56 63 72 43 80 16
          Z
        "
      />
    </svg>
  );
}
