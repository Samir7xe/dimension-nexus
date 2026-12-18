
"use client";

type ProductType =
  | "ANDROID_APK"
  | "PLAY_STORE_APP"
  | "WEBSITE"
  | "WEB_APP"
  | "ONLINE_TOOL"
  | "DIGITAL_PRODUCT";

type DownloadMode = "" | "APK" | "PLAY_STORE" | "COMING_SOON";

type ChangeField =
  | "websiteUrl"
  | "accessUrl"
  | "downloadMode"
  | "apkUrl"
  | "playStoreUrl"
  | "comingSoonMessage";

type Props = {
  type: ProductType;
  websiteUrl: string;
  accessUrl: string;
  onChange: (field: ChangeField, value: string) => void;
  disabled?: boolean;

  // These fields are connected to Product Manager in Roadmap #13.
  downloadMode?: DownloadMode;
  apkUrl?: string;
  playStoreUrl?: string;
  comingSoonMessage?: string;
};

type UrlFieldConfig = {
  field: "websiteUrl" | "accessUrl";
  label: string;
  placeholder: string;
  description: string;
  required: boolean;
};

const FIELD_CONFIG: Partial<Record<ProductType, UrlFieldConfig>> = {
  WEBSITE: {
    field: "websiteUrl",
    label: "Website URL",
    placeholder: "https://example.com",
    description:
      "ব্যবহারকারী Visit Website চাপলে এই ঠিকানায় যাবে।",
    required: true,
  },

  WEB_APP: {
    field: "accessUrl",
    label: "Web Application URL",
    placeholder: "https://app.example.com",
    description:
      "ব্যবহারকারী Open App চাপলে এই ঠিকানায় যাবে।",
    required: true,
  },

  ONLINE_TOOL: {
    field: "accessUrl",
    label: "Online Tool URL",
    placeholder: "https://tool.example.com",
    description:
      "ব্যবহারকারী Online Tool খুললে এই ঠিকানায় যাবে।",
    required: true,
  },

  DIGITAL_PRODUCT: {
    field: "accessUrl",
    label: "Digital Product Access URL",
    placeholder: "https://example.com/product",
    description:
      "Digital Product দেখার বা ব্যবহারের ঠিকানা দিন।",
    required: true,
  },
};

