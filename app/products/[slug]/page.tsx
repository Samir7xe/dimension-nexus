"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

const productDetails = {
  "real-friend-finder": {
    name: "Real Friend Finder",
    category: "Social · Friendship / Web Application",
    status: "LIVE",
    description:
      "Create a friendship quiz, share it with friends, and discover who knows you best. Real Friend Finder is an interactive web experience built around personal questions and friendly challenges.",
    features: [
      "Create a personal friendship quiz",
      "Choose questions and share the quiz link",
      "Let friends answer and view their results",
    ],
    href: "https://real-friend-finder-samir.onrender.com",
  },

  "dimensions-ai": {
    name: "Dimensions AI",
    category: "Artificial Intelligence",
    status: "IN DEVELOPMENT",
    description:
      "An AI platform concept being developed to bring intelligent tools and creative possibilities together in one connected experience. Features and availability will be announced as development progresses.",
    features: [
      "AI platform currently in development",
      "Planned intelligent tools and creative workflows",
      "Further product details will be published as they are confirmed",
    ],
    href: null,
  },

  nexora: {
    name: "NEXORA",
    category: "Technology Platform",
    status: "PLANNED",
    description:
      "A planned technology ecosystem intended to bring useful AI tools and workflows together. NEXORA is currently at the planning stage; its final features and release details are not yet available.",
    features: [
      "Technology ecosystem in planning",
      "AI tools and workflows are part of the concept",
      "More details will be shared when the project advances",
    ],
    href: null,
  },
};

export default function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();

  const product =
    productDetails[slug as keyof typeof productDetails];

  if (!product) {
    return (
      <main className="inner-page product-details-page">
        <Link className="back-home" href="/products">
          ← All Products
        </Link>

        <h1>Product not found</h1>

        <Link className="product-see-more" href="/products">
          Browse Products
        </Link>
      </main>
    );
  }

  return (
    <main className="inner-page product-details-page">
      <header className="inner-page-header">
        <Link className="back-home" href="/products">
          ← All Products
        </Link>

        <span className="eyebrow">
          DIMENSION NEXUS / PRODUCT DETAILS
        </span>

        <span className="product-status">
          {product.status}
        </span>

        <h1>{product.name}</h1>

        <p>{product.category}</p>
      </header>

      <section className="product-details-content">
        <h2>About this product</h2>

        <p>{product.description}</p>

        <h2>Product overview</h2>

        <ul>
          {product.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>

        <div className="product-details-actions">
          {product.href ? (
            <a
              className="product-action product-action-button"
              href={product.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit Website <span>↗</span>
            </a>
          ) : (
            <span className="product-action product-action-disabled">
              Coming Soon
            </span>
          )}

          <Link className="product-see-more" href="/products">
            Back to Products
          </Link>
        </div>
      </section>

      <footer className="inner-page-footer">
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Innovating Beyond Dimensions.</span>
      </footer>
    </main>
  );
}
