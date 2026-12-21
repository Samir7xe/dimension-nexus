
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
};

type Media = {
  id: string;
  name: string;
  fileName: string;
  mediaType: string;
  mimeType: string | null;
};

type ColorImage = {
  mediaId: string;
  colorName: string;
  displayOrder: number;
};

export default function FashionColorGalleryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [items, setItems] = useState<ColorImage[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success"
  );
  const [search, setSearch] = useState("");

  // The color-images API also identifies Fashion products by this slug.
  const fashionProducts = useMemo(
    () =>
      products.filter(
        (product) => product.category?.slug?.toLowerCase() === "fashion"
      ),
    [products]
  );

  const filteredMedia = useMemo(() => {
    const query = search.trim().toLowerCase();

    return media.filter((item) => {
      const isImage =
        item.mediaType === "IMAGE" ||
        item.mimeType?.startsWith("image/");

      return (
        isImage &&
        (!query ||
          `${item.name} ${item.fileName}`.toLowerCase().includes(query))
      );
    });
  }, [media, search]);

  const selected = fashionProducts.find(
    (product) => product.id === selectedProduct
  );

  const loadPreviews = useCallback(async (ids: string[]) => {
    const uniqueIds = [...new Set(ids)].filter(Boolean);

    if (uniqueIds.length === 0) return;

    // The media preview API accepts up to 100 IDs per request.
    for (let start = 0; start < uniqueIds.length; start += 100) {
      const mediaIds = uniqueIds.slice(start, start + 100);

      try {
        const response = await fetch("/api/admin/media", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "preview",
            mediaIds,
          }),
          cache: "no-store",
        });

        const data = await response.json();

        if (response.ok && data.success && data.previewUrls) {
          setPreviews((current) => ({
            ...current,
            ...data.previewUrls,
          }));
        }
      } catch (error) {
        console.error("Fashion color image preview failed:", error);
      }
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/products", {
        credentials: "same-origin",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !Array.isArray(data.products)) {
        throw new Error(data.message || "Product list load করা যায়নি।");
      }

      setProducts(data.products);
      setMedia(Array.isArray(data.media) ? data.media : []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Data load ব্যর্থ হয়েছে।"
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // Load Media Library previews as soon as its records are available.
  useEffect(() => {
    if (media.length > 0) {
      void loadPreviews(media.map((item) => item.id));
    }
  }, [media, loadPreviews]);

  const loadColorImages = useCallback(
    async (productId: string) => {
      if (!productId) {
        setItems([]);
        return;
      }

      setLoading(true);
      setMessage("");

      try {
        const response = await fetch(
          `/api/admin/fashion/products/${encodeURIComponent(
            productId
          )}/color-images`,
          {
            credentials: "same-origin",
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Color Gallery load করা যায়নি।");
        }

        const nextItems: ColorImage[] = (
          Array.isArray(data.colorImages) ? data.colorImages : []
        ).map(
          (
            item: {
              mediaId: string;
              colorName: string;
              displayOrder: number;
            },
            index: number
          ) => ({
            mediaId: item.mediaId,
            colorName: item.colorName,
            displayOrder: index,
          })
        );

        setItems(nextItems);
        await loadPreviews(nextItems.map((item) => item.mediaId));
      } catch (error) {
        setItems([]);
        setMessage(
          error instanceof Error
            ? error.message
            : "Color Gallery load ব্যর্থ।"
        );
        setMessageType("error");
      } finally {
        setLoading(false);
      }
    },
    [loadPreviews]
  );

  useEffect(() => {
    void loadColorImages(selectedProduct);
  }, [selectedProduct, loadColorImages]);

  function addImage(mediaId: string) {
    if (items.some((item) => item.mediaId === mediaId)) return;

    if (items.length >= 30) {
      setMessage("সর্বোচ্চ ৩০টি Color Image রাখা যাবে।");
      setMessageType("error");
      return;
    }

    const mediaItem = media.find((item) => item.id === mediaId);

    setItems((current) => [
      ...current,
      {
        mediaId,
        colorName: mediaItem?.name || "New Color",
        displayOrder: current.length,
      },
    ]);

    setMessage("");
  }

  function updateColorName(mediaId: string, colorName: string) {
    setItems((current) =>
      current.map((item) =>
        item.mediaId === mediaId ? { ...item, colorName } : item
      )
    );
  }

  function removeImage(mediaId: string) {
    setItems((current) =>
      current
        .filter((item) => item.mediaId !== mediaId)
        .map((item, index) => ({
          ...item,
          displayOrder: index,
        }))
    );
  }

  function moveImage(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= items.length) return;

    setItems((current) => {
      const next = [...current];

      [next[index], next[nextIndex]] = [
        next[nextIndex],
        next[index],
      ];

      return next.map((item, order) => ({
        ...item,
        displayOrder: order,
      }));
    });
  }

  async function saveGallery() {
    if (!selectedProduct) {
      setMessage("প্রথমে একটি Fashion Product নির্বাচন করুন।");
      setMessageType("error");
      return;
    }

    if (items.some((item) => !item.colorName.trim())) {
      setMessage("প্রতিটি Image-এর Color Name দিতে হবে।");
      setMessageType("error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/fashion/products/${encodeURIComponent(
          selectedProduct
        )}/color-images`,
        {
          method: "PUT",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            colorImages: items.map((item, index) => ({
              mediaId: item.mediaId,
              colorName: item.colorName.trim(),
              displayOrder: index,
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Color Gallery Save করা যায়নি।");
      }

      setMessage("Color Gallery সফলভাবে Save হয়েছে।");
      setMessageType("success");

      await loadColorImages(selectedProduct);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Save ব্যর্থ হয়েছে।"
      );
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  if (loading && products.length === 0) {
    return (
      <main className="cg-page">
        <div className="cg-loading">Loading Fashion Manager...</div>
        <style jsx>{styles}</style>
      </main>
    );
  }

  return (
    <main className="cg-page">
      <header className="cg-header">
        <div>
          <span className="cg-eyebrow">DIMENSION NEXUS / FASHION</span>
          <h1>Color Gallery Manager</h1>
          <p>
            প্রতিটি Fashion Product-এর Color ও Variation Image সাজিয়ে
            রাখুন।
          </p>
        </div>

        <a href="/creator-room-7f3c/information/fashion">
          Back to Fashion
        </a>
      </header>

      {message && (
        <div className={`cg-message ${messageType}`} role="status">
          {message}
        </div>
      )}

      <section className="cg-panel">
        <label className="cg-label">
          Select Fashion Product

          <select
            value={selectedProduct}
            onChange={(event) => setSelectedProduct(event.target.value)}
            disabled={loading || saving}
          >
            <option value="">Choose a Fashion Product</option>

            {fashionProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>

        {fashionProducts.length === 0 && !loading && (
          <p className="cg-muted">
            Fashion Category-তে কোনো Product পাওয়া যায়নি।
          </p>
        )}

        {selected && (
          <div className="cg-selected">
            <strong>{selected.name}</strong>
            <span>/{selected.slug}</span>
          </div>
        )}
      </section>

      {selectedProduct && (
        <>
          <section className="cg-panel">
            <div className="cg-section-heading">
              <div>
                <span className="cg-eyebrow">PRODUCT VARIATIONS</span>
                <h2>Selected Color Images</h2>
                <p>{items.length} / 30 images</p>
              </div>

              <button
                type="button"
                className="cg-save"
                onClick={() => void saveGallery()}
                disabled={saving || loading}
              >
                {saving ? "Saving..." : "Save Color Gallery"}
              </button>
            </div>

            {loading ? (
              <p className="cg-muted">Loading Color Gallery...</p>
            ) : items.length === 0 ? (
              <div className="cg-empty">
                এখনো কোনো Color Image যোগ করা হয়নি।
                নিচের Media Library থেকে Image নির্বাচন করুন।
              </div>
            ) : (
              <div className="cg-selected-grid">
                {items.map((item, index) => (
                  <article className="cg-card" key={item.mediaId}>
                    {previews[item.mediaId] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previews[item.mediaId]}
                        alt={item.colorName}
                      />
                    ) : (
                      <div className="cg-image-placeholder">
                        Preview unavailable
                      </div>
                    )}

                    <label className="cg-label">
                      Color Name

                      <input
                        value={item.colorName}
                        maxLength={80}
                        onChange={(event) =>
                          updateColorName(item.mediaId, event.target.value)
                        }
                        placeholder="e.g. Black"
                      />
                    </label>

                    <div className="cg-actions">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0 || saving}
                        aria-label="Move image up"
                      >
                        ↑
                      </button>

                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === items.length - 1 || saving}
                        aria-label="Move image down"
                      >
                        ↓
                      </button>

                      <button
                        type="button"
                        className="cg-remove"
                        onClick={() => removeImage(item.mediaId)}
                        disabled={saving}
                      >
                        Remove
                      </button>
                    </div>

                    <small>Order: {index + 1}</small>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="cg-panel">
            <div className="cg-section-heading">
              <div>
                <span className="cg-eyebrow">MEDIA LIBRARY</span>
                <h2>Add Color Images</h2>
                <p>শুধু Image Format নির্বাচন করা যাবে।</p>
              </div>
            </div>

            <label className="cg-label">
              Search Media

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search image name..."
              />
            </label>

            {filteredMedia.length === 0 ? (
              <div className="cg-empty">
                কোনো Image পাওয়া যায়নি। আগে Admin Media Library-তে
                Image Upload করুন।
              </div>
            ) : (
              <div className="cg-media-grid">
                {filteredMedia.map((item) => {
                  const added = items.some(
                    (entry) => entry.mediaId === item.id
                  );

                  return (
                    <article className="cg-media-card" key={item.id}>
                      {previews[item.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previews[item.id]}
                          alt={item.name}
                          loading="lazy"
                        />
                      ) : (
                        <div className="cg-image-placeholder">
                          Preview
                        </div>
                      )}

                      <strong title={item.name}>{item.name}</strong>

                      <button
                        type="button"
                        onClick={() => addImage(item.id)}
                        disabled={
                          added || items.length >= 30 || saving
                        }
                      >
                        {added ? "Added" : "Add Image"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <div className="cg-bottom-save">
            <button
              type="button"
              className="cg-save"
              onClick={() => void saveGallery()}
              disabled={saving || loading}
            >
              {saving ? "Saving..." : "Save Color Gallery"}
            </button>
          </div>
        </>
      )}

      <style jsx>{styles}</style>
    </main>
  );
}

const styles = `
  .cg-page {
    max-width: 1100px;
    margin: 0 auto;
    padding: 24px 16px 100px;
    color: #eaf4ff;
    min-height: 100vh;
  }

  .cg-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 22px;
  }

  .cg-eyebrow {
    display: block;
    color: #70dfdf;
    font-size: 9px;
    font-weight: 850;
    letter-spacing: 1.4px;
  }

  .cg-header h1 {
    margin: 8px 0;
    font-size: 25px;
    font-weight: 900;
  }

  .cg-header p,
  .cg-section-heading p {
    margin: 0;
    color: #91a8c2;
    font-size: 11px;
    line-height: 1.8;
  }

  .cg-header a {
    padding: 10px 13px;
    border: 1px solid #36536e;
    border-radius: 9px;
    color: #8cecff;
    text-decoration: none;
    font-size: 10px;
    font-weight: 800;
  }

  .cg-panel {
    display: grid;
    gap: 16px;
    margin: 16px 0;
    padding: 17px;
    border: 1px solid #29445d;
    border-radius: 15px;
    background: linear-gradient(145deg, #102239, #0b192b);
  }

  .cg-label {
    display: grid;
    gap: 7px;
    color: #b7c8dc;
    font-size: 10px;
    font-weight: 800;
  }

  .cg-label input,
  .cg-label select {
    width: 100%;
    box-sizing: border-box;
    padding: 12px;
    border: 1px solid #304a63;
    border-radius: 9px;
    background: #081629;
    color: #edf5ff;
    font: inherit;
    font-size: 12px;
    min-width: 0;
  }

  .cg-selected {
    display: grid;
    gap: 5px;
    padding: 12px;
    border: 1px solid #286176;
    border-radius: 10px;
    background: #103247;
  }

  .cg-selected strong {
    font-size: 12px;
  }

  .cg-selected span,
  .cg-muted {
    color: #91a8c2;
    font-size: 10px;
  }

  .cg-message {
    margin: 0 0 15px;
    padding: 12px;
    border-radius: 10px;
    font-size: 11px;
    line-height: 1.7;
  }

  .cg-message.success {
    border: 1px solid #286b61;
    background: #102e30;
    color: #8ce8d7;
  }

  .cg-message.error {
    border: 1px solid #87434c;
    background: #321c2a;
    color: #ffbdc5;
  }

  .cg-section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
  }

  .cg-section-heading h2 {
    margin: 5px 0;
    font-size: 16px;
  }

  .cg-save {
    padding: 11px 16px;
    border: 0;
    border-radius: 9px;
    background: linear-gradient(110deg, #70e8dc, #75a8ff);
    color: #061526;
    font-size: 10px;
    font-weight: 900;
    cursor: pointer;
  }

  .cg-save:disabled {
    opacity: 0.5;
    cursor: wait;
  }

  .cg-empty {
    padding: 22px;
    border: 1px dashed #36516c;
    border-radius: 10px;
    color: #91a8c2;
    font-size: 11px;
    text-align: center;
    line-height: 1.8;
  }

  .cg-selected-grid,
  .cg-media-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .cg-card,
  .cg-media-card {
    display: grid;
    align-content: start;
    gap: 9px;
    min-width: 0;
    padding: 10px;
    border: 1px solid #29445d;
    border-radius: 11px;
    background: #0a1b2d;
  }

  .cg-card img,
  .cg-media-card img,
  .cg-image-placeholder {
    width: 100%;
    height: 135px;
    object-fit: contain;
    border-radius: 8px;
    background: #071526;
  }

  .cg-image-placeholder {
    display: grid;
    place-items: center;
    color: #819bb2;
    font-size: 9px;
  }

  .cg-card small {
    color: #8fa8c0;
    font-size: 9px;
  }

  .cg-actions {
    display: flex;
    gap: 6px;
  }

  .cg-actions button,
  .cg-media-card button {
    flex: 1;
    padding: 8px 5px;
    border: 1px solid #36536e;
    border-radius: 7px;
    background: #142a40;
    color: #c7e7f4;
    font-size: 9px;
    font-weight: 800;
    cursor: pointer;
  }

  .cg-actions button:disabled,
  .cg-media-card button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .cg-actions .cg-remove {
    border-color: #78404c;
    background: #351b29;
    color: #ffb2bb;
  }

  .cg-media-card strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #c8dbea;
    font-size: 10px;
  }

  .cg-bottom-save {
    display: flex;
    justify-content: flex-end;
    padding: 8px 0;
  }

  .cg-loading {
    padding: 40px;
    text-align: center;
    color: #91a8c2;
    font-size: 12px;
  }

  @media (max-width: 650px) {
    .cg-selected-grid,
    .cg-media-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .cg-page {
      padding: 18px 12px 90px;
    }

    .cg-panel {
      padding: 13px;
    }
  }

  @media (max-width: 380px) {
    .cg-selected-grid,
    .cg-media-grid {
      grid-template-columns: 1fr;
    }

    .cg-card img,
    .cg-media-card img,
    .cg-image-placeholder {
      height: 190px;
    }
  }
`;
