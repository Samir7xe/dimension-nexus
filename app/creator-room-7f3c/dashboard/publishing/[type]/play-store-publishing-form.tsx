
"use client";

import { useEffect, useState, type FormEvent } from "react";
import ProductDescriptionEditor from "@/components/ProductDescriptionEditor";

type UploadedMedia = {
  id: string;
  mediaType: string;
  mimeType: string | null;
};

const MAX_ICON_SIZE = 6 * 1024 * 1024;

const INITIAL_FORM = {
  name: "",
  applicationUrl: "",
  description: "",
  publishStatus: "draft",
};

function makeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 140);
}

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());

    return (
      ["https:", "http:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "একটি অপ্রত্যাশিত সমস্যা হয়েছে।";
}

export default function PlayStorePublishingForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState("");
  const [uploadedIconId, setUploadedIconId] = useState("");
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [createdName, setCreatedName] = useState("");

  useEffect(() => {
    if (!iconFile) {
      setIconPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(iconFile);
    setIconPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [iconFile]);

  function updateField(
    field: keyof typeof INITIAL_FORM,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function chooseIcon(file: File | null) {
    setError("");
    setUploadedIconId("");

    if (!file) {
      setIconFile(null);
      return;
    }

    const supportedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
    ];

    if (!supportedTypes.includes(file.type.toLowerCase())) {
      setError(
        "শুধু JPG, PNG, WEBP, GIF অথবা AVIF Image Upload করুন।"
      );
      return;
    }

    if (file.size <= 0 || file.size > MAX_ICON_SIZE) {
      setError("App Icon-এর সর্বোচ্চ Size 6 MB হতে পারবে।");
      return;
    }

    setIconFile(file);
  }

  async function uploadIcon(): Promise<string> {
    if (!iconFile) {
      throw new Error("App Icon Upload করুন।");
    }

    if (uploadedIconId) return uploadedIconId;

    setUploadingIcon(true);

    try {
      const signResponse = await fetch("/api/admin/media", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "sign",
          fileName: iconFile.name,
          mimeType: iconFile.type,
          fileSize: iconFile.size,
        }),
      });

      const signData = await signResponse.json();

      if (!signResponse.ok || !signData.success) {
        throw new Error(
          signData.message || "Icon Upload URL তৈরি হয়নি।"
        );
      }

      const uploadUrl = new URL(signData.signedUrl);

      if (signData.storageProvider !== "r2" && signData.token) {
        uploadUrl.searchParams.set("token", signData.token);
      }

      const headers =
        signData.uploadHeaders &&
        typeof signData.uploadHeaders === "object"
          ? signData.uploadHeaders
          : { "Content-Type": iconFile.type };

      const uploadResponse = await fetch(uploadUrl.toString(), {
        method: "PUT",
        headers,
        body: iconFile,
      });

      if (!uploadResponse.ok) {
        throw new Error(
          "Storage-এ App Icon Upload ব্যর্থ হয়েছে।"
        );
      }

      const completeResponse = await fetch("/api/admin/media", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "complete",
          storageKey: signData.storageKey,
          fileName: iconFile.name,
          mimeType: iconFile.type,
          fileSize: iconFile.size,
          altText: form.name.trim(),
        }),
      });

      const completeData = await completeResponse.json();

      if (
        !completeResponse.ok ||
        !completeData.success ||
        !completeData.media?.id
      ) {
        throw new Error(
          completeData.message ||
            "App Icon Media Library-তে সংরক্ষণ হয়নি।"
        );
      }

      const media = completeData.media as UploadedMedia;

      if (
        media.mediaType !== "IMAGE" &&
        !media.mimeType?.toLowerCase().startsWith("image/")
      ) {
        throw new Error(
          "Uploaded ফাইলটি Image হিসেবে নিশ্চিত হয়নি।"
        );
      }

      setUploadedIconId(media.id);

      return media.id;
    } finally {
      setUploadingIcon(false);
    }
  }

  async function createApplication(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || uploadingIcon || created) return;

    setError("");

    const name = form.name.trim();
    const applicationUrl = form.applicationUrl.trim();

    if (!name) {
      setError("Application Name লিখুন।");
      return;
    }

    if (
      !applicationUrl ||
      !isValidHttpUrl(applicationUrl)
    ) {
      setError("সঠিক Google Play Store Application URL দিন।");
      return;
    }

    if (!iconFile && !uploadedIconId) {
      setError("App Icon Upload করুন।");
      return;
    }

    setSaving(true);

    try {
      const logoMediaId = await uploadIcon();

      const response = await fetch("/api/admin/products", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          slug: makeSlug(name),
          type: "PLAY_STORE_APP",
          description: form.description || null,
          shortDescription: null,
          publishStatus: form.publishStatus,
          status: form.publishStatus,
          categoryId: null,
          subcategoryId: null,
          displayOrder: 0,
          priority: 0,
          isFeatured: false,
          isVisible: true,
          sellingPrice: null,
          originalPrice: null,
          currency: "INR",
          logoMediaId,
          mediaIds: [],
          packageName: null,
          websiteUrl: null,
          accessUrl: null,
          customActionLabel: null,
          downloadMode: "PLAY_STORE",
          apkUrl: null,
          playStoreUrl: applicationUrl,
          comingSoonMessage: null,
          downloadConfig: {
            mode: "PLAY_STORE",
            isEnabled: true,
            apkUrl: null,
            playStoreUrl: applicationUrl,
            comingSoonMessage: null,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Play Store App Create করা যায়নি।"
        );
      }

      setCreatedName(name);
      setCreated(true);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="play-store-publishing">
      <section className="play-hero">
        <span className="play-eyebrow">
          DIMENSION NEXUS / APPLICATIONS
        </span>

        <h1>Play Store App Publishing</h1>

        <p>
          Google Play Store-এ প্রকাশিত Application-এর
          তথ্য ও নিজস্ব Details Design তৈরি করুন।
        </p>

        <div className="hero-chip">
          <span className="hero-dot" />
          GOOGLE PLAY APP WORKSPACE
        </div>
      </section>

      {!created ? (
        <form
          className="play-form"
          onSubmit={createApplication}
        >
          <section className="play-section">
            <div className="section-heading">
              <span className="section-number">01</span>

              <div>
                <span className="section-kicker">
                  APPLICATION DETAILS
                </span>

                <h2>Application Information</h2>
              </div>
            </div>

            <label className="field">
              Application Name

              <input
                value={form.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
                maxLength={120}
                placeholder="Enter application name"
                required
                disabled={saving}
              />
            </label>

            <label className="field">
              Application URL

              <input
                type="url"
                value={form.applicationUrl}
                onChange={(event) =>
                  updateField(
                    "applicationUrl",
                    event.target.value
                  )
                }
                maxLength={2000}
                placeholder="https://play.google.com/store/apps/details?id=..."
                required
                disabled={saving}
              />
            </label>
          </section>

          <section className="play-section">
            <div className="section-heading">
              <span className="section-number">02</span>

              <div>
                <span className="section-kicker">
                  APPLICATION ICON
                </span>

                <h2>App Icon Upload</h2>
              </div>
            </div>

            <div className="icon-upload-layout">
              <label className="icon-picker">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={(event) =>
                    chooseIcon(
                      event.target.files?.[0] || null
                    )
                  }
                  disabled={saving || uploadingIcon}
                />

                {iconPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={iconPreview}
                    alt="Application icon preview"
                  />
                ) : (
                  <span className="icon-placeholder">
                    <b>+</b>
                    <small>Choose Icon</small>
                  </span>
                )}
              </label>

              <div className="icon-help">
                <strong>Application Icon</strong>

                <p>
                  JPG, PNG, WEBP, GIF অথবা AVIF Image ব্যবহার করুন।
                </p>

                <p>সর্বোচ্চ ফাইল Size: 6 MB</p>

                {iconFile && (
                  <small className="selected-file">
                    {iconFile.name}
                  </small>
                )}
              </div>
            </div>
          </section>

          <section className="play-section">
            <div className="section-heading">
              <span className="section-number">03</span>

              <div>
                <span className="section-kicker">
                  CUSTOM DETAILS
                </span>

                <h2>Code Editor & Preview</h2>

                <p>
                  HTML, CSS ও JavaScript দিয়ে Application-এর
                  Details তৈরি করুন এবং Preview-তে পরিবর্তন দেখুন।
                </p>
              </div>
            </div>

            <ProductDescriptionEditor
              value={form.description}
              onChange={(value) =>
                updateField("description", value)
              }
              disabled={saving}
            />
          </section>

          <section className="play-section publish-section">
            <div className="section-heading">
              <span className="section-number">04</span>

              <div>
                <span className="section-kicker">
                  PUBLISHING CONTROL
                </span>

                <h2>Publish / Draft</h2>
              </div>
            </div>

            <div className="status-options">
              {[
                ["published", "Publish"],
                ["draft", "Draft"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={
                    form.publishStatus === value
                      ? "status-option active"
                      : "status-option"
                  }
                  aria-pressed={
                    form.publishStatus === value
                  }
                  onClick={() =>
                    updateField("publishStatus", value)
                  }
                  disabled={saving}
                >
                  <span className="status-radio" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="create-button"
            type="submit"
            disabled={saving || uploadingIcon}
          >
            {uploadingIcon
              ? "Uploading App Icon..."
              : saving
                ? "Creating Application..."
                : "Create Application"}
          </button>
        </form>
      ) : (
        <section className="created-notice" role="status">
          <span className="success-mark">✓</span>

          <div>
            <strong>
              {createdName} Created Successfully
            </strong>

            <p>
              Play Store Application সংরক্ষণ করা হয়েছে।
            </p>
          </div>
        </section>
      )}

      <style jsx>{`
        .play-store-publishing {
          width: 100%;
          min-width: 0;
          display: grid;
          gap: 18px;
          color: #eaf4ff;
        }

        .play-hero {
          position: relative;
          overflow: hidden;
          padding: 25px 22px;
          border: 1px solid rgba(57, 194, 225, 0.25);
          border-radius: 17px;
          background:
            radial-gradient(
              ellipse at 88% 0%,
              rgba(35, 191, 207, 0.2),
              transparent 48%
            ),
            linear-gradient(135deg, #102d47, #08192c 72%);
        }

        .play-eyebrow,
        .section-kicker {
          color: #58d9e8;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .play-hero h1 {
          margin: 10px 0 7px;
          color: #f2f8ff;
          font-size: clamp(23px, 5vw, 34px);
          line-height: 1.2;
          font-weight: 850;
        }

        .play-hero p {
          max-width: 620px;
          margin: 0;
          color: #a8bfd4;
          font-size: 12px;
          line-height: 1.7;
        }

        .hero-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 17px;
          padding: 7px 10px;
          border: 1px solid rgba(69, 207, 219, 0.2);
          border-radius: 30px;
          color: #9beaf0;
          background: rgba(20, 112, 130, 0.13);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .hero-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #54e5b3;
          box-shadow: 0 0 10px rgba(84, 229, 179, 0.8);
        }

        .play-form {
          display: grid;
          gap: 16px;
          min-width: 0;
        }

        .play-section {
          min-width: 0;
          padding: 19px;
          border: 1px solid rgba(87, 176, 220, 0.2);
          border-radius: 15px;
          background:
            radial-gradient(
              ellipse at top right,
              rgba(31, 145, 205, 0.07),
              transparent 48%
            ),
            rgba(8, 25, 42, 0.88);
        }

        .section-heading {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 19px;
        }

        .section-number {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          flex: 0 0 32px;
          border: 1px solid rgba(56, 216, 232, 0.24);
          border-radius: 9px;
          color: #58d9e8;
          background: rgba(56, 216, 232, 0.08);
          font-size: 11px;
          font-weight: 850;
        }

        .section-heading h2 {
          margin: 5px 0;
          color: #edf7ff;
          font-size: 17px;
          font-weight: 800;
        }

        .section-heading p {
          margin: 0;
          color: #91abc2;
          font-size: 11px;
          line-height: 1.7;
        }

        .field {
          display: grid;
          gap: 7px;
          margin-top: 15px;
          color: #dceeff;
          font-size: 12px;
          font-weight: 700;
        }

        .field input {
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 10px 12px;
          border: 1px solid #31516b;
          border-radius: 9px;
          outline: none;
          color: #edf7ff;
          background: #07182a;
          font: inherit;
          font-size: 12px;
        }

        .field input:focus {
          border-color: #38d8e8;
          box-shadow: 0 0 0 2px rgba(56, 216, 232, 0.1);
        }

        .icon-upload-layout {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .icon-picker {
          position: relative;
          display: grid;
          place-items: center;
          width: 112px;
          height: 112px;
          flex: 0 0 112px;
          overflow: hidden;
          border: 1px dashed #3b7189;
          border-radius: 22px;
          background: #07182a;
          cursor: pointer;
        }

        .icon-picker input {
          position: absolute;
          inset: 0;
          z-index: 2;
          width: 100%;
          height: 100%;
          opacity: 0;
          cursor: pointer;
        }

        .icon-picker img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .icon-placeholder {
          display: grid;
          justify-items: center;
          gap: 5px;
          color: #8eb5cb;
        }

        .icon-placeholder b {
          color: #58d9e8;
          font-size: 30px;
          font-weight: 400;
        }

        .icon-placeholder small,
        .icon-help p,
        .selected-file {
          color: #91abc2;
          font-size: 10px;
        }

        .icon-help {
          display: grid;
          gap: 7px;
        }

        .icon-help strong {
          color: #e5f4ff;
          font-size: 13px;
        }

        .icon-help p {
          margin: 0;
          line-height: 1.6;
        }

        .selected-file {
          overflow-wrap: anywhere;
          color: #58d9e8;
        }

        .status-options {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .status-option {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          min-height: 42px;
          padding: 0 14px;
          border: 1px solid #31516b;
          border-radius: 10px;
          color: #a9bfd2;
          background: #091d30;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
          transition:
            border-color 0.2s ease,
            background 0.2s ease,
            color 0.2s ease;
        }

        .status-option.active {
          border-color: #36cbdc;
          color: #e7fbff;
          background: rgba(27, 151, 173, 0.16);
        }

        .status-radio {
          width: 11px;
          height: 11px;
          border: 1px solid #63849c;
          border-radius: 50%;
          background: transparent;
        }

        .status-option.active .status-radio {
          border: 3px solid #07182a;
          background: #4ce0e8;
          box-shadow: 0 0 0 1px #4ce0e8;
        }

        .form-error {
          margin: 0;
          padding: 11px 13px;
          border: 1px solid rgba(255, 104, 104, 0.3);
          border-radius: 9px;
          color: #ffaaaa;
          background: rgba(145, 35, 35, 0.13);
          font-size: 12px;
          line-height: 1.6;
        }

        .create-button {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          min-height: 49px;
          padding: 12px 18px;
          border: 1px solid rgba(91, 239, 237, 0.35);
          border-radius: 11px;
          color: #041c2b;
          background: linear-gradient(105deg, #48dce5, #42b9e9);
          box-shadow: 0 8px 24px rgba(38, 184, 218, 0.14);
          font-size: 13px;
          font-weight: 900;
          cursor: pointer;
          transition:
            transform 0.2s ease,
            filter 0.2s ease,
            opacity 0.2s ease;
        }

        .create-button:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.08);
        }

        .create-button:disabled {
          opacity: 0.58;
          cursor: not-allowed;
        }

        .created-notice {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 20px;
          border: 1px solid rgba(70, 221, 164, 0.3);
          border-radius: 14px;
          background: rgba(20, 112, 85, 0.12);
          animation: notice-in 0.25s ease both;
        }

        .success-mark {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          border-radius: 50%;
          color: #062a20;
          background: #61e5b2;
          font-size: 21px;
          font-weight: 900;
        }

        .created-notice strong {
          display: block;
          color: #b8ffe0;
          font-size: 13px;
        }

        .created-notice p {
          margin: 5px 0 0;
          color: #9fcbb9;
          font-size: 11px;
          line-height: 1.6;
        }

        @keyframes notice-in {
          from {
            opacity: 0;
            transform: translateY(6px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 560px) {
          .play-store-publishing {
            gap: 13px;
          }

          .play-hero {
            padding: 21px 16px;
          }

          .play-section {
            padding: 15px;
          }

          .section-heading h2 {
            font-size: 15px;
          }

          .icon-upload-layout {
            align-items: flex-start;
            gap: 12px;
          }

          .icon-picker {
            width: 92px;
            height: 92px;
            flex-basis: 92px;
            border-radius: 17px;
          }

          .icon-help strong {
            font-size: 12px;
          }

          .status-option {
            flex: 1;
            justify-content: center;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .created-notice {
            animation: none;
          }

          .status-option,
          .create-button {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
