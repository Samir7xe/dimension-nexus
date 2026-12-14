"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type FashionProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  status: string;
  publishStatus: string;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140);
}

export default function FashionSellerProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<FashionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [shortDescription, setShortDescription] = useState("");
  const [affiliateUrl, setAffiliateUrl] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/seller/fashion-products", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      const result = await response.json();

      if (response.status === 401) {
        router.replace("/sell");
        return;
      }

      if (response.status === 403) {
        throw new Error(
          result.message || "Fashion product submission is available only to approved sellers."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load Fashion products.");
      }

      setProducts(Array.isArray(result.products) ? result.products : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load Fashion products."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function resetForm() {
    setName("");
    setSlug("");
    setSlugEdited(false);
    setShortDescription("");
    setAffiliateUrl("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    const cleanAffiliateUrl = affiliateUrl.trim();

    if (cleanName.length < 2) {
      setError("Product name must contain at least 2 characters.");
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      setError("Enter a valid URL slug using lowercase letters, numbers and hyphens.");
      return;
    }

    try {
      const parsedUrl = new URL(cleanAffiliateUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid URL protocol.");
      }
    } catch {
      setError("Enter a valid HTTP or HTTPS Affiliate URL.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/seller/fashion-products", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          slug: cleanSlug,
          shortDescription,
          affiliateUrl: cleanAffiliateUrl,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Fashion product submission failed.");
      }

      setSuccess(
        result.message ||
          "Fashion product submitted successfully for Admin review."
      );

      resetForm();
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not submit Fashion product."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <Link href="/" className="brand">
          DIMENSION <span>NEXUS</span>
        </Link>

        <Link href="/seller/dashboard" className="back-link">
          ← Seller Dashboard
        </Link>
      </header>

      <section className="hero">
        <span className="eyebrow">FASHION MARKETPLACE / SELLER CENTER</span>
        <h1>
          Fashion <span>Affiliate Products</span>
        </h1>
        <p>
          Submit fashion products with their own Affiliate URL.
          Approved products will be reviewed by Dimension Nexus Admin before publication.
        </p>
      </section>

      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="notice success" role="status">
          {success}
        </div>
      )}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">NEW SUBMISSION</span>
            <h2>Submit Fashion Product</h2>
          </div>
          <span className="tag">FASHION ONLY</span>
        </div>

        <form onSubmit={handleSubmit} className="product-form">
          <label>
            Product Name *
            <input
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(event) => {
                const value = event.target.value;
                setName(value);
                if (!slugEdited) setSlug(makeSlug(value));
              }}
              placeholder="Enter fashion product name"
            />
          </label>

          <label>
            Product URL Slug *
            <input
              required
              maxLength={140}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value.toLowerCase());
                setSlugEdited(true);
              }}
              placeholder="fashion-product-name"
            />
            <small>Public product URL-এর জন্য ব্যবহার হবে।</small>
          </label>

          <label>
            Short Description
            <textarea
              rows={3}
              maxLength={2000}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              placeholder="Brief product information"
            />
          </label>

          <label>
            Affiliate URL *
            <input
              required
              type="url"
              maxLength={2000}
              value={affiliateUrl}
              onChange={(event) => setAffiliateUrl(event.target.value)}
              placeholder="Paste your Fashion Affiliate URL"
            />
            <small>
              এই URL-ই Fashion Product-এর Go to Shop বাটনে ব্যবহার হবে।
            </small>
          </label>

          <div className="info-note">
            <strong>Admin Review</strong>
            <p>
              Submission-এর পরে Product Draft অবস্থায় থাকবে।
              Admin অনুমোদন ও Publish না করা পর্যন্ত এটি Public Fashion Marketplace-এ দেখানো হবে না।
            </p>
          </div>

          <button type="submit" className="primary" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Fashion Product"}
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">YOUR SUBMISSIONS</span>
            <h2>Your Fashion Products</h2>
          </div>

          <button
            type="button"
            className="secondary"
            onClick={() => void loadProducts()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="muted">Loading Fashion products...</p>
        ) : products.length === 0 ? (
          <div className="empty">
            <h3>No Fashion products yet</h3>
            <p>Your submitted Fashion products will appear here.</p>
          </div>
        ) : (
          <div className="product-list">
            {products.map((product) => (
              <article className="product-item" key={product.id}>
                <div className="product-info">
                  <strong>{product.name}</strong>
                  <span>/{product.slug}</span>
                  {product.shortDescription && (
                    <p>{product.shortDescription}</p>
                  )}
                  <small>
                    Submitted: {new Date(product.createdAt).toLocaleDateString()}
                  </small>
                </div>

                <div className="product-status">
                  <span
                    className={`status ${
                      product.publishStatus === "published" ? "published" : ""
                    }`}
                  >
                    {product.publishStatus}
                  </span>
                  <small>{product.isVisible ? "Visible" : "Not Public"}</small>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>
        <Link href="/">DIMENSION NEXUS</Link>
        <span>Fashion Affiliate Seller Center</span>
      </footer>

      <style jsx>{`
        .page {
          min-height: 100vh;
          padding: 0 17px 45px;
          color: #eefbff;
          background:
            radial-gradient(ellipse at 85% 5%, #0b9ba51c, transparent 34%),
            #04131b;
        }
        .topbar {
          max-width: 1050px;
          min-height: 70px;
          margin: auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #1b3945;
        }
        .brand {
          color: #f0fbff;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1px;
          text-decoration: none;
        }
        .brand span { color: #38dff5; }
        .back-link {
          color: #91cbd1;
          font-size: 11px;
          text-decoration: none;
        }
        .hero {
          max-width: 1050px;
          margin: 38px auto 25px;
          padding: 30px;
          border: 1px solid #24505c;
          border-radius: 17px;
          background: linear-gradient(125deg, #102f3b, #071c27);
        }
        .eyebrow {
          color: #55dce5;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }
        .hero h1 {
          margin: 13px 0;
          font-size: clamp(27px, 5vw, 43px);
          line-height: 1.15;
        }
        .hero h1 span { color: #38dff5; }
        .hero p, .muted {
          color: #9bb8c0;
          font-size: 12px;
          line-height: 1.8;
        }
        .panel {
          max-width: 850px;
          margin: 0 auto 18px;
          padding: 23px;
          border: 1px solid #1b414d;
          border-radius: 15px;
          background: #081e28;
        }
        .panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 22px;
        }
        .panel-heading h2 {
          margin: 8px 0 0;
          font-size: 20px;
        }
        .tag, .status {
          padding: 7px 10px;
          border-radius: 20px;
          color: #73e7ee;
          background: #38dff515;
          font-size: 9px;
          font-weight: 800;
          white-space: nowrap;
        }
        .product-form {
          display: grid;
          gap: 17px;
        }
        label {
          display: grid;
          gap: 8px;
          color: #c2d9de;
          font-size: 11px;
          font-weight: 750;
        }
        input, textarea {
          width: 100%;
          min-width: 0;
          padding: 13px;
          border: 1px solid #28505b;
          border-radius: 9px;
          outline: none;
          color: #f0fbff;
          background: #041720;
          font: inherit;
          font-size: 12px;
        }
        input:focus, textarea:focus { border-color: #38dff5; }
        input::placeholder, textarea::placeholder { color: #6f929b; }
        textarea { resize: vertical; line-height: 1.7; }
        label small {
          color: #7fa4ad;
          font-size: 9px;
          font-weight: 450;
        }
        .info-note {
          padding: 14px;
          border-left: 3px solid #38dff5;
          border-radius: 8px;
          background: #38dff50b;
        }
        .info-note strong {
          color: #6ce2e9;
          font-size: 11px;
        }
        .info-note p {
          margin: 6px 0 0;
          color: #a3c0c6;
          font-size: 10px;
          line-height: 1.8;
        }
        button { font: inherit; cursor: pointer; }
        button:disabled { opacity: .55; cursor: not-allowed; }
        .primary {
          min-height: 46px;
          padding: 12px 18px;
          border: 0;
          border-radius: 9px;
          color: #03151c;
          background: #38dff5;
          font-size: 11px;
          font-weight: 900;
        }
        .secondary {
          padding: 9px 13px;
          border: 1px solid #2b6872;
          border-radius: 20px;
          color: #9beaf0;
          background: #38dff50b;
          font-size: 10px;
        }
        .product-list {
          display: grid;
          gap: 10px;
        }
        .product-item {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          padding: 15px;
          border: 1px solid #1b414d;
          border-radius: 10px;
          background: #041820;
        }
        .product-info {
          min-width: 0;
          display: grid;
          gap: 6px;
        }
        .product-info strong {
          font-size: 13px;
          overflow-wrap: anywhere;
        }
        .product-info span, .product-info small {
          color: #8daeb6;
          font-size: 10px;
          overflow-wrap: anywhere;
        }
        .product-info p {
          margin: 0;
          color: #aac2c8;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }
        .product-status {
          display: grid;
          justify-items: end;
          gap: 7px;
        }
        .product-status small {
          color: #8daeb6;
          font-size: 9px;
          white-space: nowrap;
        }
        .status {
          color: #f0c878;
          background: #f0c87816;
          text-transform: capitalize;
        }
        .status.published {
          color: #72e6a8;
          background: #72e6a815;
        }
        .empty {
          padding: 22px 8px;
          color: #9bb8c0;
          text-align: center;
          font-size: 12px;
          line-height: 1.8;
        }
        .empty h3 { color: #eafaff; }
        .notice {
          max-width: 850px;
          margin: 15px auto;
          padding: 13px;
          border-radius: 9px;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }
        .error {
          border: 1px solid #8d4551;
          color: #ffb7c0;
          background: #4a202a;
        }
        .success {
          border: 1px solid #267c68;
          color: #a6efd8;
          background: #10382f;
        }
        footer {
          max-width: 1050px;
          margin: 28px auto 0;
          padding-top: 17px;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          border-top: 1px solid #1b3945;
          color: #7898a0;
          font-size: 9px;
        }
        footer a {
          color: #55dce5;
          text-decoration: none;
          font-weight: 850;
        }
        @media (max-width: 600px) {
          .page { padding-inline: 12px; }
          .hero { margin-top: 22px; padding: 22px 18px; }
          .panel { padding: 17px; }
          .product-item { flex-direction: column; }
          .product-status {
            display: flex;
            align-items: center;
            justify-items: start;
          }
        }
      `}</style>
    </main>
  );
      }
