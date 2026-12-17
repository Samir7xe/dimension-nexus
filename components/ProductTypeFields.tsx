
"use client";

type ProductType =
  | "ANDROID_APK"
  | "PLAY_STORE_APP"
  | "WEBSITE"
  | "WEB_APP"
  | "ONLINE_TOOL"
  | "DIGITAL_PRODUCT";

type Props = {
  type: ProductType;
  websiteUrl: string;
  accessUrl: string;
  onChange: (field: "websiteUrl" | "accessUrl", value: string) => void;
  disabled?: boolean;
};

type UrlFieldConfig = {
  field: "websiteUrl" | "accessUrl";
  label: string;
  placeholder: string;
  description: string;
};

const FIELD_CONFIG: Partial<Record<ProductType, UrlFieldConfig>> = {
  WEBSITE: {
    field: "websiteUrl",
    label: "Website URL",
    placeholder: "https://example.com",
    description:
      "ব্যবহারকারী Visit Website চাপলে এই ঠিকানায় যাবে।",
  },

  WEB_APP: {
    field: "accessUrl",
    label: "Web Application URL",
    placeholder: "https://app.example.com",
    description:
      "ব্যবহারকারী Open App চাপলে এই ঠিকানায় যাবে।",
  },

  ONLINE_TOOL: {
    field: "accessUrl",
    label: "Online Tool URL",
    placeholder: "https://tool.example.com",
    description:
      "ব্যবহারকারী Online Tool খুললে এই ঠিকানায় যাবে।",
  },

  DIGITAL_PRODUCT: {
    field: "accessUrl",
    label: "Digital Product Access URL",
    placeholder: "https://example.com/product",
    description:
      "Digital Product দেখার বা ব্যবহারের ঠিকানা দিন।",
  },
};

const TYPE_NOTES: Partial<
  Record<ProductType, { title: string; description: string }>
> = {
  ANDROID_APK: {
    title: "Android APK Configuration",
    description:
      "APK Download URL এবং Coming Soon Configuration নির্ধারণ করতে নিচের Download Options অংশ ব্যবহার করুন। APK Version Management আলাদাভাবে পরিচালিত হবে।",
  },

  PLAY_STORE_APP: {
    title: "Google Play Store Configuration",
    description:
      "Google Play Store URL নির্ধারণ করতে নিচের Download Options অংশে Play Store Download Mode নির্বাচন করুন।",
  },
};

function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return true;

  try {
    const parsed = new URL(value.trim());

    return (
      (parsed.protocol === "https:" ||
        parsed.protocol === "http:") &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export default function ProductTypeFields({
  type,
  websiteUrl,
  accessUrl,
  onChange,
  disabled = false,
}: Props) {
  const config = FIELD_CONFIG[type];
  const typeNote = TYPE_NOTES[type];

  if (!config && !typeNote) return null;

  if (!config && typeNote) {
    return (
      <section className="ptf-root">
        <div className="ptf-heading">
          <span className="ptf-eyebrow">
            PRODUCT TYPE CONFIGURATION
          </span>

          <h3>{typeNote.title}</h3>

          <p>{typeNote.description}</p>
        </div>

        <style jsx>{`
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
            font-size: 11px;
            line-height: 1.7;
          }
        `}</style>
      </section>
    );
  }

  if (!config) return null;

  const value =
    config.field === "websiteUrl" ? websiteUrl : accessUrl;

  const invalid = !isValidHttpUrl(value);

  return (
    <section className="ptf-root">
      <div className="ptf-heading">
        <span className="ptf-eyebrow">
          PRODUCT TYPE CONFIGURATION
        </span>

        <h3>{config.label}</h3>

        <p>{config.description}</p>
      </div>

      <label className="ptf-label" htmlFor="product-type-url">
        {config.label}
        <span aria-hidden="true">*</span>
      </label>

      <input
        id="product-type-url"
        className={`ptf-input ${invalid ? "ptf-invalid" : ""}`}
        type="url"
        inputMode="url"
        autoComplete="url"
        value={value}
        onChange={(event) =>
          onChange(config.field, event.target.value)
        }
        placeholder={config.placeholder}
        maxLength={2000}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby="product-type-url-help"
      />

      <div
        id="product-type-url-help"
        className={invalid ? "ptf-error" : "ptf-help"}
        role={invalid ? "alert" : undefined}
      >
        {invalid
          ? "সঠিক HTTP অথবা HTTPS URL লিখুন।"
          : "HTTP অথবা HTTPS লিংক ব্যবহার করুন।"}
      </div>

      <style jsx>{`
        .ptf-root {
          display: grid;
          gap: 9px;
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
          gap: 5px;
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

        .ptf-help,
        .ptf-error {
          font-size: 10px;
          line-height: 1.6;
        }

        .ptf-help {
          color: var(--muted);
        }

        .ptf-error {
          color: #d85d70;
        }

        @media (prefers-reduced-motion: reduce) {
          .ptf-input {
            transition: none;
          }
        }
      `}</style>
    </section>
  );
}