function validateHttpUrl(value: string): boolean {
  if (!value.trim()) return false;

  try {
    const parsed = new URL(value.trim());

    return (
      (parsed.protocol === "https:" ||
        parsed.protocol === "http:") &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

function validatePlayStoreUrl(value: string): boolean {
  if (!validateHttpUrl(value)) return false;

  try {
    const parsed = new URL(value.trim());

    return (
      parsed.protocol === "https:" &&
      parsed.hostname.toLowerCase() === "play.google.com" &&
      parsed.pathname.startsWith("/store/apps")
    );
  } catch {
    return false;
  }
}

function FieldError({ children }: { children: string }) {
  return (
    <p className="ptf-error" role="alert">
      {children}
    </p>
  );
}

export default function ProductTypeFields({
  type,
  websiteUrl,
  accessUrl,
  onChange,
  disabled = false,
  downloadMode,
  apkUrl,
  playStoreUrl,
  comingSoonMessage,
}: Props) {
  const config = FIELD_CONFIG[type];

  const hasDownloadConfiguration =
    downloadMode !== undefined;

  const hasPlayStoreConfiguration =
    playStoreUrl !== undefined;

  const hasApkConfiguration =
    apkUrl !== undefined;

  const value =
    config?.field === "websiteUrl"
      ? websiteUrl
      : accessUrl;

  const urlValid =
    !config || validateHttpUrl(value);

  const apkMode = downloadMode === "APK";
  const comingSoonMode = downloadMode === "COMING_SOON";

  const apkUrlValid =
    !apkMode || validateHttpUrl(apkUrl || "");

  const playStoreUrlValid =
    !hasPlayStoreConfiguration ||
    validatePlayStoreUrl(playStoreUrl || "");

  if (
    type === "ANDROID_APK" &&
    hasDownloadConfiguration
  ) {
    return (
      <section className="ptf-root">
        <div className="ptf-heading">
          <span className="ptf-eyebrow">
            PRODUCT TYPE CONFIGURATION
          </span>

          <h3>Android APK Configuration</h3>

          <p>
            নিজের APK Version Manager অথবা Affiliate APK
            Download Link ব্যবহার করুন।
          </p>
        </div>

        <label className="ptf-label" htmlFor="ptf-apk-mode">
          APK Delivery Mode
          <span aria-hidden="true">*</span>
        </label>

        <select
          id="ptf-apk-mode"
          className="ptf-input"
          value={downloadMode}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              "downloadMode",
              event.target.value
            )
          }
        >
          <option value="">
            Own APK — Version Manager
          </option>

          <option value="APK">
            Affiliate APK Download URL
          </option>

          <option value="COMING_SOON">
            Coming Soon
          </option>
        </select>

        {apkMode && hasApkConfiguration && (
          <>
            <label
              className="ptf-label"
              htmlFor="ptf-apk-url"
            >
              Affiliate APK URL
              <span aria-hidden="true">*</span>
            </label>

            <input
              id="ptf-apk-url"
              className={`ptf-input ${
                apkUrlValid ? "" : "ptf-invalid"
              }`}
              type="url"
              inputMode="url"
              autoComplete="url"
              value={apkUrl || ""}
              onChange={(event) =>
                onChange("apkUrl", event.target.value)
              }
              placeholder="https://example.com/app.apk"
              maxLength={2000}
              disabled={disabled}
              aria-invalid={!apkUrlValid}
            />

            {!apkUrlValid && (
              <FieldError>
                একটি সঠিক HTTP অথবা HTTPS Affiliate APK URL দিন।
              </FieldError>
            )}

            <p className="ptf-help">
              এটি Affiliate বা External APK Download Link।
              নিজের APK File Upload করতে Own APK Version Manager
              ব্যবহার করুন।
            </p>
          </>
        )}

        {comingSoonMode && (
          <>
            <label
              className="ptf-label"
              htmlFor="ptf-coming-soon"
            >
              Coming Soon Message
            </label>

            <textarea
              id="ptf-coming-soon"
              className="ptf-input ptf-textarea"
              value={comingSoonMessage || ""}
              onChange={(event) =>
                onChange(
                  "comingSoonMessage",
                  event.target.value
                )
              }
              maxLength={500}
              rows={3}
              placeholder="APK download will be available soon."
              disabled={disabled}
            />
          </>
        )}

        {!apkMode && !comingSoonMode && (
          <div className="ptf-info">
            নিজের APK File, Version, Release Notes ও Publishing
            নিয়ন্ত্রণ করতে APK Version Manager ব্যবহার করুন।
          </div>
        )}

        <style jsx>{styles}</style>
      </section>
    );
  }

  if (
    type === "PLAY_STORE_APP" &&
    hasPlayStoreConfiguration
  ) {
    return (
      <section className="ptf-root">
        <div className="ptf-heading">
          <span className="ptf-eyebrow">
            PRODUCT TYPE CONFIGURATION
          </span>

          <h3>Google Play Store Configuration</h3>

          <p>
            এই Application-এর প্রধান Download Action
            Google Play Store-এ নিয়ে যাবে।
          </p>
        </div>

        <label
          className="ptf-label"
          htmlFor="ptf-play-store-url"
        >
          Google Play Store URL
          <span aria-hidden="true">*</span>
        </label>

        <input
          id="ptf-play-store-url"
          className={`ptf-input ${
            playStoreUrlValid ? "" : "ptf-invalid"
          }`}
          type="url"
          inputMode="url"
          autoComplete="url"
          value={playStoreUrl || ""}
          onChange={(event) =>
            onChange("playStoreUrl", event.target.value)
          }
          placeholder="https://play.google.com/store/apps/details?id=..."
          maxLength={2000}
          required
          disabled={disabled}
          aria-invalid={!playStoreUrlValid}
        />

        {!playStoreUrlValid && (
          <FieldError>
            একটি সঠিক Google Play Store Application URL দিন।
          </FieldError>
        )}

        <p className="ptf-help">
          Play Store Application-এর জন্য APK File বা
          Affiliate APK URL ব্যবহার করা যাবে না।
        </p>

        <style jsx>{styles}</style>
      </section>
    );
  }

  if (!config) {
    if (type === "ANDROID_APK") {
      return (
        <section className="ptf-root">
          <div className="ptf-heading">
            <span className="ptf-eyebrow">
              PRODUCT TYPE CONFIGURATION
            </span>

            <h3>Android APK Configuration</h3>

            <p>
              নিজের APK Version Manager অথবা Affiliate APK
              Download Configuration ব্যবহার করা হবে।
            </p>
          </div>

          <div className="ptf-info">
            APK Version Manager থেকে নিজের APK File Upload
            এবং Version Management করা যাবে।
          </div>

          <style jsx>{styles}</style>
        </section>
      );
    }

    if (type === "PLAY_STORE_APP") {
      return (
        <section className="ptf-root">
          <div className="ptf-heading">
            <span className="ptf-eyebrow">
              PRODUCT TYPE CONFIGURATION
            </span>

            <h3>Google Play Store Configuration</h3>

            <p>
              Google Play Store Application-এর জন্য
              Play Store URL প্রয়োজন।
            </p>
          </div>

          <div className="ptf-info">
            Product Manager-এর Play Store URL configuration
            ব্যবহার করা হচ্ছে।
          </div>

          <style jsx>{styles}</style>
        </section>
      );
    }

    return null;
  }

  const invalid = Boolean(value.trim()) && !urlValid;

  return (
    <section className="ptf-root">
      <div className="ptf-heading">
        <span className="ptf-eyebrow">
          PRODUCT TYPE CONFIGURATION
        </span>

        <h3>{config.label}</h3>

        <p>{config.description}</p>
      </div>

      <label
        className="ptf-label"
        htmlFor="product-type-url"
      >
        {config.label}
        {config.required && (
          <span aria-hidden="true">*</span>
        )}
      </label>

      <input
        id="product-type-url"
        className={`ptf-input ${
          invalid ? "ptf-invalid" : ""
        }`}
        type="url"
        inputMode="url"
        autoComplete="url"
        value={value}
        onChange={(event) =>
          onChange(config.field, event.target.value)
        }
        placeholder={config.placeholder}
        maxLength={2000}
        required={config.required}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby="product-type-url-help"
      />

      {invalid ? (
        <FieldError>
          সঠিক HTTP অথবা HTTPS URL লিখুন।
        </FieldError>
      ) : (
        <p
          id="product-type-url-help"
          className="ptf-help"
        >
          HTTP অথবা HTTPS লিংক ব্যবহার করুন।
        </p>
      )}

      <style jsx>{styles}</style>
    </section>
  );
}

const styles = `
  .ptf-root {
    display: grid;
    gap: 10px;
    width: 100%;
    min-width: 0;
    padding: 14px;
    box-sizing: border-box;
    border: 1px solid rgba(56, 223, 245, 0.25);
    border-radius: 12px;
    background: var(--surface);
    color: var(--text);
  }

  .ptf-heading {
    display: grid;
    gap: 6px;
    margin-bottom: 3px;
  }

  .ptf-eyebrow {
    color: var(--cyan);
    font-size: 9px;
    font-weight: 850;
    letter-spacing: 1px;
  }

  .ptf-heading h3 {
    margin: 0;
    color: var(--text);
    font-size: 13px;
    font-weight: 850;
  }

  .ptf-heading p {
    margin: 0;
    color: var(--muted);
    font-size: 10px;
    line-height: 1.7;
  }

  .ptf-label {
    display: flex;
    gap: 4px;
    color: var(--text);
    font-size: 11px;
    font-weight: 750;
  }

  .ptf-label span {
    color: #e56b7d;
  }

  .ptf-input {
    width: 100%;
    min-width: 0;
    min-height: 44px;
    padding: 10px 12px;
    box-sizing: border-box;
    border: 1px solid rgba(128, 160, 180, 0.4);
    border-radius: 9px;
    outline: none;
    background: var(--surface-strong);
    color: var(--text);
    font: inherit;
    font-size: 12px;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .ptf-input:focus {
    border-color: var(--cyan);
    box-shadow: 0 0 0 3px rgba(56, 223, 245, 0.12);
  }

  .ptf-input::placeholder {
    color: var(--muted);
    opacity: 0.8;
  }

  .ptf-input:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .ptf-input.ptf-invalid {
    border-color: #d85d70;
  }

  .ptf-textarea {
    min-height: 80px;
    resize: vertical;
  }

  .ptf-help,
  .ptf-error,
  .ptf-info {
    margin: 0;
    font-size: 10px;
    line-height: 1.7;
  }

  .ptf-help {
    color: var(--muted);
  }

  .ptf-error {
    color: #d85d70;
  }

  .ptf-info {
    padding: 11px;
    border: 1px solid rgba(56, 223, 245, 0.18);
    border-radius: 9px;
    background: rgba(56, 223, 245, 0.05);
    color: var(--muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .ptf-input {
      transition: none;
    }
  }
`;
