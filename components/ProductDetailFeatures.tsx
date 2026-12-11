"use client";

import ProductEngagement from "@/components/ProductEngagement";
import ProductUpdates from "@/components/ProductUpdates";
import ProductRelatedProducts from "@/components/ProductRelatedProducts";

type ProductDetailFeaturesProps = {
  slug: string;
  productName: string;
  productType: string;
};

export default function ProductDetailFeatures({
  slug,
  productName,
  productType,
}: ProductDetailFeaturesProps) {
  return (
    <section className="product-detail-features">
      <ProductUpdates
        slug={slug}
        productType={productType}
      />

      <ProductRelatedProducts slug={slug} />

      <ProductEngagement
        slug={slug}
        productName={productName}
      />
    </section>
  );
}
