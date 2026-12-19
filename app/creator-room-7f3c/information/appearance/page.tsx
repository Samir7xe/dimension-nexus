
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "../../admin-shell";

export const dynamic = "force-dynamic";

const PAGE_PATH = "/creator-room-7f3c/information/appearance";

const BRAND = {
  navy: "#04131b",
  cyan: "#38dff5",
  blue: "#168fbd",
  green: "#4ce3a0",
  gold: "#ffd25c",
};

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validateUrl(value: string) {
  if (!value) return "";

  try {
    const url = new URL(value);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("Invalid URL");
    }

    return url.toString();
  } catch {
    redirect(`${PAGE_PATH}?error=url`);
  }
}

async function saveAppearance(formData: FormData) {
  "use server";

  await requireAdmin();

  const siteName = readText(formData, "siteName");
  const siteTagline = readText(formData, "siteTagline");
  const footerText = readText(formData, "footerText");
  const siteLogoUrl = validateUrl(readText(formData, "siteLogoUrl"));
  const faviconUrl = validateUrl(readText(formData, "faviconUrl"));

  if (
    !siteName ||
    siteName.length > 120 ||
    siteTagline.length > 250 ||
    footerText.length > 1000
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const settings = [
    { key: "siteName", value: siteName },
    { key: "siteTagline", value: siteTagline },
    { key: "primaryColor", value: BRAND.navy },
    { key: "accentColor", value: BRAND.cyan },
    { key: "footerText", value: footerText },
    { key: "siteLogoUrl", value: siteLogoUrl },
    { key: "faviconUrl", value: faviconUrl },
  ];

  try {
    await prisma.$transaction(
      settings.map((setting) =>
        prisma.siteSetting.upsert({
          where: { key: setting.key },
          update: {
            value: setting.value,
            group: "appearance",
          },
          create: {
            key: setting.key,
            value: setting.value,
            group: "appearance",
          },
        })
      )
    );
  } catch {
    redirect(`${PAGE_PATH}?error=save`);
  }

  revalidatePath(PAGE_PATH);
  revalidatePath("/");
  redirect(`${PAGE_PATH}?success=saved`);
}

export default async function AppearancePage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const [settings, params] = await Promise.all([
    prisma.siteSetting.findMany({
      where: { group: "appearance" },
    }),
    searchParams,
  ]);

  const values = Object.fromEntries(
    settings.map((setting) => [setting.key, setting.value])
  );

  const siteName = values.siteName || "DIMENSION NEXUS";
  const siteTagline =
    values.siteTagline || "Innovating Beyond Dimensions.";
  const footerText = values.footerText || "";
  const siteLogoUrl = values.siteLogoUrl || "";
  const faviconUrl = values.faviconUrl || "";

  return (
    <AdminShell
      activeGroup="information"
      title="Appearance & Theme"
      description="Website identity, brand assets and visual presentation."
    >
      <main className="appearance-page">
        <section className="appearance-hero">
          <div className="hero-glow" />
          <span className="eyebrow">DIMENSION NEXUS / BRAND SYSTEM</span>
          <h1>
            Appearance <span>&</span> Theme
          </h1>
          <p>
            Website-এর পরিচয়, Brand Assets এবং নির্ধারিত Visual System
            পরিচালনা করুন।
          </p>

          <div className="hero-meta">
            <span>
              <i />
              BRAND SYSTEM
            </span>
            <span>DARK DEFAULT / LIGHT SUPPORTED</span>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {params.error === "url"
              ? "Logo অথবা Favicon-এর সঠিক HTTP/HTTPS URL দিন।"
              : params.error === "invalid"
                ? "তথ্যগুলো সঠিকভাবে পূরণ করুন।"
                : "Settings সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।"}
          </div>
        )}

        {params.success === "saved" && (
          <div className="notice success" role="status">
            Appearance Settings সফলভাবে Database-এ সংরক্ষিত হয়েছে।
          </div>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">LIVE PREVIEW</span>
              <h2>Website Identity</h2>
              <p>আপনার Website Brand Information-এর Preview।</p>
            </div>
            <span className="status-label">BRAND IDENTITY</span>
          </div>

          <div className="brand-preview">
            <div className="preview-aurora" />

            <div className="preview-content">
              {siteLogoUrl ? (
                <img
                  src={siteLogoUrl}
                  alt="Website Logo Preview"
                  className="preview-logo"
                />
              ) : (
                <div className="logo-placeholder">DN</div>
              )}

              <div className="preview-brand-text">
                <strong>{siteName}</strong>
                <span>{siteTagline}</span>
              </div>
            </div>

            <div className="preview-divider" />

            <div className="preview-colors" aria-label="Brand colors">
              <span className="swatch navy" />
              <span className="swatch cyan" />
              <span className="swatch blue" />
              <span className="swatch green" />
              <span className="swatch gold" />
            </div>

            <p className="preview-footer">
              {footerText || "Your website footer text will appear here."}
            </p>
          </div>
        </section>

        <form action={saveAppearance}>
          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">WEBSITE IDENTITY</span>
                <h2>Basic Information</h2>
                <p>Website-এর নাম এবং Tagline নির্ধারণ করুন।</p>
              </div>
              <span className="section-number">01</span>
            </div>

            <div className="field-grid">
              <label>
                Website Name
                <input
                  name="siteName"
                  defaultValue={siteName}
                  maxLength={120}
                  required
                  placeholder="DIMENSION NEXUS"
                />
              </label>

              <label>
                Website Tagline
                <input
                  name="siteTagline"
                  defaultValue={siteTagline}
                  maxLength={250}
                  placeholder="Innovating Beyond Dimensions."
                />
              </label>
            </div>
          </section>

          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">BRAND ASSETS</span>
                <h2>Logo & Favicon</h2>
                <p>Brand Asset-এর URL সংরক্ষণ ও Preview করুন।</p>
              </div>
              <span className="section-number">02</span>
            </div>

            <div className="asset-information">
              Existing coded SVG Brand Logo অপরিবর্তিত থাকবে।
              এই Settings-এ দেওয়া Logo URL শুধুমাত্র Brand Preview এবং
              Asset Information হিসেবে সংরক্ষিত হবে।
            </div>

            <div className="asset-fields">
              <label>
                Logo Image URL
                <input
                  name="siteLogoUrl"
                  type="url"
                  defaultValue={siteLogoUrl}
                  placeholder="https://example.com/logo.png"
                />
              </label>

              {siteLogoUrl && (
                <div className="asset-preview">
                  <img src={siteLogoUrl} alt="Current logo preview" />
                  <span>Current Logo Preview</span>
                </div>
              )}

              <label>
                Favicon URL
                <input
                  name="faviconUrl"
                  type="url"
                  defaultValue={faviconUrl}
                  placeholder="https://example.com/favicon.ico"
                />
              </label>

              {faviconUrl && (
                <div className="asset-preview favicon-preview">
                  <img src={faviconUrl} alt="Current favicon preview" />
                  <span>Current Favicon Preview</span>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">VISUAL IDENTITY</span>
                <h2>Brand Color System</h2>
                <p>Dimension Nexus-এর নির্ধারিত Brand Palette।</p>
              </div>
              <span className="section-number">03</span>
            </div>

            <div className="palette-grid">
              <div className="palette-item">
                <span className="palette-color navy" />
                <div>
                  <strong>Dark Navy</strong>
                  <small>{BRAND.navy}</small>
                </div>
              </div>

              <div className="palette-item">
                <span className="palette-color cyan" />
                <div>
                  <strong>Electric Cyan</strong>
                  <small>{BRAND.cyan}</small>
                </div>
              </div>

              <div className="palette-item">
                <span className="palette-color blue" />
                <div>
                  <strong>Ocean Blue</strong>
                  <small>{BRAND.blue}</small>
                </div>
              </div>

              <div className="palette-item">
                <span className="palette-color green" />
                <div>
                  <strong>Emerald Green</strong>
                  <small>{BRAND.green}</small>
                </div>
              </div>

              <div className="palette-item">
                <span className="palette-color gold" />
                <div>
                  <strong>Golden Aurora</strong>
                  <small>Soft Glow</small>
                </div>
              </div>
            </div>

            <div className="theme-note">
              <span className="note-symbol">◐</span>
              <div>
                <strong>Dark & Light Theme</strong>
                <p>
                  Dark Theme ডিফল্ট থাকবে এবং Light Theme সমর্থিত থাকবে।
                  উভয় Theme-এ Soft Golden Aurora Glow ব্যবহার হবে।
                  কোনো Solid Yellow Background ব্যবহার করা হবে না।
                  Theme পরিবর্তনের জন্য Website-এর বিদ্যমান Theme Toggle
                  ব্যবহার করা হবে।
                </p>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">FOOTER CONTENT</span>
                <h2>Website Footer</h2>
                <p>Website-এর Footer Text সংরক্ষণ করুন।</p>
              </div>
              <span className="section-number">04</span>
            </div>

            <label>
              Footer Text
              <textarea
                name="footerText"
                defaultValue={footerText}
                maxLength={1000}
                rows={4}
                placeholder="Enter your website footer text"
              />
            </label>
          </section>

          <div className="save-area">
            <button type="submit">
              <span aria-hidden="true">✓</span>
              Save Appearance Settings
            </button>
            <p>
              Settings Database-এ সংরক্ষিত হবে। Public Website-এ
              প্রয়োগের জন্য সংশ্লিষ্ট Frontend Integration প্রয়োজন।
            </p>
          </div>
        </form>
      </main>

      <style>{`
        .appearance-page {
          --ap-panel: var(--panel, #0a2631);
          --ap-text: var(--text, #f0fbfa);
          --ap-muted: var(--muted, #9bb4b9);
          --ap-line: var(--line, rgba(169,220,220,.14));
          --ap-cyan: var(--cyan, #38dff5);
          width: 100%;
          max-width: 940px;
          margin: 0 auto;
          padding-bottom: 30px;
          color: var(--ap-text);
        }

        .appearance-hero,
        .panel,
        .save-area {
          position: relative;
          overflow: hidden;
          border: 1px solid var(--ap-line);
          border-radius: 17px;
          background: var(--ap-panel);
          padding: 21px;
          margin-bottom: 16px;
        }

        .appearance-hero {
          background:
            radial-gradient(
              ellipse at 90% 5%,
              var(--aurora-one),
              transparent 38%
            ),
            radial-gradient(
              ellipse at 5% 100%,
              var(--aurora-two),
              transparent 42%
            ),
            var(--ap-panel);
        }

        .hero-glow {
          position: absolute;
          width: 180px;
          height: 180px;
          right: -50px;
          top: -80px;
          border-radius: 50%;
          background: rgba(255, 210, 92, .12);
          filter: blur(45px);
          pointer-events: none;
        }

        .eyebrow {
          color: var(--ap-cyan);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.5px;
        }

        .appearance-hero h1 {
          position: relative;
          margin: 12px 0 8px;
          font-family: "Space Grotesk", sans-serif;
          font-size: clamp(25px, 4vw, 35px);
          letter-spacing: -.8px;
        }

        .appearance-hero h1 span {
          color: var(--ap-cyan);
        }

        .appearance-hero > p,
        .section-heading p {
          color: var(--ap-muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .hero-meta {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 21px;
          padding-top: 13px;
          border-top: 1px solid var(--ap-line);
          color: var(--ap-muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .hero-meta span:first-child {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .hero-meta i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--green, #4ce3a0);
          box-shadow: 0 0 10px var(--green, #4ce3a0);
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 15px;
        }

        .section-heading h2 {
          margin: 7px 0 4px;
          font-size: 17px;
        }

        .section-heading p {
          margin: 0;
        }

        .section-number,
        .status-label {
          padding: 6px 9px;
          border: 1px solid var(--ap-line);
          border-radius: 20px;
          color: var(--ap-cyan);
          font-size: 8px;
          font-weight: 800;
          white-space: nowrap;
        }

        .brand-preview {
          position: relative;
          overflow: hidden;
          padding: 20px;
          border: 1px solid rgba(56,223,245,.3);
          border-radius: 14px;
          background: #04131b;
          color: #f0fbfa;
        }

        .preview-aurora {
          position: absolute;
          width: 220px;
          height: 180px;
          right: -65px;
          top: -100px;
          border-radius: 50%;
          background: rgba(255,210,92,.2);
          filter: blur(42px);
        }

        .preview-content {
          position: relative;
          display: flex;
          align-items: center;
          gap: 13px;
          min-width: 0;
        }

        .preview-logo,
        .logo-placeholder {
          width: 52px;
          height: 52px;
          flex-shrink: 0;
          border-radius: 12px;
          object-fit: contain;
          background: #fff;
        }

        .logo-placeholder {
          display: grid;
          place-items: center;
          border: 1px solid rgba(56,223,245,.6);
          background: #0a2631;
          color: #38dff5;
          font-size: 17px;
          font-weight: 900;
        }

        .preview-brand-text {
          display: grid;
          gap: 5px;
          min-width: 0;
        }

        .preview-brand-text strong {
          font-size: 15px;
          overflow-wrap: anywhere;
        }

        .preview-brand-text span {
          color: #a9c2c7;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .preview-divider {
          width: 55px;
          height: 3px;
          margin: 20px 0 15px;
          border-radius: 5px;
          background: linear-gradient(
            90deg,
            #38dff5,
            #168fbd,
            #4ce3a0
          );
        }

        .preview-colors {
          display: flex;
          gap: 8px;
        }

        .swatch {
          width: 23px;
          height: 23px;
          border: 1px solid rgba(255,255,255,.25);
          border-radius: 50%;
        }

        .swatch.navy,
        .palette-color.navy { background: #04131b; }
        .swatch.cyan,
        .palette-color.cyan { background: #38dff5; }
        .swatch.blue,
        .palette-color.blue { background: #168fbd; }
        .swatch.green,
        .palette-color.green { background: #4ce3a0; }
        .swatch.gold,
        .palette-color.gold { background: #ffd25c; }

        .preview-footer {
          margin: 15px 0 0;
          color: #a9c2c7;
          font-size: 10px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .field-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0,1fr));
          gap: 14px;
        }

        .asset-fields {
          display: grid;
          gap: 15px;
        }

        .appearance-page label {
          display: grid;
          gap: 8px;
          color: var(--ap-text);
          font-size: 11px;
          font-weight: 650;
        }

        .appearance-page input,
        .appearance-page textarea {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid var(--ap-line);
          border-radius: 10px;
          outline: none;
          background: var(--bg-soft, #071d27);
          color: var(--ap-text);
          font: inherit;
          font-size: 12px;
        }

        .appearance-page input:focus,
        .appearance-page textarea:focus {
          border-color: var(--ap-cyan);
          box-shadow: 0 0 0 3px rgba(56,223,245,.08);
        }

        .appearance-page textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .asset-information {
          padding: 12px;
          margin-bottom: 15px;
          border: 1px solid var(--ap-line);
          border-radius: 10px;
          color: var(--ap-muted);
          background: var(--bg-soft, #071d27);
          font-size: 10px;
          line-height: 1.8;
        }

        .asset-preview {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px;
          border: 1px solid var(--ap-line);
          border-radius: 10px;
          background: var(--bg-soft, #071d27);
          color: var(--ap-muted);
          font-size: 10px;
        }

        .asset-preview img {
          width: 48px;
          height: 48px;
          object-fit: contain;
          border-radius: 8px;
          background: #fff;
        }

        .favicon-preview img {
          width: 32px;
          height: 32px;
        }

        .palette-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 10px;
        }

        .palette-item {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
          padding: 11px;
          border: 1px solid var(--ap-line);
          border-radius: 11px;
          background: var(--bg-soft, #071d27);
        }

        .palette-color {
          width: 31px;
          height: 31px;
          flex-shrink: 0;
          border: 1px solid rgba(128,160,170,.35);
          border-radius: 9px;
        }

        .palette-item div {
          display: grid;
          gap: 4px;
          min-width: 0;
        }

        .palette-item strong {
          font-size: 10px;
        }

        .palette-item small {
          color: var(--ap-muted);
          font-size: 9px;
          font-family: monospace;
        }

        .theme-note {
          display: flex;
          gap: 12px;
          margin-top: 15px;
          padding: 14px;
          border: 1px solid var(--ap-line);
          border-radius: 11px;
          background: var(--surface, rgba(7,28,39,.72));
        }

        .note-symbol {
          color: var(--ap-cyan);
          font-size: 21px;
        }

        .theme-note strong {
          font-size: 11px;
        }

        .theme-note p {
          margin: 5px 0 0;
          color: var(--ap-muted);
          font-size: 10px;
          line-height: 1.75;
        }

        .save-area {
          margin-top: 0;
          background: var(--ap-panel);
        }

        .save-area button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          width: 100%;
          min-height: 47px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(
            110deg,
            #38dff5,
            #168fbd,
            #4ce3a0
          );
          color: #04131b;
          font-size: 12px;
          font-weight: 900;
          cursor: pointer;
        }

        .save-area button:hover {
          filter: brightness(1.06);
        }

        .save-area button:focus-visible {
          outline: 3px solid rgba(56,223,245,.45);
          outline-offset: 3px;
        }

        .save-area p {
          margin: 10px 0 0;
          color: var(--ap-muted);
          font-size: 9px;
          line-height: 1.7;
        }

        .notice {
          padding: 12px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 11px;
          line-height: 1.6;
        }

        .notice.error {
          color: #ffb3bd;
          background: rgba(150,35,55,.14);
          border: 1px solid rgba(220,90,110,.35);
        }

        .notice.success {
          color: #4ce3a0;
          background: rgba(30,150,105,.12);
          border: 1px solid rgba(76,227,160,.3);
        }

        @media (max-width: 600px) {
          .appearance-hero,
          .panel,
          .save-area {
            padding: 16px;
            border-radius: 14px;
          }

          .field-grid,
          .palette-grid {
            grid-template-columns: 1fr;
          }

          .section-heading {
            align-items: flex-start;
          }
        }
      `}</style>
    </AdminShell>
  );
}
