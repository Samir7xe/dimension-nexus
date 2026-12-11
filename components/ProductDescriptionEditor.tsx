"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type EditorTab = "html" | "css" | "javascript";

type DescriptionDocument = {
  format: "dimension-nexus-description-v1";
  html: string;
  css: string;
  javascript: string;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const FORMAT = "dimension-nexus-description-v1";

const EMPTY_DOCUMENT: DescriptionDocument = {
  format: FORMAT,
  html: "",
  css: "",
  javascript: "",
};

function readDocument(value: string): DescriptionDocument {
  if (!value) return { ...EMPTY_DOCUMENT };

  try {
    const parsed = JSON.parse(value);

    if (parsed?.format === FORMAT) {
      return {
        format: FORMAT,
        html: typeof parsed.html === "string" ? parsed.html : "",
        css: typeof parsed.css === "string" ? parsed.css : "",
        javascript:
          typeof parsed.javascript === "string"
            ? parsed.javascript
            : "",
      };
    }
  } catch {
    // Existing plain-text descriptions are supported below.
  }

  return {
    ...EMPTY_DOCUMENT,
    html: value,
  };
}

function validateDocument(document: DescriptionDocument) {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (/<\s*script\b/i.test(document.html)) {
    errors.push(
      "HTML অংশে script tag ব্যবহার করবেন না। JavaScript আলাদা JavaScript tab-এ লিখুন।"
    );
  }

  if (/\son[a-z]+\s*=/i.test(document.html)) {
    errors.push(
      "HTML-এর মধ্যে inline event handler পাওয়া গেছে। Event logic JavaScript tab-এ লিখুন।"
    );
  }

  if (/javascript\s*:/i.test(document.html)) {
    errors.push(
      "HTML-এ javascript: URL ব্যবহার করা যাবে না।"
    );
  }

  if (/@import\b/i.test(document.css)) {
    errors.push(
      "CSS @import আপাতত অনুমোদিত নয়। প্রয়োজনীয় CSS সরাসরি CSS tab-এ লিখুন।"
    );
  }

  const cssStack: string[] = [];

  for (const character of document.css) {
    if (character === "{") cssStack.push(character);
    if (character === "}") {
      if (cssStack.length === 0) {
        errors.push("CSS-এ অতিরিক্ত closing brace } পাওয়া গেছে।");
        break;
      }

      cssStack.pop();
    }
  }

  if (cssStack.length > 0) {
    errors.push("CSS-এর একটি বা একাধিক opening brace { বন্ধ করা হয়নি।");
  }

  if (document.javascript.trim()) {
    try {
      // This parses JavaScript syntax only. It does not execute the code.
      new Function(document.javascript);
    } catch (error) {
      errors.push(
        `JavaScript Syntax Error: ${
          error instanceof Error ? error.message : "Invalid JavaScript"
        }`
      );
    }
  }

  if (!document.html.trim()) {
    warnings.push("HTML অংশটি এখনো খালি আছে।");
  }

  return { errors, warnings };
}

function escapeForInlineScript(value: string) {
  return value.replace(/<\/script/gi, "<\\/script");
}

export default function ProductDescriptionEditor({
  value,
  onChange,
  disabled = false,
}: Props) {
  const [tab, setTab] = useState<EditorTab>("html");
  const [showPreview, setShowPreview] = useState(true);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const [document, setDocument] = useState<DescriptionDocument>(
    () => readDocument(value)
  );

  useEffect(() => {
    setDocument(readDocument(value));
  }, [value]);

  const validation = useMemo(
    () => validateDocument(document),
    [document]
  );

  const hasErrors =
    validation.errors.length > 0 || runtimeErrors.length > 0;

  function updateDocument(
    key: "html" | "css" | "javascript",
    nextValue: string
  ) {
    const nextDocument = {
      ...document,
      [key]: nextValue,
    };

    setDocument(nextDocument);
    setRuntimeErrors([]);
    onChange(JSON.stringify(nextDocument));
  }

  const previewDocument = useMemo(() => {
    const safeJavaScript = escapeForInlineScript(
      document.javascript
    );

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy"
content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data: https:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-src 'none';">
<style>
* { box-sizing: border-box; }
body { margin: 0; padding: 16px; font-family: Arial, sans-serif; }
${document.css}
</style>
</head>
<body>
${document.html}
<script>
(function () {
  function reportError(message) {
    try {
      window.parent.postMessage({
        type: "DN_DESCRIPTION_PREVIEW_ERROR",
        message: String(message)
      }, "*");
    } catch (_) {}
  }

  window.addEventListener("error", function (event) {
    reportError(event.message || "Preview runtime error");
  });

  window.addEventListener("unhandledrejection", function (event) {
    reportError(
      event.reason && event.reason.message
        ? event.reason.message
        : "Unhandled Promise rejection"
    );
  });

  try {
    ${safeJavaScript}
  } catch (error) {
    reportError(error && error.message ? error.message : error);
  }
})();
</script>
</body>
</html>`;
  }, [document]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (
        !frameRef.current ||
        event.source !== frameRef.current.contentWindow
      ) {
        return;
      }

      if (
        event.data?.type === "DN_DESCRIPTION_PREVIEW_ERROR"
      ) {
        setRuntimeErrors((current) => {
          const message = String(event.data.message || "Runtime error");

          if (current.includes(message)) return current;

          return [...current, message].slice(0, 8);
        });
      }
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  useEffect(() => {
    setRuntimeErrors([]);
  }, [document.html, document.css, document.javascript]);

  const activeCode =
    tab === "html"
      ? document.html
      : tab === "css"
        ? document.css
        : document.javascript;

  const placeholder =
    tab === "html"
      ? "<section class=\"welcome\">\n  <h1>Hello World</h1>\n  <p>Write your product description here.</p>\n</section>"
      : tab === "css"
        ? ".welcome {\n  padding: 24px;\n  border-radius: 12px;\n  background: #eafaff;\n  color: #123;\n}\n"
        : 'document.querySelector(".welcome")?.addEventListener("click", () => {\n  console.log("Welcome clicked");\n});';

  return (
    <div className="pde-root">
      <div className="pde-heading">
        <div>
          <span className="pde-eyebrow">DESCRIPTION WORKSPACE</span>
          <h3>Code & Text Editor</h3>
          <p>
            সাধারণ লেখা, HTML, CSS এবং JavaScript দিয়ে
            Product Description তৈরি করুন।
          </p>
        </div>

        <span className="pde-version">EDITOR V1</span>
      </div>

      <div className="pde-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "html"}
          className={tab === "html" ? "active" : ""}
          onClick={() => setTab("html")}
          disabled={disabled}
        >
          HTML + Text
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "css"}
          className={tab === "css" ? "active" : ""}
          onClick={() => setTab("css")}
          disabled={disabled}
        >
          CSS
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "javascript"}
          className={tab === "javascript" ? "active" : ""}
          onClick={() => setTab("javascript")}
          disabled={disabled}
        >
          JavaScript
        </button>
      </div>

      <div className="pde-editor-label">
        <strong>
          {tab === "html"
            ? "HTML & Normal Text"
            : tab === "css"
              ? "CSS Styles"
              : "JavaScript Code"}
        </strong>

        <span>
          {activeCode.length.toLocaleString()} characters
        </span>
      </div>

      <textarea
        className="pde-code"
        value={activeCode}
        onChange={(event) =>
          updateDocument(tab, event.target.value)
        }
        placeholder={placeholder}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        disabled={disabled}
        maxLength={20000}
        aria-label={`${tab} editor`}
      />

      <div className="pde-editor-help">
        {tab === "html" &&
          "এখানে সাধারণ লেখা এবং HTML markup লিখুন। JavaScript code আলাদা tab-এ লিখুন।"}

        {tab === "css" &&
          "এখানে HTML-এর design, color, spacing, layout এবং responsive CSS লিখুন।"}

        {tab === "javascript" &&
          "এখানে Description-এর interactive feature-এর JavaScript লিখুন।"}
      </div>

      <div className="pde-validation">
        <div className="pde-validation-heading">
          <strong>Code Diagnostics</strong>
          <span className={hasErrors ? "error" : "valid"}>
            {hasErrors ? "Errors detected" : "No detected errors"}
          </span>
        </div>

        {validation.errors.length > 0 && (
          <div className="pde-error-list">
            {validation.errors.map((error, index) => (
              <div key={`syntax-${index}`}>
                <span>ERROR</span>
                {error}
              </div>
            ))}
          </div>
        )}

        {runtimeErrors.length > 0 && (
          <div className="pde-error-list">
            {runtimeErrors.map((error, index) => (
              <div key={`runtime-${index}`}>
                <span>PREVIEW</span>
                {error}
              </div>
            ))}
          </div>
        )}

        {validation.warnings.map((warning, index) => (
          <div className="pde-warning" key={index}>
            {warning}
          </div>
        ))}

        {!hasErrors && (
          <p className="pde-clean">
            বর্তমান পরীক্ষায় কোনো Syntax Error পাওয়া যায়নি।
            Preview-তে Runtime Error হলে এখানে দেখানো হবে।
          </p>
        )}
      </div>

      <div className="pde-preview-heading">
        <div>
          <strong>Live Preview</strong>
          <small>আপনার Description এখানে কেমন দেখাবে তা পরীক্ষা করুন।</small>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((current) => !current)}
        >
          {showPreview ? "Hide Preview" : "Show Preview"}
        </button>
      </div>

      {showPreview && (
        <div className="pde-preview-frame">
          <iframe
            ref={frameRef}
            title="Product description live preview"
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            srcDoc={previewDocument}
          />
        </div>
      )}

      <div className="pde-security-note">
        <strong>Isolated Preview</strong>
        <p>
          Preview আলাদা Sandbox-এ চলে। এই Description-এর
          JavaScript মূল Dimension Nexus Admin Panel বা
          ওয়েবসাইটের নিয়ন্ত্রণ পাবে না। Preview-তে network
          request, form submission এবং বাইরের frame বন্ধ রাখা হয়েছে।
        </p>
      </div>

      <style jsx>{`
        .pde-root {
          display: grid;
          gap: 13px;
          width: 100%;
          min-width: 0;
          padding: 15px;
          border: 1px solid #29465d;
          border-radius: 13px;
          background: #091a2d;
          color: #eaf4ff;
        }

        .pde-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .pde-eyebrow {
          color: #69dfe0;
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.2px;
        }

        .pde-heading h3 {
          margin: 5px 0;
          font-size: 15px;
          font-weight: 850;
        }

        .pde-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.7;
        }

        .pde-version {
          flex-shrink: 0;
          padding: 6px 8px;
          border: 1px solid #31546b;
          border-radius: 7px;
          color: #8cecff;
          font-size: 8px;
          font-weight: 850;
        }

        .pde-tabs {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 6px;
          padding: 5px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #071426;
        }

        .pde-tabs button {
          min-width: 0;
          min-height: 38px;
          padding: 7px 4px;
          border: 1px solid transparent;
          border-radius: 7px;
          background: transparent;
          color: #91a8c2;
          font-size: 10px;
          font-weight: 800;
          cursor: pointer;
        }

        .pde-tabs button.active {
          border-color: #286b7c;
          background: #123448;
          color: #8cecff;
        }

        .pde-tabs button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .pde-editor-label,
        .pde-validation-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .pde-editor-label strong,
        .pde-validation-heading strong {
          color: #dceeff;
          font-size: 10px;
        }

        .pde-editor-label span {
          color: #829bb4;
          font-size: 9px;
        }

        .pde-code {
          display: block;
          width: 100%;
          min-height: 230px;
          resize: vertical;
          padding: 13px;
          border: 1px solid #31506a;
          border-radius: 9px;
          outline: none;
          background: #050f1d;
          color: #b9f4ed;
          font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
          font-size: 11px;
          line-height: 1.75;
          tab-size: 2;
          white-space: pre;
          overflow-wrap: normal;
        }

        .pde-code:focus {
          border-color: #61d9dc;
          box-shadow: 0 0 0 2px #61d9dc18;
        }

        .pde-code:disabled {
          opacity: .6;
        }

        .pde-editor-help {
          color: #829bb4;
          font-size: 9px;
          line-height: 1.7;
        }

        .pde-validation {
          display: grid;
          gap: 9px;
          padding: 12px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #0c2032;
        }

        .pde-validation-heading .valid {
          color: #8af0c9;
          font-size: 9px;
          font-weight: 800;
        }

        .pde-validation-heading .error {
          color: #ffadb8;
          font-size: 9px;
          font-weight: 800;
        }

        .pde-error-list {
          display: grid;
          gap: 7px;
        }

        .pde-error-list div {
          display: grid;
          gap: 5px;
          padding: 9px;
          border: 1px solid #713d4b;
          border-radius: 8px;
          background: #321c2a;
          color: #ffc1c8;
          font-size: 10px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .pde-error-list span {
          color: #ff8f9f;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .pde-warning {
          padding: 8px;
          border: 1px solid #665a37;
          border-radius: 7px;
          background: #302a1c;
          color: #f0d58c;
          font-size: 9px;
        }

        .pde-clean {
          margin: 0;
          color: #8af0c9;
          font-size: 9px;
          line-height: 1.7;
        }

        .pde-preview-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .pde-preview-heading div {
          display: grid;
          gap: 4px;
        }

        .pde-preview-heading strong {
          color: #e5f4ff;
          font-size: 11px;
        }

        .pde-preview-heading small {
          color: #91a8c2;
          font-size: 9px;
          line-height: 1.6;
        }

        .pde-preview-heading button {
          padding: 8px 10px;
          border: 1px solid #247c91;
          border-radius: 8px;
          background: #123748;
          color: #8cecff;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .pde-preview-frame {
          overflow: hidden;
          border: 1px solid #31506a;
          border-radius: 9px;
          background: #fff;
        }

        .pde-preview-frame iframe {
          display: block;
          width: 100%;
          height: 320px;
          border: 0;
          background: #fff;
        }

        .pde-security-note {
          padding: 11px;
          border: 1px solid #28566a;
          border-radius: 9px;
          background: #0c2637;
        }

        .pde-security-note strong {
          color: #8cecff;
          font-size: 9px;
        }

        .pde-security-note p {
          margin: 5px 0 0;
          color: #9bb7c9;
          font-size: 9px;
          line-height: 1.75;
        }

        @media (max-width: 420px) {
          .pde-root {
            padding: 11px;
          }

          .pde-code {
            min-height: 200px;
            font-size: 10px;
          }

          .pde-preview-frame iframe {
            height: 280px;
          }
        }
      `}</style>
    </div>
  );
    }
          
