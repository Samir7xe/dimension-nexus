
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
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

type HighlightToken = {
  text: string;
  type:
    | "tag"
    | "string"
    | "comment"
    | "keyword"
    | "number"
    | "symbol"
    | "plain";
};

const FORMAT = "dimension-nexus-description-v1";
const MAX_CODE_LENGTH = 20000;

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
    // Existing plain-text descriptions remain supported.
  }

  return {
    ...EMPTY_DOCUMENT,
    html: value,
  };
}

function tokenizeCode(code: string, tab: EditorTab): HighlightToken[] {
  const pattern =
    /(<!--[\\s\\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[A-Za-z][^>]*>|#[0-9a-fA-F]{3,8}\b|\b(?:const|let|var|function|return|if|else|for|while|new|class|extends|import|export|from|async|await|try|catch|throw|true|false|null|undefined|this|typeof|instanceof|document|window)\b|\b\d+(?:\.\d+)?\b)/g;

  const tokens: HighlightToken[] = [];
  let lastIndex = 0;

  for (const match of code.matchAll(pattern)) {
    const index = match.index ?? 0;
    const value = match[0];

    if (index > lastIndex) {
      tokens.push({
        text: code.slice(lastIndex, index),
        type: "plain",
      });
    }

    let type: HighlightToken["type"] = "symbol";

    if (
      value.startsWith("<!--") ||
      value.startsWith("/*") ||
      (tab === "javascript" && value.startsWith("//"))
    ) {
      type = "comment";
    } else if (
      value.startsWith('"') ||
      value.startsWith("'") ||
      value.startsWith("`")
    ) {
      type = "string";
    } else if (value.startsWith("<") && tab === "html") {
      type = "tag";
    } else if (/^#/.test(value) && tab === "css") {
      type = "number";
    } else if (/^\d/.test(value)) {
      type = "number";
    } else if (/^[a-zA-Z_$]/.test(value)) {
      type = "keyword";
    }

    tokens.push({ text: value, type });
    lastIndex = index + value.length;
  }

  if (lastIndex < code.length) {
    tokens.push({
      text: code.slice(lastIndex),
      type: "plain",
    });
  }

  return tokens;
}

function validateCss(css: string, errors: string[]) {
  let braces = 0;
  let parentheses = 0;
  let brackets = 0;
  let quote = "";
  let comment = false;

  for (let index = 0; index < css.length; index++) {
    const current = css[index];
    const next = css[index + 1];

    if (comment) {
      if (current === "*" && next === "/") {
        comment = false;
        index++;
      }
      continue;
    }

    if (quote) {
      if (current === "\\") {
        index++;
        continue;
      }

      if (current === quote) quote = "";
      continue;
    }

    if (current === "/" && next === "*") {
      comment = true;
      index++;
      continue;
    }

    if (current === '"' || current === "'") {
      quote = current;
      continue;
    }

    if (current === "{") braces++;
    if (current === "}") braces--;

    if (current === "(") parentheses++;
    if (current === ")") parentheses--;

    if (current === "[") brackets++;
    if (current === "]") brackets--;

    if (braces < 0 || parentheses < 0 || brackets < 0) {
      errors.push("CSS-এ অতিরিক্ত closing bracket পাওয়া গেছে।");
      return;
    }
  }

  if (quote) {
    errors.push("CSS-এ একটি string quotation বন্ধ করা হয়নি।");
  }

  if (comment) {
    errors.push("CSS-এর একটি comment বন্ধ করা হয়নি।");
  }

  if (braces > 0) {
    errors.push("CSS-এর একটি বা একাধিক opening brace বন্ধ করা হয়নি।");
  }

  if (parentheses > 0) {
    errors.push(
      "CSS-এর একটি বা একাধিক opening parenthesis বন্ধ করা হয়নি।"
    );
  }

  if (brackets > 0) {
    errors.push(
      "CSS-এর একটি বা একাধিক opening square bracket বন্ধ করা হয়নি।"
    );
  }
}

function validateDocument(document: DescriptionDocument) {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (document.html.length > MAX_CODE_LENGTH) {
    errors.push("HTML অংশের সর্বোচ্চ সীমা ২০,০০০ অক্ষর।");
  }

  if (document.css.length > MAX_CODE_LENGTH) {
    errors.push("CSS অংশের সর্বোচ্চ সীমা ২০,০০০ অক্ষর।");
  }

  if (document.javascript.length > MAX_CODE_LENGTH) {
    errors.push("JavaScript অংশের সর্বোচ্চ সীমা ২০,০০০ অক্ষর।");
  }

  if (/<\s*script\b/i.test(document.html)) {
    errors.push(
      "HTML-এ script tag ব্যবহার করবেন না। JavaScript আলাদা Tab-এ লিখুন।"
    );
  }

  if (/\son[a-z]+\s*=/i.test(document.html)) {
    errors.push(
      "HTML-এর inline event handler ব্যবহার করা যাবে না। JavaScript Tab ব্যবহার করুন।"
    );
  }

  if (/javascript\s*:/i.test(document.html)) {
    errors.push("HTML-এ javascript: URL ব্যবহার করা যাবে না।");
  }

  if (/\ssrcdoc\s*=/i.test(document.html)) {
    errors.push("HTML-এর মধ্যে iframe srcdoc ব্যবহার করা যাবে না।");
  }

  if (/<\s*(iframe|object|embed|base)\b/i.test(document.html)) {
    errors.push(
      "HTML-এ iframe, object, embed বা base element ব্যবহার করা যাবে না।"
    );
  }

  if (/@import\b/i.test(document.css)) {
    errors.push(
      "CSS @import অনুমোদিত নয়। প্রয়োজনীয় CSS সরাসরি CSS Tab-এ লিখুন।"
    );
  }

  validateCss(document.css, errors);

  if (!document.html.trim()) {
    warnings.push("HTML অংশটি এখনো খালি আছে।");
  }

  if (!document.javascript.trim()) {
    warnings.push("JavaScript অংশে কোনো Code দেওয়া হয়নি।");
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
  const [previewKey, setPreviewKey] = useState(0);

  const frameRef = useRef<HTMLIFrameElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);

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

  const activeCode =
    tab === "html"
      ? document.html
      : tab === "css"
        ? document.css
        : document.javascript;

  const highlightedTokens = useMemo(
    () => tokenizeCode(activeCode, tab),
    [activeCode, tab]
  );

  function updateDocument(
    key: EditorTab,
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

  function handleCodeKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (event.key !== "Tab") return;

    event.preventDefault();

    const textarea = event.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const nextValue =
      activeCode.slice(0, start) +
      "  " +
      activeCode.slice(end);

    updateDocument(tab, nextValue);

    requestAnimationFrame(() => {
      textareaRef.current?.setSelectionRange(
        start + 2,
        start + 2
      );
      textareaRef.current?.focus();
    });
  }

  function syncEditorScroll() {
    if (!textareaRef.current || !highlightRef.current) return;

    highlightRef.current.scrollTop =
      textareaRef.current.scrollTop;

    highlightRef.current.scrollLeft =
      textareaRef.current.scrollLeft;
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
content="default-src 'none'; img-src https: data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src https: data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-src 'none'; media-src 'none';">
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
        message: String(message).slice(0, 500)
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

      if (event.data?.type !== "DN_DESCRIPTION_PREVIEW_ERROR") {
        return;
      }

      const message = String(
        event.data.message || "Preview runtime error"
      ).slice(0, 500);

      setRuntimeErrors((current) => {
        if (current.includes(message)) return current;
        return [...current, message].slice(0, 8);
      });
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  useEffect(() => {
    setRuntimeErrors([]);
  }, [document.html, document.css, document.javascript]);

  const placeholder =
    tab === "html"
      ? `<section class="welcome">
  <h1>Hello World</h1>
  <p>Write your product description here.</p>
</section>`
      : tab === "css"
        ? `.welcome {
  padding: 24px;
  border-radius: 12px;
  background: #eafaff;
  color: #123;
}`
        : `document.querySelector(".welcome")?.addEventListener("click", () => {
  console.log("Welcome clicked");
});`;

  return (
    <div className="pde-root">
      <div className="pde-heading">
        <div>
          <span className="pde-eyebrow">
            DESCRIPTION WORKSPACE
          </span>

          <h3>Code & Text Editor</h3>

          <p>
            সাধারণ লেখা, HTML, CSS এবং JavaScript দিয়ে
            Product Description তৈরি করুন।
          </p>
        </div>

        <span className="pde-version">EDITOR V2</span>
      </div>

      <div
        className="pde-tabs"
        role="tablist"
        aria-label="Code language"
      >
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
          {activeCode.length.toLocaleString()} /{" "}
          {MAX_CODE_LENGTH.toLocaleString()} characters
        </span>
      </div>

      <div className="pde-editor-surface">
        <pre
          ref={highlightRef}
          className="pde-highlight"
          aria-hidden="true"
        >
          <code>
            {highlightedTokens.map((token, index) => (
              <span
                className={`token-${token.type}`}
                key={`${token.type}-${index}`}
              >
                {token.text}
              </span>
            ))}
            {"\n"}
          </code>
        </pre>

        <textarea
          ref={textareaRef}
          className="pde-code"
          value={activeCode}
          onChange={(event) =>
            updateDocument(tab, event.target.value)
          }
          onKeyDown={handleCodeKeyDown}
          onScroll={syncEditorScroll}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          disabled={disabled}
          maxLength={MAX_CODE_LENGTH}
          aria-label={`${tab} editor`}
          wrap="off"
        />
      </div>

      <div className="pde-editor-help">
        {tab === "html" &&
          "সাধারণ লেখা এবং HTML markup লিখুন। JavaScript আলাদা Tab-এ লিখুন।"}

        {tab === "css" &&
          "এখানে HTML-এর design, color, spacing, layout এবং responsive CSS লিখুন।"}

        {tab === "javascript" &&
          "এখানে Description-এর interactive feature-এর JavaScript লিখুন।"}
      </div>

      <div className="pde-shortcuts">
        <span>Tab</span> দুইটি Space Indent
        <span>Live</span> Preview
        <span>Sandbox</span> Isolated Execution
      </div>

      <div className="pde-validation">
        <div className="pde-validation-heading">
          <strong>Code Diagnostics</strong>

          <span className={hasErrors ? "error" : "valid"}>
            {hasErrors ? "Errors detected" : "No current diagnostics"}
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
            প্রাথমিক HTML ও CSS পরীক্ষা সম্পন্ন। JavaScript-এর
            Runtime Error Preview-তে ধরা পড়লে এখানে দেখানো হবে।
            এটি সম্পূর্ণ Security বা Code Correctness Audit নয়।
          </p>
        )}
      </div>

      <div className="pde-preview-heading">
        <div>
          <strong>Live Preview</strong>
          <small>
            আপনার Description এখানে কেমন দেখাবে তা পরীক্ষা করুন।
          </small>
        </div>

        <div className="pde-preview-actions">
          <button
            type="button"
            onClick={() =>
              setPreviewKey((current) => current + 1)
            }
            disabled={disabled || hasErrors}
          >
            Refresh Preview
          </button>

          <button
            type="button"
            onClick={() =>
              setShowPreview((current) => !current)
            }
          >
            {showPreview ? "Hide Preview" : "Show Preview"}
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="pde-preview-frame">
          {hasErrors ? (
            <div className="pde-preview-blocked">
              Preview চালানোর আগে Code Error ঠিক করুন।
            </div>
          ) : (
            <iframe
              key={previewKey}
              ref={frameRef}
              title="Product description live preview"
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              srcDoc={previewDocument}
            />
          )}
        </div>
      )}

      <div className="pde-security-note">
        <strong>Isolated Preview</strong>

        <p>
          Preview আলাদা Sandbox-এ চলে। এই Description-এর
          JavaScript মূল Dimension Nexus Admin Panel বা
          ওয়েবসাইটের নিয়ন্ত্রণ পাবে না। Network connection,
          external frames, form submission, object এবং media
          loading Content Security Policy দিয়ে সীমাবদ্ধ।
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
          opacity: 0.55;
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

        .pde-editor-surface {
          position: relative;
          width: 100%;
          min-width: 0;
          min-height: 230px;
          overflow: hidden;
          border: 1px solid #31506a;
          border-radius: 9px;
          background: #050f1d;
        }

        .pde-highlight,
        .pde-code {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          min-height: 230px;
          margin: 0;
          padding: 13px;
          border: 0;
          font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
          font-size: 11px;
          font-weight: 400;
          line-height: 1.75;
          letter-spacing: normal;
          tab-size: 2;
          white-space: pre;
          overflow: auto;
          overflow-wrap: normal;
        }

        .pde-highlight {
          pointer-events: none;
          color: #b9f4ed;
          scrollbar-width: none;
        }

        .pde-highlight::-webkit-scrollbar {
          display: none;
        }

        .pde-code {
          z-index: 1;
          resize: vertical;
          outline: none;
          background: transparent;
          color: transparent;
          caret-color: #ffffff;
          -webkit-text-fill-color: transparent;
        }

        .pde-code::selection {
          background: #4aa7d866;
          -webkit-text-fill-color: transparent;
        }

        .pde-code:focus {
          box-shadow: inset 0 0 0 1px #61d9dc;
        }

        .pde-code:disabled {
          opacity: 0.6;
        }

        .pde-highlight .token-tag {
          color: #73d9ff;
        }

        .pde-highlight .token-string {
          color: #b7e994;
        }

        .pde-highlight .token-comment {
          color: #718da5;
          font-style: italic;
        }

        .pde-highlight .token-keyword {
          color: #d5a6ff;
        }

        .pde-highlight .token-number {
          color: #f4c77b;
        }

        .pde-highlight .token-symbol {
          color: #8cecff;
        }

        .pde-editor-help {
          color: #829bb4;
          font-size: 9px;
          line-height: 1.7;
        }

        .pde-shortcuts {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 7px;
          color: #91a8c2;
          font-size: 9px;
        }

        .pde-shortcuts span {
          padding: 4px 6px;
          border: 1px solid #31506a;
          border-radius: 5px;
          background: #10283c;
          color: #8cecff;
          font-size: 8px;
          font-weight: 800;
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

        .pde-preview-heading > div:first-child {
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

        .pde-preview-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .pde-preview-actions button {
          padding: 8px 10px;
          border: 1px solid #247c91;
          border-radius: 8px;
          background: #123748;
          color: #8cecff;
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .pde-preview-actions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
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

        .pde-preview-blocked {
          display: grid;
          min-height: 160px;
          place-items: center;
          padding: 18px;
          background: #fff4f4;
          color: #a52b3d;
          font-size: 12px;
          text-align: center;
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

          .pde-editor-surface,
          .pde-highlight,
          .pde-code {
            min-height: 200px;
          }

          .pde-highlight,
          .pde-code {
            font-size: 10px;
          }

          .pde-preview-frame iframe {
            height: 280px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pde-root *,
          .pde-root *::before,
          .pde-root *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
