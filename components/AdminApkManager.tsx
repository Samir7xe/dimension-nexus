
"use client";

import { useCallback, useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  type: string;
  packageName?: string | null;
};

type ApkVersion = {
  id: string;
  versionName: string;
  versionCode: number;
  packageName: string;
  fileName: string;
  fileSize: string | null;
  releaseNotes: string | null;
  status: string;
  isLatest: boolean;
  forceUpdate: boolean;
  minSupportedVersionCode: number | null;
  publishedAt: string | null;
  downloadUrl: string | null;
  downloadCount: number;
};

type ApiResult = {
  success?: boolean;
  message?: string;
  products?: Product[];
  versions?: ApkVersion[];
};

export default function AdminApkManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [versions, setVersions] = useState<ApkVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [versionName, setVersionName] = useState("");
  const [versionCode, setVersionCode] = useState("");
  const [packageName, setPackageName] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [minimumVersion, setMinimumVersion] = useState("");
  const [forceUpdate, setForceUpdate] = useState(false);
  const [status, setStatus] = useState("draft");
  const [file, setFile] = useState<File | null>(null);

  const selectedProduct =
    products.find((item) => item.id === productId) ?? null;

  const loadProducts = useCallback(async () => {
    const response = await fetch("/api/admin/products", {
      cache: "no-store",
    });

    const data = (await response.json()) as ApiResult;

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Products load করা যায়নি।");
    }

    const apkProducts = (data.products ?? []).filter(
      (item) => item.type === "ANDROID_APK"
    );

    setProducts(apkProducts);

    if (apkProducts.length > 0) {
      setProductId((current) =>
        apkProducts.some((item) => item.id === current)
          ? current
          : apkProducts[0].id
      );
    } else {
      setProductId("");
    }
  }, []);

  const loadVersions = useCallback(async (id: string) => {
    if (!id) {
      setVersions([]);
      return;
    }

    const response = await fetch(
      `/api/admin/products/${encodeURIComponent(id)}/versions`,
      { cache: "no-store" }
    );

    const data = (await response.json()) as ApiResult;

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Version History load করা যায়নি।");
    }

    setVersions(data.versions ?? []);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const response = await fetch("/api/admin/products", {
          cache: "no-store",
        });

        const data = (await response.json()) as ApiResult;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Products load করা যায়নি।");
        }

        if (!active) return;

        const apkProducts = (data.products ?? []).filter(
          (item) => item.type === "ANDROID_APK"
        );

        setProducts(apkProducts);

        if (apkProducts.length > 0) {
          setProductId(apkProducts[0].id);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Loading failed."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!productId) {
      setVersions([]);
      return;
    }

    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/admin/products/${encodeURIComponent(productId)}/versions`,
          { cache: "no-store" }
        );

        const data = (await response.json()) as ApiResult;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Version History load failed.");
        }

        if (active) setVersions(data.versions ?? []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Version load failed."
          );
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    if (selectedProduct?.packageName) {
      setPackageName(selectedProduct.packageName);
    }
  }, [selectedProduct]);

  async function refresh() {
    await loadVersions(productId);
  }

  async function uploadVersion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!productId || !file) {
      setError("Product এবং APK File নির্বাচন করুন।");
      return;
    }

    const form = new FormData();

    form.set("productId", productId);
    form.set("versionName", versionName);
    form.set("versionCode", versionCode);
    form.set("packageName", packageName);
    form.set("releaseNotes", releaseNotes);
    form.set("minSupportedVersionCode", minimumVersion);
    form.set("forceUpdate", String(forceUpdate));
    form.set("status", status);
    form.set("file", file);

    setBusy(true);

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/versions`,
        {
          method: "POST",
          body: form,
        }
      );

      const data = (await response.json()) as ApiResult;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "APK Upload failed.");
      }

      setMessage(data.message || "APK Version saved.");
      setVersionName("");
      setVersionCode("");
      setReleaseNotes("");
      setMinimumVersion("");
      setForceUpdate(false);
      setStatus("draft");
      setFile(null);

      const input = document.getElementById(
        "apk-file-input"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function updateVersion(
    versionId: string,
    changes: Record<string, unknown>
  ) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/versions`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            versionId,
            ...changes,
          }),
        }
      );

      const data = (await response.json()) as ApiResult;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Version update failed.");
      }

      setMessage(data.message || "Version updated.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteVersion(versionId: string) {
    if (!window.confirm("এই Version Delete করতে চান?")) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/versions`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ versionId }),
        }
      );

      const data = (await response.json()) as ApiResult;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Delete failed.");
      }

      setMessage(data.message || "Version deleted.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  function formatSize(value: string | null) {
    if (!value) return "Unavailable";

    const bytes = Number(value);

    if (!Number.isFinite(bytes) || bytes <= 0) return "Unavailable";

    const units = ["Bytes", "KB", "MB", "GB"];
    let size = bytes;
    let index = 0;

    while (size >= 1024 && index < units.length - 1) {
      size /= 1024;
      index++;
    }

    return `${size.toFixed(2)} ${units[index]}`;
  }

  if (loading) {
    return <p className="apk-loading">Loading APK Manager...</p>;
  }

  return (
    <section className="apk-manager">
      <div className="apk-panel">
        <div className="apk-heading">
          <span>APPLICATION RELEASE CONTROL</span>
          <h2>APK Version Manager</h2>
          <p>Upload, publish and maintain Android application versions.</p>
        </div>

        {error && <p className="apk-error" role="alert">{error}</p>}
        {message && <p className="apk-success" role="status">{message}</p>}

        {products.length === 0 ? (
          <div className="apk-empty">
            কোনো Android APK Product পাওয়া যায়নি। আগে Product Management থেকে একটি Android APK Product তৈরি করুন।
          </div>
        ) : (
          <>
            <label htmlFor="apk-product">Select Android App</label>
            <select
              id="apk-product"
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              disabled={busy}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>

            <form className="apk-form" onSubmit={uploadVersion}>
              <h3>Upload New Version</h3>

              <label htmlFor="apk-version-name">Version Name</label>
              <input
                id="apk-version-name"
                value={versionName}
                onChange={(event) => setVersionName(event.target.value)}
                placeholder="1.0.1"
                maxLength={50}
                required
              />

              <label htmlFor="apk-version-code">Version Code</label>
              <input
                id="apk-version-code"
                type="number"
                min="1"
                step="1"
                value={versionCode}
                onChange={(event) => setVersionCode(event.target.value)}
                placeholder="2"
                required
              />

              <label htmlFor="apk-package-name">Package Name</label>
              <input
                id="apk-package-name"
                value={packageName}
                onChange={(event) => setPackageName(event.target.value)}
                placeholder="com.example.application"
                maxLength={255}
                required
              />

              <label htmlFor="apk-file-input">APK File (Maximum 200 MB)</label>
              <input
                id="apk-file-input"
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                onChange={(event) =>
                  setFile(event.target.files?.[0] ?? null)
                }
                required
              />

              {file && (
                <p className="apk-file-info">
                  {file.name} · {formatSize(String(file.size))}
                </p>
              )}

              <label htmlFor="apk-minimum-version">
                Minimum Supported Version Code (optional)
              </label>
              <input
                id="apk-minimum-version"
                type="number"
                min="1"
                step="1"
                value={minimumVersion}
                onChange={(event) => setMinimumVersion(event.target.value)}
                placeholder="Optional"
              />

              <label htmlFor="apk-release-notes">Release Notes</label>
              <textarea
                id="apk-release-notes"
                rows={5}
                maxLength={10000}
                value={releaseNotes}
                onChange={(event) => setReleaseNotes(event.target.value)}
                placeholder="What's new in this version?"
              />

              <label className="apk-check">
                <input
                  type="checkbox"
                  checked={forceUpdate}
                  onChange={(event) => setForceUpdate(event.target.checked)}
                />
                Enable Force Update
              </label>

              <label htmlFor="apk-publish-status">Publishing Status</label>
              <select
                id="apk-publish-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="draft">Save as Draft</option>
                <option value="published">Publish Version</option>
              </select>

              <button type="submit" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : status === "published"
                    ? "Upload & Publish"
                    : "Upload as Draft"}
              </button>
            </form>

            <div className="apk-history">
              <div className="apk-history-heading">
                <div>
                  <h3>Version History</h3>
                  <p>{versions.length} saved version(s)</p>
                </div>
                <button type="button" onClick={refresh} disabled={busy}>
                  Refresh
                </button>
              </div>

              {versions.length === 0 ? (
                <p className="apk-empty">এখনও কোনো APK Version আপলোড করা হয়নি।</p>
              ) : (
                versions.map((version) => (
                  <article className="apk-version" key={version.id}>
                    <div className="apk-version-top">
                      <div>
                        <strong>v{version.versionName}</strong>
                        <span>Code: {version.versionCode}</span>
                      </div>

                      <div className="apk-badges">
                        {version.isLatest && <span className="latest">LATEST</span>}
                        <span className={version.status === "published" ? "published" : "draft"}>
                          {version.status.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <p>{version.fileName} · {formatSize(version.fileSize)}</p>

                    {version.releaseNotes && (
                      <p className="apk-notes">{version.releaseNotes}</p>
                    )}

                    <p>
                      Downloads: {version.downloadCount}
                      {version.forceUpdate ? " · Force Update Enabled" : ""}
                    </p>

                    {version.downloadUrl && (
                      <a href={version.downloadUrl} target="_blank" rel="noopener noreferrer">
                        Download / Preview APK
                      </a>
                    )}

                    <div className="apk-version-actions">
                      {version.status !== "published" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            updateVersion(version.id, { status: "published", isLatest: true })
                          }
                        >
                          Publish & Set Latest
                        </button>
                      )}

                      {version.status === "published" && !version.isLatest && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            updateVersion(version.id, { isLatest: true })
                          }
                        >
                          Set as Latest
                        </button>
                      )}

                      {version.status === "published" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            updateVersion(version.id, { status: "archived" })
                          }
                        >
                          Archive
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          updateVersion(version.id, {
                            forceUpdate: !version.forceUpdate,
                          })
                        }
                      >
                        {version.forceUpdate ? "Disable Force Update" : "Enable Force Update"}
                      </button>

                      {(version.status === "draft" || version.status === "archived") && (
                        <button
                          type="button"
                          className="apk-delete"
                          disabled={busy}
                          onClick={() => deleteVersion(version.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </>
        )}
      </div>

      <style jsx>{`
        .apk-manager { color: #eaf4ff; }
        .apk-panel { display: grid; gap: 15px; padding: 18px; border: 1px solid #29445d; border-radius: 17px; background: #0b1729; }
        .apk-heading span { color: #22d3ee; font-size: 9px; font-weight: 800; letter-spacing: 1.5px; }
        .apk-heading h2 { margin: 7px 0; font-size: 23px; }
        .apk-heading p, .apk-history-heading p { color: #91a8c2; font-size: 12px; line-height: 1.6; }
        .apk-manager label { color: #bcd0e3; font-size: 12px; font-weight: 700; }
        .apk-manager input:not([type="checkbox"]), .apk-manager select, .apk-manager textarea { width: 100%; min-height: 43px; padding: 11px; border: 1px solid #34516b; border-radius: 9px; outline: none; background: #071426; color: #eaf4ff; font: inherit; font-size: 13px; }
        .apk-manager input:focus, .apk-manager select:focus, .apk-manager textarea:focus { border-color: #22d3ee; }
        .apk-form { display: grid; gap: 11px; padding: 17px; border: 1px solid #29445d; border-radius: 13px; background: #0d1d32; }
        .apk-form h3, .apk-history h3 { margin: 0; font-size: 17px; }
        .apk-check { display: flex; align-items: center; gap: 9px; }
        .apk-check input { accent-color: #22d3ee; width: 17px; height: 17px; }
        .apk-form button, .apk-version-actions button, .apk-history-heading button { min-height: 38px; padding: 9px 13px; border: 1px solid #23758a; border-radius: 8px; background: #123c50; color: #a8f2f5; font: inherit; font-size: 11px; font-weight: 800; cursor: pointer; }
        .apk-manager button:disabled { opacity: .55; cursor: not-allowed; }
        .apk-file-info { color: #8fe2c3; font-size: 11px; overflow-wrap: anywhere; }
        .apk-history { display: grid; gap: 13px; }
        .apk-history-heading, .apk-version-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
        .apk-version { display: grid; gap: 9px; padding: 15px; border: 1px solid #29445d; border-radius: 12px; background: #0d1d32; overflow-wrap: anywhere; }
        .apk-version-top strong { font-size: 16px; }
        .apk-version-top > div:first-child { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .apk-version-top span, .apk-version p { color: #9db2c9; font-size: 11px; }
        .apk-badges, .apk-version-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
        .apk-badges span { padding: 5px 8px; border: 1px solid #34516b; border-radius: 20px; font-size: 9px; font-weight: 800; }
        .apk-badges .latest { color: #071426; background: #22d3ee; border-color: #22d3ee; }
        .apk-badges .published { color: #8fe2c3; border-color: #27785e; }
        .apk-badges .draft { color: #f0c36c; border-color: #8b6930; }
        .apk-version-actions .apk-delete { color: #ff9da5; border-color: #8b3b4a; background: #3b1c2a; }
        .apk-version a { color: #5edbdc; font-size: 12px; overflow-wrap: anywhere; }
        .apk-error { color: #ff9da5; font-size: 12px; }
        .apk-success { color: #8fe2c3; font-size: 12px; }
        .apk-empty, .apk-loading { padding: 15px; color: #9db2c9; font-size: 12px; line-height: 1.7; }
        @media (max-width: 600px) {
          .apk-panel { padding: 13px; }
          .apk-form { padding: 13px; }
          .apk-heading h2 { font-size: 20px; }
        }
      `}</style>
    </section>
  );
}
