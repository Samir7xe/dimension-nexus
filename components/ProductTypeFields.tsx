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

const FIELD_CONFIG: Partial<
  Record<
    ProductType,
    {
      field: "websiteUrl" | "accessUrl";
      label: string;
      placeholder: string;
      description: string;
    }
  >
> = {
  WEBSITE: {
    field: "websiteUrl",
    label: "Website URL",
    placeholder: "https://example.com",
    description: "ব্যবহারকারী Visit Website চাপলে এই ঠিকানায় যাবে।",
  },
  WEB_APP: {
    field: "accessUrl",
    label: "Web Application URL",
    placeholder: "https://app.example.com",
    description: "ব্যবহারকারী Open Web App চাপলে এই ঠিকানায় যাবে।",
  },
  ONLINE_TOOL: {
    field: "accessUrl",
    label: "Online Tool URL",
    placeholder: "https://tool.example.com",
    description: "ব্যবহারকারী Open Online Tool চাপলে এই ঠিকানায় যাবে।",
  },
  DIGITAL_PRODUCT: {
    field: "accessUrl",
    label: "Digital Product Access URL",
    placeholder: "https://example.com/product",
    description: "Digital Product দেখার বা ব্যবহারের ঠিকানা দিন।",
  },
};

export default function ProductTypeFields({
  type,
  websiteUrl,
  accessUrl,
  onChange,
  disabled = false,
}: Props) {
  const config = FIELD_CONFIG[type];

  if (!config) return null;

  const value =
    config.field === "websiteUrl" ? websiteUrl : accessUrl;

  const isValidUrl = (input: string) => {
    if (!input.trim()) return true;

    try {
      const parsed = new URL(input.trim());
      return (
        parsed.protocol === "https:" ||
        parsed.protocol === "http:"
      );
    } catch {
      return false;
    }
  };

  const invalid = !isValidUrl(value);

  return (
    <section className="ptf-root">
      <div className="ptf-heading">
        <span className="ptf-eyebrow">PRODUCT TYPE CONFIGURATION</span>
        <h3>{config.label}</h3>
        <p>{config.description}</p>
      </div>

      <label className="ptf-label" htmlFor="product-type-url">
        {config.label}
        <span>*</span>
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
          border: 1px solid #29465d;
          border-radius: 11px;
          background: #091a2d;
          color: #eaf4ff;
        }

        .ptf-heading {
          display: grid;
          gap: 5px;
          margin-bottom: 3px;
        }

        .ptf-eyebrow {
          color: #69dfe0;
          font-size: 8px;
          font-weight: 850;
          letter-spacing: 1.1px;
        }

        .ptf-heading h3 {
          margin: 0;
          color: #eaf4ff;
          font-size: 12px;
          font-weight: 850;
        }

        .ptf-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.7;
        }

        .ptf-label {
          display: flex;
          gap: 4px;
          color: #c8d9eb;
          font-size: 10px;
          font-weight: 750;
        }

        .ptf-label span {
          color: #ff9ca9;
        }

        .ptf-input {
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 10px 12px;
          border: 1px solid #31506a;
          border-radius: 8px;
          outline: none;
          background: #050f1d;
          color: #eaf4ff;
          font-size: 11px;
          box-sizing: border-box;
        }

        .ptf-input:focus {
          border-color: #61d9dc;
          box-shadow: 0 0 0 2px #61d9dc18;
        }

        .ptf-input::placeholder {
          color: #647f99;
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
          font-size: 9px;
          line-height: 1.6;
        }

        .ptf-help {
          color: #829bb4;
        }

        .ptf-error {
          color: #ffadb8;
        }
      `}</style>
    </section>
  );
      }
