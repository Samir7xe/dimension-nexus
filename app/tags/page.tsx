
"use client";

import { useEffect, useState } from "react";

type Tag = {
  id: string;
  name: string;
  slug: string;
  productCount: number;
};

type TagsResponse = {
  success?: boolean;
  message?: string;
  tags?: Tag[];
  total?: number;
};

function TagsSkeleton() {
  return (
    <section className="tags-grid" aria-label="Loading tags" aria-busy="true">
      {Array.from({ length: 9 }).map((_, index) => (
        <article className="tag-card skeleton-card" key={index}>
          <div className="skeleton skeleton-symbol" />
          <div className="tag-info skeleton-info">
            <div className="skeleton skeleton-title" />
            <div className="skeleton skeleton-count" />
          </div>
          <div className="skeleton skeleton-arrow" />
        </article>
      ))}
    </section>
  );
}

export default function TagsPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTags() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({ limit: "200" });
        if (search.trim()) params.set("q", search.trim());

        const response = await fetch(`/api/tags?${params.toString()}`, {
          cache: "no-store",
        });

        const data = (await response.json()) as TagsResponse;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load tags.");
        }

        if (active) setTags(data.tags ?? []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadTags();

    return () => {
      active = false;
    };
  }, [search]);

  return (
    <main className="tags-page">
      <div className="tags-container">
        <header className="tags-header">
          <span className="eyebrow">EXPLORE BY TOPIC</span>
          <h1>Product <span>Tags</span></h1>
          <p>
            Discover the topics and technologies connected to products
            across Dimension Nexus.
          </p>
        </header>

        <section className="search-panel">
          <label htmlFor="tag-search">Find a tag</label>
          <input
            id="tag-search"
            type="search"
            placeholder="Search tags..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={40}
          />
          <span className="result-count">
            {tags.length} {tags.length === 1 ? "tag" : "tags"} found
          </span>
        </section>

        {loading ? (
          <TagsSkeleton />
        ) : error ? (
          <div className="state-box error" role="alert">
            <h2>Unable to load tags</h2>
            <p>{error}</p>
            <button onClick={() => setSearch((value) => value)}>
              Try Again
            </button>
          </div>
        ) : tags.length === 0 ? (
          <div className="state-box">
            <div className="empty-icon">#</div>
            <h2>No tags found</h2>
            <p>
              {search
                ? "Try another search term."
                : "Tags will appear when they are assigned to published products."}
            </p>
          </div>
        ) : (
          <section className="tags-grid" aria-label="Product tags">
            {tags.map((tag) => (
              <article className="tag-card" key={tag.id}>
                <div className="tag-symbol">#</div>
                <div className="tag-info">
                  <h2>{tag.name}</h2>
                  <p>
                    {tag.productCount}{" "}
                    {tag.productCount === 1 ? "product" : "products"}
                  </p>
                </div>
                <span className="tag-arrow">✦</span>
              </article>
            ))}
          </section>
        )}

        <footer className="tags-footer">
          Tags are managed by the Dimension Nexus administration.
        </footer>
      </div>

      <style jsx>{`
        .tags-page {
          min-height: 100vh;
          padding: 55px 18px 90px;
          color: #e8f5ff;
          background:
            radial-gradient(ellipse at top, #12354d 0%, transparent 55%),
            #061321;
        }

        .tags-container {
          max-width: 1050px;
          margin: 0 auto;
        }

        .tags-header {
          margin-bottom: 30px;
        }

        .eyebrow {
          color: #35d5e9;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .tags-header h1 {
          margin: 10px 0;
          font-size: clamp(32px, 6vw, 46px);
        }

        .tags-header h1 span {
          color: #35d5e9;
        }

        .tags-header p {
          max-width: 600px;
          color: #9fb5c9;
          line-height: 1.7;
        }

        .search-panel {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 9px 16px;
          align-items: center;
          margin-bottom: 24px;
          padding: 18px;
          border: 1px solid #294b62;
          border-radius: 14px;
          background: #0b2035;
        }

        .search-panel label {
          grid-column: 1 / -1;
          color: #cce8f5;
          font-size: 13px;
          font-weight: 700;
        }

        .search-panel input {
          width: 100%;
          min-width: 0;
          padding: 12px 14px;
          border: 1px solid #31566b;
          border-radius: 9px;
          outline: none;
          color: #e8f5ff;
          background: #071827;
          font: inherit;
        }

        .search-panel input:focus {
          border-color: #35d5e9;
        }

        .result-count {
          color: #35d5e9;
          font-size: 12px;
          white-space: nowrap;
        }

        .tags-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 13px;
        }

        .tag-card {
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 0;
          padding: 17px;
          border: 1px solid #294b62;
          border-radius: 13px;
          background: linear-gradient(145deg, #123149, #091b2c);
          transition: border-color .2s, transform .2s;
        }

        .tag-card:hover {
          border-color: #35d5e9;
          transform: translateY(-2px);
        }

        .tag-symbol {
          display: grid;
          flex: 0 0 42px;
          width: 42px;
          height: 42px;
          place-items: center;
          border-radius: 11px;
          color: #06202c;
          background: #35d5e9;
          font-size: 25px;
          font-weight: 900;
        }

        .tag-info {
          flex: 1;
          min-width: 0;
        }

        .tag-info h2 {
          margin: 0 0 5px;
          overflow-wrap: anywhere;
          font-size: 15px;
        }

        .tag-info p {
          margin: 0;
          color: #91aabe;
          font-size: 11px;
        }

        .tag-arrow {
          color: #35d5e9;
        }

        .skeleton-card {
          pointer-events: none;
        }

        .skeleton {
          position: relative;
          overflow: hidden;
          border-radius: 7px;
          background: #1b3b50;
        }

        .skeleton::after {
          position: absolute;
          inset: 0;
          content: "";
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(91, 210, 230, 0.13),
            transparent
          );
          animation: skeleton-shimmer 1.5s ease-in-out infinite;
        }

        .skeleton-symbol {
          flex: 0 0 42px;
          width: 42px;
          height: 42px;
          border-radius: 11px;
        }

        .skeleton-info {
          display: grid;
          gap: 9px;
        }

        .skeleton-title {
          width: 75%;
          height: 13px;
        }

        .skeleton-count {
          width: 45%;
          height: 9px;
        }

        .skeleton-arrow {
          width: 12px;
          height: 12px;
          border-radius: 50%;
        }

        @keyframes skeleton-shimmer {
          100% {
            transform: translateX(100%);
          }
        }

        .state-box {
          display: grid;
          justify-items: center;
          gap: 12px;
          padding: 55px 18px;
          border: 1px dashed #31536e;
          border-radius: 15px;
          text-align: center;
          background: #0b2035;
        }

        .state-box p {
          color: #9fb5c9;
          line-height: 1.6;
        }

        .state-box button {
          padding: 10px 18px;
          border: 0;
          border-radius: 8px;
          color: #041725;
          background: #35d5e9;
          font-weight: 800;
          cursor: pointer;
        }

        .empty-icon {
          color: #35d5e9;
          font-size: 42px;
          font-weight: 900;
        }

        .error {
          color: #ffb4b4;
        }

        .tags-footer {
          margin-top: 30px;
          color: #7894aa;
          font-size: 12px;
          text-align: center;
        }

        @media (max-width: 760px) {
          .tags-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 500px) {
          .tags-page {
            padding: 35px 14px 70px;
          }

          .tags-grid {
            grid-template-columns: 1fr;
          }

          .search-panel {
            grid-template-columns: 1fr;
          }

          .result-count {
            white-space: normal;
          }
        }
      `}</style>
    </main>
  );
}
