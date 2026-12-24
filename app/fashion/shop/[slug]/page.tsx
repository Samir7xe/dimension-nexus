"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import FashionShopLoadingOverlay from "@/components/FashionShopLoadingOverlay";

export default function FashionShopRedirectPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  useEffect(() => {
    if (!slug) return;

    const redirectTimer = window.setTimeout(() => {
      window.location.replace(
        `/api/fashion/products/${encodeURIComponent(slug)}/go`
      );
    }, 1100);

    return () => {
      window.clearTimeout(redirectTimer);
    };
  }, [slug]);

  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        minHeight: "100dvh",
        background: "#030a16",
      }}
    >
      <FashionShopLoadingOverlay visible />
    </main>
  );
}
