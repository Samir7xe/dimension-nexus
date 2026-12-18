
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
  key?: string;
  uploadId?: string;
  partSize?: number;
  partCount?: number;
  url?: string;
};

type UploadedPart = {
  partNumber: number;
  etag: string;
};

type ActiveUpload = {
  productId: string;
  xhr: XMLHttpRequest | null;
  key: string | null;
  uploadId: string | null;
  cancelled: boolean;
};

const MAX_APK_SIZE = 300 * 1024 * 1024;
const APK_CONTENT_TYPE =
  "application/vnd.android.package-archive";

function formatSize(value: string | number | null) {
  if (value === null) return "Unavailable";

  const bytes = Number(value);

  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unavailable";
  }

  const units = ["Bytes", "KB", "MB", "GB"];
  let size = bytes;
  let index = 0;

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }

  return `${size.toFixed(2)} ${units[index]}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "একটি অপ্রত্যাশিত সমস্যা হয়েছে।";
}

function isPositiveInteger(value: string) {
  if (!/^\d+$/.test(value.trim())) return false;

  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0;
}

function isValidPackageName(value: string) {
  return /^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/.test(
    value.trim()
  );
}

async function readApiResponse(
  response: Response
): Promise<ApiResult> {
  try {
    return (await response.json()) as ApiResult;
  } catch {
    throw new Error(
      "Server থেকে সঠিক Response পাওয়া যায়নি।"
    );
  }
}

async function postUploadAction(
  productId: string,
  body: Record<string, unknown>
): Promise<ApiResult> {
  const response = await fetch(
    `/api/admin/products/${encodeURIComponent(productId)}/versions/upload`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify(body),
    }
  );

  const data = await readApiResponse(response);

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "APK Upload API request failed."
    );
  }

  return data;
}

function uploadPart(
  url: string,
  blob: Blob,
  onProgress: (loaded: number) => void,
  setActiveXhr: (xhr: XMLHttpRequest | null) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    setActiveXhr(xhr);

    xhr.open("PUT", url);
    xhr.setRequestHeader(
      "Content-Type",
      APK_CONTENT_TYPE
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded);
      }
    };

    xhr.onload = () => {
      setActiveXhr(null);

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(
          new Error(
            `R2 Upload failed. HTTP Status: ${xhr.status}`
          )
        );
        return;
      }

      const etag = xhr.getResponseHeader("ETag");

      if (!etag) {
        reject(
          new Error(
            "R2 Response-এ ETag পাওয়া যায়নি। Bucket CORS-এর ExposeHeaders-এ ETag যোগ করুন।"
          )
        );
        return;
      }

      resolve(etag);
    };

    xhr.onerror = () => {
      setActiveXhr(null);

      reject(
        new Error(
          "R2-এর সঙ্গে সংযোগ করা যায়নি। Network অথবা CORS পরীক্ষা করুন।"
        )
      );
    };

    xhr.onabort = () => {
      setActiveXhr(null);
      reject(new Error("UPLOAD_CANCELLED"));
    };

    xhr.ontimeout = () => {
      setActiveXhr(null);
      reject(
        new Error("Upload connection timed out.")
      );
    };

    xhr.timeout = 0;
    xhr.send(blob);
  });
}

export default function AdminApkManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [versions, setVersions] = useState<ApkVersion[]>([]);

  const [loading, setLoading] = useState(true);
  const [versionsLoading, setVersionsLoading] =
    useState(false);

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("");

  const [versionName, setVersionName] = useState("");
  const [versionCode, setVersionCode] = useState("");
  const [packageName, setPackageName] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [minimumVersion, setMinimumVersion] = useState("");
  const [forceUpdate, setForceUpdate] = useState(false);
  const [status, setStatus] = useState("draft");
  const [file, setFile] = useState<File | null>(null);

  const activeUploadRef = useRef<ActiveUpload | null>(
    null
  );

  const selectedProduct =
    products.find((item) => item.id === productId) ??
    null;

  const loadProducts = useCallback(async () => {
    const response = await fetch(
      "/api/admin/products",
      {
        cache: "no-store",
      }
    );

    const data = await readApiResponse(response);

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Products load করা যায়নি।"
      );
    }

    const apkProducts = (data.products ?? []).filter(
      (item) => item.type === "ANDROID_APK"
    );

    setProducts(apkProducts);

    setProductId((current) => {
      if (
        current &&
        apkProducts.some((item) => item.id === current)
      ) {
        return current;
      }

      return apkProducts[0]?.id || "";
    });
  }, []);

  const loadVersions = useCallback(
    async (id: string) => {
      if (!id) {
        setVersions([]);
        return;
      }

      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(id)}/versions`,
        {
          cache: "no-store",
        }
      );

      const data = await readApiResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Version History load করা যায়নি।"
        );
      }

      setVersions(data.versions ?? []);
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const response = await fetch(
          "/api/admin/products",
          {
            cache: "no-store",
          }
        );

        const data = await readApiResponse(response);

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Products load করা যায়নি।"
          );
        }

        if (!active) return;

        const apkProducts = (data.products ?? []).filter(
          (item) => item.type === "ANDROID_APK"
        );

        setProducts(apkProducts);
        setProductId(apkProducts[0]?.id || "");
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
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
    if (!selectedProduct) {
      setPackageName("");
      return;
    }

    setPackageName(selectedProduct.packageName || "");
  }, [selectedProduct]);

  useEffect(() => {
    if (!productId) {
      setVersions([]);
      setVersionsLoading(false);
      return;
    }

    let active = true;

    async function load() {
      setVersionsLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/admin/products/${encodeURIComponent(productId)}/versions`,
          {
            cache: "no-store",
          }
        );

        const data = await readApiResponse(response);

        if (!response.ok || !data.success) {
          throw new Error(
            data.message ||
              "Version History load করা যায়নি।"
          );
        }

        if (active) {
          setVersions(data.versions ?? []);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setVersionsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    return () => {
      const active = activeUploadRef.current;

      if (active) {
        active.cancelled = true;
        active.xhr?.abort();
      }
    };
  }, []);

  async function refresh() {
    if (!productId) return;

    setVersionsLoading(true);

    try {
      await loadVersions(productId);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setVersionsLoading(false);
    }
  }

  async function abortRemoteUpload(
    active: ActiveUpload
  ) {
    if (!active.key || !active.uploadId) return;

    try {
      await postUploadAction(active.productId, {
        action: "abort",
        key: active.key,
        uploadId: active.uploadId,
      });
    } catch (err) {
      console.error(
        "Could not abort R2 multipart upload:",
        err
      );
    }
  }

  function cancelUpload() {
    const active = activeUploadRef.current;

    if (!active || !uploading || active.cancelled) {
      return;
    }

    active.cancelled = true;
    setUploadStatus("Upload বাতিল করা হচ্ছে...");
    active.xhr?.abort();
  }

  async function uploadVersion(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy || uploading) return;

    setError("");
    setMessage("");
    setUploadProgress(0);
    setUploadStatus("");

    if (!productId || !file) {
      setError("Product এবং APK File নির্বাচন করুন।");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".apk")) {
      setError("শুধুমাত্র .apk ফাইল নির্বাচন করুন।");
      return;
    }

    if (file.size <= 0 || file.size > MAX_APK_SIZE) {
      setError(
        "APK File-এর Size ৩০০ MB-এর মধ্যে হতে হবে।"
      );
      return;
    }

    const normalizedVersionName = versionName.trim();
    const normalizedPackageName = packageName.trim();

    if (!normalizedVersionName) {
      setError("Version Name লিখুন।");
      return;
    }

    if (!isPositiveInteger(versionCode)) {
      setError(
        "Version Code অবশ্যই শূন্যের চেয়ে বড় পূর্ণসংখ্যা হতে হবে।"
      );
      return;
    }

    if (!isValidPackageName(normalizedPackageName)) {
      setError(
        "সঠিক Android Package Name লিখুন। উদাহরণ: com.example.app"
      );
      return;
    }

    if (
      minimumVersion.trim() &&
      !isPositiveInteger(minimumVersion)
    ) {
      setError(
        "Minimum Supported Version Code সঠিক পূর্ণসংখ্যা হতে হবে।"
      );
      return;
    }

    if (
      minimumVersion.trim() &&
      Number(minimumVersion) > Number(versionCode)
    ) {
      setError(
        "Minimum Supported Version Code বর্তমান Version Code-এর চেয়ে বেশি হতে পারবে না।"
      );
      return;
    }

    if (status !== "draft" && status !== "published") {
      setError("সঠিক Publishing Status নির্বাচন করুন।");
      return;
    }

    const currentUpload: ActiveUpload = {
      productId,
      xhr: null,
      key: null,
      uploadId: null,
      cancelled: false,
    };

    activeUploadRef.current = currentUpload;

    setBusy(true);
    setUploading(true);
    setUploadStatus("Upload প্রস্তুত করা হচ্ছে...");

    let completedOnServer = false;

    try {
      const metadata = {
        versionName: normalizedVersionName,
        versionCode: Number(versionCode),
        packageName: normalizedPackageName,
        fileName: file.name,
        fileSize: file.size,
        releaseNotes: releaseNotes.trim(),
        minSupportedVersionCode: minimumVersion
          ? Number(minimumVersion)
          : null,
        forceUpdate,
        status,
      };

      const initiated = await postUploadAction(
        currentUpload.productId,
        {
          action: "initiate",
          ...metadata,
        }
      );

      if (currentUpload.cancelled) {
        throw new Error("UPLOAD_CANCELLED");
      }

      if (
        !initiated.key ||
        !initiated.uploadId ||
        !initiated.partSize ||
        !initiated.partCount
      ) {
        throw new Error(
          "Server থেকে Multipart Upload তথ্য পাওয়া যায়নি।"
        );
      }

      currentUpload.key = initiated.key;
      currentUpload.uploadId = initiated.uploadId;

      const partSize = initiated.partSize;
      const partCount = initiated.partCount;

      if (
        !Number.isSafeInteger(partSize) ||
        partSize <= 0 ||
        !Number.isSafeInteger(partCount) ||
        partCount !== Math.ceil(file.size / partSize) ||
        partCount < 1 ||
        partCount > 10000
      ) {
        throw new Error(
          "Server-এর Multipart Upload Configuration সঠিক নয়।"
        );
      }

      const uploadedParts: UploadedPart[] = [];
      let completedBytes = 0;

      for (
        let partNumber = 1;
        partNumber <= partCount;
        partNumber++
      ) {
        if (currentUpload.cancelled) {
          throw new Error("UPLOAD_CANCELLED");
        }

        const start = (partNumber - 1) * partSize;
        const end = Math.min(start + partSize, file.size);
        const chunk = file.slice(start, end);

        setUploadStatus(
          `Part ${partNumber}/${partCount} Upload হচ্ছে...`
        );

        const signed = await postUploadAction(
          currentUpload.productId,
          {
            action: "sign-part",
            key: currentUpload.key,
            uploadId: currentUpload.uploadId,
            partNumber,
            fileSize: file.size,
          }
        );

        if (currentUpload.cancelled) {
          throw new Error("UPLOAD_CANCELLED");
        }

        if (!signed.url) {
          throw new Error(
            `Part ${partNumber}-এর Upload URL পাওয়া যায়নি।`
          );
        }

        const etag = await uploadPart(
          signed.url,
          chunk,
          (partLoaded) => {
            const totalLoaded = Math.min(
              completedBytes + partLoaded,
              file.size
            );

            setUploadProgress(
              Math.min(
                99,
                Math.floor(
                  (totalLoaded / file.size) * 100
                )
              )
            );
          },
          (xhr) => {
            currentUpload.xhr = xhr;
          }
        );

        currentUpload.xhr = null;

        if (currentUpload.cancelled) {
          throw new Error("UPLOAD_CANCELLED");
        }

        uploadedParts.push({
          partNumber,
          etag,
        });

        completedBytes += chunk.size;

        setUploadProgress(
          Math.min(
            99,
            Math.floor(
              (completedBytes / file.size) * 100
            )
          )
        );
      }

      if (currentUpload.cancelled) {
        throw new Error("UPLOAD_CANCELLED");
      }

      setUploadStatus(
        "R2 Upload যাচাই ও সম্পন্ন করা হচ্ছে..."
      );

      const completed = await postUploadAction(
        currentUpload.productId,
        {
          action: "complete",
          key: currentUpload.key,
          uploadId: currentUpload.uploadId,
          parts: uploadedParts,
          ...metadata,
        }
      );

      completedOnServer = true;

      setUploadProgress(100);
      setUploadStatus("Upload সফল হয়েছে।");

      setMessage(
        completed.message ||
          "APK Version successfully uploaded."
      );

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

      await loadVersions(currentUpload.productId);
    } catch (err) {
      const wasCancelled =
        currentUpload.cancelled ||
        (err instanceof Error &&
          err.message === "UPLOAD_CANCELLED");

      if (!completedOnServer) {
        await abortRemoteUpload(currentUpload);
      }

      if (wasCancelled) {
        setUploadStatus("Upload বাতিল করা হয়েছে।");
        setMessage("APK Upload বাতিল হয়েছে।");
      } else {
        setUploadStatus("");
        setError(getErrorMessage(err));
      }
    } finally {
      currentUpload.xhr = null;

      if (activeUploadRef.current === currentUpload) {
        activeUploadRef.current = null;
      }

      setUploading(false);
      setBusy(false);
    }
  }

  async function updateVersion(
    versionId: string,
    changes: Record<string, unknown>
  ) {
    if (busy || !productId) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/versions`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            versionId,
            ...changes,
          }),
        }
      );

      const data = await readApiResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Version update failed."
        );
      }

      setMessage(
        data.message || "Version updated successfully."
      );

      await loadVersions(productId);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function deleteVersion(versionId: string) {
    if (busy || !productId) return;

    const confirmed = window.confirm(
      "এই APK Version Delete করতে চান?"
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/versions`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            versionId,
          }),
        }
      );

      const data = await readApiResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Version delete failed."
        );
      }

      setMessage(
        data.message || "Version deleted successfully."
      );

      await loadVersions(productId);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <p className="apk-loading" role="status">
        APK Manager load হচ্ছে...
      </p>
    );
  }

  return (
    <section className="apk-manager">
      <div className="apk-panel">
        <div className="apk-heading">
          <span>APPLICATION RELEASE CONTROL</span>
          <h2>APK Version Manager</h2>
          <p>
            Upload, publish and maintain Android application
            versions.
          </p>
        </div>

        {error && (
          <p className="apk-error" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className="apk-success" role="status">
            {message}
          </p>
        )}

        {products.length === 0 ? (
          <div className="apk-empty">
            কোনো Android APK Product পাওয়া যায়নি।
            আগে Product Management থেকে একটি Android APK
            Product তৈরি করুন।
          </div>
        ) : (
          <>
            <label htmlFor="apk-product">
              Select Android App
            </label>

            <select
              id="apk-product"
              value={productId}
              onChange={(event) => {
                setProductId(event.target.value);
                setError("");
                setMessage("");
              }}
              disabled={busy}
            >
              {products.map((product) => (
                <option
                  key={product.id}
                  value={product.id}
                >
                  {product.name}
                </option>
              ))}
            </select>

            <form
              className="apk-form"
              onSubmit={uploadVersion}
            >
              <h3>Upload New Version</h3>

              <label htmlFor="apk-version-name">
                Version Name
              </label>

              <input
                id="apk-version-name"
                value={versionName}
                onChange={(event) =>
                  setVersionName(event.target.value)
                }
                placeholder="1.0.1"
                maxLength={50}
                required
                disabled={busy}
              />

              <label htmlFor="apk-version-code">
                Version Code
              </label>

              <input
                id="apk-version-code"
                type="number"
                min="1"
                step="1"
                value={versionCode}
                onChange={(event) =>
                  setVersionCode(event.target.value)
                }
                placeholder="2"
                required
                disabled={busy}
              />

              <label htmlFor="apk-package-name">
                Package Name
              </label>

              <input
                id="apk-package-name"
                value={packageName}
                onChange={(event) =>
                  setPackageName(event.target.value)
                }
                placeholder="com.example.application"
                maxLength={255}
                required
                disabled={busy}
              />

              <small className="apk-help">
                Product-এর Package Name আগে থেকে নির্ধারিত
                থাকলে সেটির সঙ্গে মিলতে হবে।
              </small>

              <label htmlFor="apk-file-input">
                APK File (Maximum 300 MB)
              </label>

              <input
                id="apk-file-input"
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                onChange={(event) => {
                  const selected =
                    event.target.files?.[0] ?? null;

                  setFile(selected);
                  setError("");

                  if (
                    selected &&
                    selected.size > MAX_APK_SIZE
                  ) {
                    setError(
                      "APK File ৩০০ MB-এর বেশি হতে পারবে না।"
                    );

                    setFile(null);
                    event.target.value = "";
                  }
                }}
                required
                disabled={busy}
              />

              {file && (
                <p className="apk-file-info">
                  {file.name} · {formatSize(file.size)}
                </p>
              )}

              <label htmlFor="apk-minimum-version">
                Minimum Supported Version Code
                (Optional)
              </label>

              <input
                id="apk-minimum-version"
                type="number"
                min="1"
                step="1"
                value={minimumVersion}
                onChange={(event) =>
                  setMinimumVersion(event.target.value)
                }
                placeholder="Optional"
                disabled={busy}
              />

              <label htmlFor="apk-release-notes">
                Release Notes
              </label>

              <textarea
                id="apk-release-notes"
                rows={5}
                maxLength={10000}
                value={releaseNotes}
                onChange={(event) =>
                  setReleaseNotes(event.target.value)
                }
                placeholder="What's new in this version?"
                disabled={busy}
              />

              <label className="apk-check">
                <input
                  type="checkbox"
                  checked={forceUpdate}
                  onChange={(event) =>
                    setForceUpdate(event.target.checked)
                  }
                  disabled={busy}
                />
                Enable Force Update
              </label>

              <label htmlFor="apk-publish-status">
                Publishing Status
              </label>

              <select
                id="apk-publish-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value)
                }
                disabled={busy}
              >
                <option value="draft">
                  Save as Draft
                </option>

                <option value="published">
                  Publish Version
                </option>
              </select>

              {uploading && (
                <div className="apk-progress">
                  <div className="apk-progress-heading">
                    <strong>{uploadStatus}</strong>
                    <span>{uploadProgress}%</span>
                  </div>

                  <div
                    className="apk-progress-track"
                    role="progressbar"
                    aria-label="APK upload progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={uploadProgress}
                  >
                    <div
                      className="apk-progress-fill"
                      style={{
                        width: `${uploadProgress}%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    className="apk-cancel"
                    onClick={cancelUpload}
                    disabled={!uploading}
                  >
                    Cancel Upload
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !file}
              >
                {uploading
                  ? "Uploading..."
                  : busy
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
                  <p>
                    {versions.length} saved version(s)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={refresh}
                  disabled={busy || versionsLoading}
                >
                  {versionsLoading
                    ? "Loading..."
                    : "Refresh"}
                </button>
              </div>

              {versionsLoading && versions.length === 0 ? (
                <p className="apk-empty" role="status">
                  Version History load হচ্ছে...
                </p>
              ) : versions.length === 0 ? (
                <p className="apk-empty">
                  এখনও কোনো APK Version আপলোড করা হয়নি।
                </p>
              ) : (
                versions.map((version) => (
                  <article
                    className="apk-version"
                    key={version.id}
                  >
                    <div className="apk-version-top">
                      <div>
                        <strong>
                          v{version.versionName}
                        </strong>

                        <span>
                          Code: {version.versionCode}
                        </span>
                      </div>

                      <div className="apk-badges">
                        {version.isLatest && (
                          <span className="latest">
                            LATEST
                          </span>
                        )}

                        <span
                          className={
                            version.status === "published"
                              ? "published"
                              : version.status === "archived"
                                ? "archived"
                                : "draft"
                          }
                        >
                          {version.status.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <p>
                      {version.fileName} ·{" "}
                      {formatSize(version.fileSize)}
                    </p>

                    <p className="apk-package">
                      Package: {version.packageName}
                    </p>

                    {version.minSupportedVersionCode !==
                      null && (
                      <p>
                        Minimum Supported Version:{" "}
                        {version.minSupportedVersionCode}
                      </p>
                    )}

                    {version.publishedAt && (
                      <p>
                        Published:{" "}
                        {new Date(
                          version.publishedAt
                        ).toLocaleString()}
                      </p>
                    )}

                    {version.releaseNotes && (
                      <p className="apk-notes">
                        {version.releaseNotes}
                      </p>
                    )}

                    <p>
                      Downloads: {version.downloadCount}
                      {version.forceUpdate
                        ? " · Force Update Enabled"
                        : ""}
                    </p>

                    {version.downloadUrl && (
                      <a
                        href={version.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Download / Preview APK
                      </a>
                    )}

                    <div className="apk-version-actions">
                      {version.status !== "published" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            updateVersion(version.id, {
                              status: "published",
                              isLatest: true,
                            })
                          }
                        >
                          Publish & Set Latest
                        </button>
                      )}

                      {version.status === "published" &&
                        !version.isLatest && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              updateVersion(version.id, {
                                isLatest: true,
                              })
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
                            updateVersion(version.id, {
                              status: "archived",
                            })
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
                        {version.forceUpdate
                          ? "Disable Force Update"
                          : "Enable Force Update"}
                      </button>

                      {(version.status === "draft" ||
                        version.status === "archived") && (
                        <button
                          type="button"
                          className="apk-delete"
                          disabled={busy}
                          onClick={() =>
                            deleteVersion(version.id)
                          }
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
        .apk-manager {
          min-width: 0;
          color: #eaf4ff;
        }

        .apk-panel {
          display: grid;
          gap: 15px;
          min-width: 0;
          padding: 18px;
          border: 1px solid #29445d;
          border-radius: 17px;
          background: #0b1729;
        }

        .apk-heading span {
          color: #22d3ee;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .apk-heading h2 {
          margin: 7px 0;
          font-size: 23px;
        }

        .apk-heading p,
        .apk-history-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.6;
        }

        .apk-manager label {
          color: #bcd0e3;
          font-size: 12px;
          font-weight: 700;
        }

        .apk-manager input:not([type="checkbox"]),
        .apk-manager select,
        .apk-manager textarea {
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 11px;
          box-sizing: border-box;
          border: 1px solid #34516b;
          border-radius: 9px;
          outline: none;
          background: #071426;
          color: #eaf4ff;
          font: inherit;
          font-size: 13px;
        }

        .apk-manager input:focus,
        .apk-manager select:focus,
        .apk-manager textarea:focus {
          border-color: #22d3ee;
          box-shadow: 0 0 0 2px rgba(34, 211, 238, 0.1);
        }

        .apk-manager input:disabled,
        .apk-manager select:disabled,
        .apk-manager textarea:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .apk-form {
          display: grid;
          gap: 11px;
          min-width: 0;
          padding: 17px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #0d1d32;
        }

        .apk-form h3,
        .apk-history h3 {
          margin: 0;
          font-size: 17px;
        }

        .apk-help {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .apk-check {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .apk-check input {
          width: 17px;
          height: 17px;
          accent-color: #22d3ee;
        }

        .apk-form button,
        .apk-version-actions button,
        .apk-history-heading button {
          min-height: 38px;
          padding: 9px 13px;
          border: 1px solid #23758a;
          border-radius: 8px;
          background: #123c50;
          color: #a8f2f5;
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .apk-manager button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .apk-file-info {
          margin: 0;
          color: #8fe2c3;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .apk-progress {
          display: grid;
          gap: 10px;
          padding: 13px;
          border: 1px solid #28536a;
          border-radius: 10px;
          background: #08192b;
        }

        .apk-progress-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .apk-progress-heading strong {
          color: #bcd0e3;
          font-size: 11px;
        }

        .apk-progress-heading span {
          color: #22d3ee;
          font-size: 13px;
          font-weight: 800;
        }

        .apk-progress-track {
          height: 9px;
          overflow: hidden;
          border-radius: 20px;
          background: #1a3046;
        }

        .apk-progress-fill {
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(
            90deg,
            #087fa4,
            #22d3ee,
            #32d399
          );
          transition: width 150ms linear;
        }

        .apk-form .apk-cancel {
          border-color: #8b3b4a;
          background: #3b1c2a;
          color: #ffb2ba;
        }

        .apk-history {
          display: grid;
          gap: 13px;
          min-width: 0;
        }

        .apk-history-heading,
        .apk-version-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .apk-version {
          display: grid;
          gap: 9px;
          min-width: 0;
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0d1d32;
          overflow-wrap: anywhere;
        }

        .apk-version-top strong {
          font-size: 16px;
        }

        .apk-version-top > div:first-child {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .apk-version-top span,
        .apk-version p {
          margin: 0;
          color: #9db2c9;
          font-size: 11px;
          line-height: 1.7;
        }

        .apk-version .apk-notes {
          white-space: pre-wrap;
        }

        .apk-badges,
        .apk-version-actions {
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
        }

        .apk-badges span {
          padding: 5px 8px;
          border: 1px solid #34516b;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
        }

        .apk-badges .latest {
          border-color: #22d3ee;
          background: #22d3ee;
          color: #071426;
        }

        .apk-badges .published {
          border-color: #27785e;
          color: #8fe2c3;
        }

        .apk-badges .draft {
          border-color: #8b6930;
          color: #f0c36c;
        }

        .apk-badges .archived {
          border-color: #64748b;
          color: #cbd5e1;
        }

        .apk-version-actions .apk-delete {
          border-color: #8b3b4a;
          background: #3b1c2a;
          color: #ff9da5;
        }

        .apk-version a {
          color: #5edbdc;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .apk-error {
          margin: 0;
          color: #ff9da5;
          font-size: 12px;
          line-height: 1.7;
        }

        .apk-success {
          margin: 0;
          color: #8fe2c3;
          font-size: 12px;
          line-height: 1.7;
        }

        .apk-empty,
        .apk-loading {
          padding: 15px;
          color: #9db2c9;
          font-size: 12px;
          line-height: 1.7;
        }

        @media (max-width: 600px) {
          .apk-panel {
            padding: 13px;
          }

          .apk-form {
            padding: 13px;
          }

          .apk-heading h2 {
            font-size: 20px;
          }

          .apk-version-actions button {
            flex: 1 1 auto;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .apk-progress-fill {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
