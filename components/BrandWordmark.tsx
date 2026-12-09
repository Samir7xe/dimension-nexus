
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
      aria-label="DIMENSION NEXUS"
    >
      <span className="brand-wordmark-dimension">
        DIMENSION
      </span>
      <span className="brand-wordmark-nexus">
        NEXUS
      </span>
    </span>
  );
}
