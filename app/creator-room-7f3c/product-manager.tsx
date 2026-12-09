"use client";

import { useCallback, useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  createdAt: string;
};

export default function ProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/products", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Products could not load");
      }

      setProducts(data.products || []);
      setMessage("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function updateName(value: string) {
    setName(value);
    setSlug(
      value.trim().toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    );
  }

  async function createProduct(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, description }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Product creation failed");
      }

      setProducts((current) => [data.product, ...current]);
      setName("");
      setSlug("");
      setDescription("");
      setMessage("Draft product created successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 14px",
    borderRadius: 11,
    border: "1px solid #30425f",
    background: "#091426",
    color: "#f4f7ff",
    fontSize: 14,
    outline: "none",
    marginTop: 7,
  };

  return (
    <section style={{
      marginTop: 30,
      padding: 22,
      borderRadius: 18,
      border: "1px solid #263653",
      background: "#0b1424",
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
      }}>
        <div>
          <p style={{
            color: "#70e8dc",
            fontSize: 10,
            letterSpacing: 2,
            margin: 0,
          }}>
            DATABASE MANAGEMENT
          </p>
          <h2 style={{ margin: "8px 0", fontSize: 23 }}>
            Products
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadProducts()}
          style={{
            border: "1px solid #36516c",
            borderRadius: 10,
            padding: "10px 13px",
            color: "#a9d9e8",
            background: "#14253a",
            cursor: "pointer",
          }}
        >
          ↻ Refresh
        </button>
      </div>

      <form
        onSubmit={createProduct}
        style={{ display: "grid", gap: 12, marginTop: 20 }}
      >
        <label style={{ color: "#a9bad1", fontSize: 12 }}>
          Product name
          <input
            required
            maxLength={120}
            value={name}
            onChange={(e) => updateName(e.target.value)}
            placeholder="e.g. Nexus AI Studio"
            style={inputStyle}
          />
        </label>

        <label style={{ color: "#a9bad1", fontSize: 12 }}>
          URL slug
          <input
            required
            maxLength={140}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="nexus-ai-studio"
            style={inputStyle}
          />
        </label>

        <label style={{ color: "#a9bad1", fontSize: 12 }}>
          Description
          <textarea
            maxLength={2000}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short product description..."
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </label>

        <button
          disabled={saving}
          type="submit"
          style={{
            border: 0,
            borderRadius: 11,
            padding: 14,
            color: "#061526",
            fontWeight: 800,
            background: "linear-gradient(110deg,#70e8dc,#75a8ff)",
            cursor: saving ? "wait" : "pointer",
            opacity: saving ? 0.7 : 1,
          }}
        >
          {saving ? "Creating..." : "+ Create Draft Product"}
        </button>
      </form>

      {message && (
        <p
          role="status"
          style={{
            color: message.includes("successfully")
              ? "#62e5b5"
              : "#ff9ca9",
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          {message}
        </p>
      )}

      <div style={{ marginTop: 26 }}>
        <h3 style={{ fontSize: 15 }}>
          Saved products ({products.length})
        </h3>

        {loading ? (
          <p style={{ color: "#9eacc4" }}>Loading products...</p>
        ) : products.length === 0 ? (
          <p style={{ color: "#9eacc4", fontSize: 13 }}>
            No products yet. Create your first draft above.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {products.map((product) => (
              <article
                key={product.id}
                style={{
                  padding: 14,
                  border: "1px solid #263653",
                  borderRadius: 12,
                  background: "#101d30",
                }}
              >
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}>
                  <strong>{product.name}</strong>
                  <span style={{
                    color: "#70e8dc",
                    fontSize: 11,
                    textTransform: "uppercase",
                  }}>
                    {product.status}
                  </span>
                </div>

                <p style={{
                  color: "#91a6c2",
                  fontSize: 12,
                  margin: "7px 0",
                }}>
                  /{product.slug}
                </p>

                {product.description && (
                  <p style={{
                    color: "#b4c1d5",
                    fontSize: 13,
                    margin: 0,
                  }}>
                    {product.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
            }
