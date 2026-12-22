
"use client";

import { useEffect, useState, type FormEvent } from "react";
import ProductDescriptionEditor from "@/components/ProductDescriptionEditor";
import AdminApkManager from "@/components/AdminApkManager";

type Category = {
  id: string;
  name: string;
  scope?: "FASHION" | "APPLICATION_PRODUCT";
};

type UploadedMedia = {
  id: string;
  mediaType: string;
  mimeType: string | null;
};

const INITIAL_FORM = {
  name: "",
  slug: "",
  packageName: "",
  categoryId: "",
  description: "",
  publishStatus: "draft",
};

const MAX_IMAGE_SIZE = 6 * 1024 * 1024;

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

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "একটি অপ্রত্যাশিত সমস্যা হয়েছে।";
}

function isValidPackageName(value: string) {
  return /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(
    value.trim()
  );
}

export default function ApkPublishingForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState("");
  const [uploadedIconId, setUploadedIconId] = useState("");
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [createdName, setCreatedName] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const response = await fetch("/api/admin/products", {
          credentials: "same-origin",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Category লোড করা যায়নি।");
        }

        if (active) {
          const available = (
            Array.isArray(data.categories) ? data.categories : []
          ).filter(
            (item: Category) =>
              !item.scope || item.scope === "APPLICATION_PRODUCT"
          );

          setCategories(available);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoadingCategories(false);
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, []);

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

  function changeName(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: makeSlug(value),
    }));
  }

  function chooseIcon(file: File | null) {
    setError("");
    setUploadedIconId("");

    if (!file) {
      setIconFile(null);
      return;
    }

    if (!file.type.toLowerCase().startsWith("image/")) {
      setError("App Icon হিসেবে শুধু Image ফাইল ব্যবহার করুন।");
      return;
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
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
        throw new Error("Storage-এ App Icon Upload ব্যর্থ হয়েছে।");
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

    if (!form.name.trim()) {
      setError("Application Name লিখুন।");
      return;
    }

    if (
      !form.slug.trim() ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())
    ) {
      setError("সঠিক Slug লিখুন।");
      return;
    }

    if (!isValidPackageName(form.packageName)) {
      setError(
        "সঠিক Package Name লিখুন। উদাহরণ: com.example.app"
      );
      return;
    }

    if (!form.categoryId) {
      setError("একটি Category নির্বাচন করুন।");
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
          name: form.name.trim(),
          slug: form.slug.trim(),
          type: "ANDROID_APK",
          customType: null,
          packageName: form.packageName.trim(),
          websiteUrl: null,
          accessUrl: null,
          description: form.description || null,
          shortDescription: null,
          categoryId: form.categoryId,
          subcategoryId: null,
          publishStatus: form.publishStatus,
          status: form.publishStatus,
          displayOrder: 0,
          priority: 0,
          isFeatured: false,
          isVisible: true,
          sellingPrice: null,
          originalPrice: null,
          currency: "INR",
          logoMediaId,
          mediaIds: [],
          downloadMode: null,
          apkUrl: null,
          playStoreUrl: null,
          comingSoonMessage: null,
          downloadConfig: {
            mode: "COMING_SOON",
            isEnabled: true,
            apkUrl: null,
            playStoreUrl: null,
            comingSoonMessage:
              "Latest APK version will be available soon.",
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "APK Application Create করা যায়নি।"
        );
      }

      setCreatedName(form.name.trim());
      setCreated(true);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="apk-publishing">
      <section className="apk-hero">
        <span className="apk-eyebrow">
          DIMENSION NEXUS / APPLICATIONS
        </span>

        <h1>APK Application Publishing</h1>

        <p>
          Android Application-এর তথ্য, নিজস্ব Details Design
          এবং APK Version তৈরি ও প্রকাশ করুন।
        </p>

        <div className="hero-chip">
          <span className="hero-dot" />
          ANDROID APK WORKSPACE
        </div>
      </section>

      {!created ? (
        <form className="apk-form" onSubmit={createApplication}>
          <section className="apk-section">
            <div className="section-heading">
              <span className="section-number">01</span>

              <div>
                <span className="section-kicker">
                  APPLICATION DETAILS
                </span>

                <h2>Application Information</h2>

                <p>
                  Application-এর পরিচয় এবং Category নির্ধারণ করুন।
                </p>
              </div>
            </div>

            <div className="fields">
              <label className="field full">
                Application Name

                <input
                  value={form.name}
                  onChange={(event) =>
                    changeName(event.target.value)
                  }
                  maxLength={120}
                  placeholder="Enter application name"
                  required
                />
              </label>

              <label className="field">
                Package Name

                <input
                  value={form.packageName}
                  onChange={(event) =>
                    updateField("packageName", event.target.value)
                  }
                  maxLength={255}
                  placeholder="com.example.application"
                  required
                />

                <small>
                  Android App-এর unique package identifier.
                </small>
              </label>

              <label className="field">
                Type

                <input value="Android APK" readOnly />

                <small>
                  এই Publishing Page Android APK-এর জন্য নির্ধারিত।
                </small>
              </label>

              <label className="field full">
                Category

                <select
                  value={form.categoryId}
                  onChange={(event) =>
                    updateField("categoryId", event.target.value)
                  }
                  disabled={loadingCategories}
                  required
                >
                  <option value="">
                    {loadingCategories
                      ? "Loading categories..."
                      : "Select Category"}
                  </option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field full">
                Application Slug

                <input
                  value={form.slug}
                  onChange={(event) =>
                    updateField("slug", event.target.value)
                  }
                  maxLength={140}
                  placeholder="application-name"
                  required
                />
              </label>
            </div>
          </section>

          <section className="apk-section">
            <div className="section-heading">
              <span className="section-number">02</span>

              <div>
                <span className="section-kicker">
                  APPLICATION ICON
                </span>

                <h2>App Icon Upload</h2>

                <p>
                  Application-এর প্রধান Icon নির্বাচন করুন।
                </p>
              </div>
            </div>

            <div className="icon-upload-layout">
              <label className="icon-picker">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={(event) =>
                    chooseIcon(event.target.files?.[0] || null)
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
                  PNG, JPG, WEBP অথবা সমর্থিত Image ফাইল ব্যবহার করুন।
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

          <section className="apk-section">
            <div className="section-heading">
              <span className="section-number">03</span>

              <div>
                <span className="section-kicker">
                  CUSTOM DETAILS
                </span>

                <h2>Code Editor & Preview</h2>

                <p>
                  HTML, CSS ও JavaScript ব্যবহার করে Application-এর
                  বিস্তারিত অংশ তৈরি করুন। Editor-এর Preview-তে
                  পরিবর্তন দেখুন।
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

          <section className="apk-section publish-section">
            <div className="section-heading">
              <span className="section-number">04</span>

              <div>
                <span className="section-kicker">
                  PUBLISHING CONTROL
                </span>

                <h2>Publish / Draft</h2>

                <p>
                  Application-টি Draft হিসেবে রাখুন অথবা Publish করুন।
                </p>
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
                  aria-pressed={form.publishStatus === value}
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
            disabled={
              saving ||
              uploadingIcon ||
              loadingCategories
            }
          >
            {uploadingIcon
              ? "Uploading App Icon..."
              : saving
                ? "Creating Application..."
                : "Create Application"}
          </button>
        </form>
      ) : (
        <section className="apk-version-workspace">
          <div className="created-notice" role="status">
            <span className="success-mark">✓</span>

            <div>
              <strong>
                {createdName} Created Successfully
              </strong>

              <p>
                এখন APK File এবং Version Information যোগ করুন।
              </p>
            </div>
          </div>

          <section className="apk-section">
            <div className="section-heading">
              <span className="section-number">05</span>

              <div>
                <span className="section-kicker">
                  APK RELEASE
                </span>

                <h2>APK File & Version Manager</h2>

                <p>
                  Version Name, Version Code, Package Name এবং APK
                  File দিয়ে নতুন Version Upload করুন। সফল Upload-এর
                  পর Version History এখানেই দেখা যাবে।
                </p>
              </div>
            </div>

            <AdminApkManager />
          </section>
        </section>
      )}

      <style jsx>{`
        .apk-publishing {
          width: 100%;
          min-width: 0;
          display: grid;
          gap: 18px;
          color: #eaf4ff;
        }

        .apk-hero {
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

        .apk-hero::after {
          content: "";
          position: absolute;
          width: 190px;
          height: 190px;
          right: -80px;
          bottom: -125px;
          border: 1px solid rgba(74, 220, 220, 0.18);
          border-radius: 50%;
          box-shadow:
            0 0 0 22px rgba(74, 220, 220, 0.025),
            0 0 0 44px rgba(74, 220, 220, 0.02);
          pointer-events: none;
        }

        .apk-eyebrow,
        .section-kicker {
          color: #58d9e8;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .apk-hero h1 {
          margin: 10px 0 7px;
          color: #f2f8ff;
          font-size: clamp(23px, 5vw, 34px);
          line-height: 1.2;
          font-weight: 850;
        }

        .apk-hero p {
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

        .apk-form,
        .apk-version-workspace {
          display: grid;
          gap: 16px;
          min-width: 0;
        }

        .apk-section {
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

        .fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .field {
          display: grid;
          align-content: start;
          gap: 7px;
          min-width: 0;
          color: #dceeff;
          font-size: 12px;
          font-weight: 700;
        }

        .field.full {
          grid-column: 1 / -1;
        }

        .field input,
        .field select {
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

        .field input:focus,
        .field select:focus {
          border-color: #38d8e8;
          box-shadow: 0 0 0 2px rgba(56, 216, 232, 0.1);
        }

        .field input[readonly] {
          color: #8fb4c9;
          background: #0b2032;
        }

        .field small {
          color: #829eb5;
          font-size: 10px;
          font-weight: 500;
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
          gap: 4px;
          color: #8db5c9;
        }

        .icon-placeholder b {
          color: #53d9e8;
          font-size: 28px;
          font-weight: 400;
        }

        .icon-placeholder small {
          font-size: 10px;
        }

        .icon-help {
          min-width: 0;
        }

        .icon-help strong {
          color: #dceeff;
          font-size: 12px;
        }

        .icon-help p {
          margin: 6px 0 0;
          color: #8fa9bf;
          font-size: 10px;
          line-height: 1.6;
        }

        .selected-file {
          display: block;
          margin-top: 8px;
          color: #65e4c0;
          overflow-wrap: anywhere;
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
          min-width: 118px;
          min-height: 42px;
          padding: 9px 13px;
          border: 1px solid #31516b;
          border-radius: 9px;
          color: #a9bfd2;
          background: #0a2035;
          font-size: 12px;
          font-weight: 750;
          cursor: pointer;
        }

        .status-option.active {
          border-color: #39cddd;
          color: #9ceefa;
          background: rgba(22, 119, 145, 0.2);
        }

        .status-radio {
          width: 13px;
          height: 13px;
          border: 1px solid #66859d;
          border-radius: 50%;
        }

        .status-option.active .status-radio {
          border: 4px solid #4ad7e5;
          background: #0a2035;
        }

        .form-error {
          margin: 0;
          padding: 11px 13px;
          border: 1px solid rgba(255, 111, 132, 0.35);
          border-radius: 9px;
          color: #ffb4c0;
          background: rgba(112, 35, 52, 0.18);
          font-size: 11px;
          line-height: 1.6;
        }

        .create-button {
          min-height: 47px;
          border: 1px solid #39d2df;
          border-radius: 10px;
          color: white;
          background: linear-gradient(100deg, #087e9c, #087c72);
          font-size: 13px;
          font-weight: 850;
          cursor: pointer;
        }

        .create-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .created-notice {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border: 1px solid rgba(87, 231, 184, 0.3);
          border-radius: 12px;
          background: rgba(16, 75, 59, 0.2);
        }

        .success-mark {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          flex: 0 0 32px;
          border-radius: 50%;
          color: #a6ffdc;
          background: rgba(48, 176, 126, 0.2);
          font-weight: 900;
        }

        .created-notice strong {
          color: #b6ffe0;
          font-size: 12px;
        }

        .created-notice p {
          margin: 4px 0 0;
          color: #9bb9b0;
          font-size: 10px;
        }

        @media (max-width: 560px) {
          .apk-section {
            padding: 14px;
          }

          .fields {
            grid-template-columns: 1fr;
          }

          .field.full {
            grid-column: auto;
          }

          .icon-picker {
            width: 94px;
            height: 94px;
            flex-basis: 94px;
          }

          .section-heading h2 {
            font-size: 15px;
          }
        }
      `}</style>
    </main>
  );
}
