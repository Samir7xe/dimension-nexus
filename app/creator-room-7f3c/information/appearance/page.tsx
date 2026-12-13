
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "../../admin-shell";

const PAGE_PATH = "/creator-room-7f3c/information/appearance";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validateUrl(value: string) {
  if (!value) return "";

  try {
    const url = new URL(value);

    if (!["https:", "http:"].includes(url.protocol)) {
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
  const primaryColor = readText(formData, "primaryColor");
  const accentColor = readText(formData, "accentColor");
  const footerText = readText(formData, "footerText");
  const siteLogoUrl = validateUrl(readText(formData, "siteLogoUrl"));
  const faviconUrl = validateUrl(readText(formData, "faviconUrl"));

  if (
    !siteName ||
    siteName.length > 120 ||
    siteTagline.length > 250 ||
    footerText.length > 1000 ||
    !/^#[0-9a-fA-F]{6}$/.test(primaryColor) ||
    !/^#[0-9a-fA-F]{6}$/.test(accentColor)
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  const settings = [
    { key: "siteName", value: siteName },
    { key: "siteTagline", value: siteTagline },
    { key: "primaryColor", value: primaryColor },
    { key: "accentColor", value: accentColor },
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

  const siteName = values.siteName || "Dimension Nexus";
  const siteTagline = values.siteTagline || "Your digital dimension";
  const primaryColor = values.primaryColor || "#0b182b";
  const accentColor = values.accentColor || "#22d3ee";
  const footerText = values.footerText || "";
  const siteLogoUrl = values.siteLogoUrl || "";
  const faviconUrl = values.faviconUrl || "";

  return (
    <AdminShell
      activeGroup="information"
      title="Website Appearance"
      description="Manage your website identity, branding and visual preferences."
    >
      <main className="appearance-page">
        <section className="hero">
          <span className="eyebrow">BRAND MANAGEMENT</span>
          <h2>Website Appearance</h2>
          <p>
            আপনার Website-এর নাম, Logo, Favicon, Brand Color এবং Footer
            Information এক জায়গা থেকে পরিচালনা করুন।
          </p>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {params.error === "url"
              ? "Logo অথবা Favicon-এর সঠিক HTTP/HTTPS URL দিন।"
              : params.error === "invalid"
                ? "সব তথ্য সঠিকভাবে পূরণ করুন। Color অবশ্যই Hex Format হতে হবে।"
                : "Settings সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।"}
          </div>
        )}

        {params.success === "saved" && (
          <div className="notice success" role="status">
            Website Appearance Settings সফলভাবে সংরক্ষিত হয়েছে।
          </div>
        )}

        <section className="panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">LIVE BRAND PREVIEW</span>
              <h2>Brand Preview</h2>
            </div>
            <span className="preview-label">CURRENT SETTINGS</span>
          </div>

          <div
            className="brand-preview"
            style={{
              background: primaryColor,
              borderColor: accentColor,
            }}
          >
            <div className="preview-brand">
              {siteLogoUrl ? (
                <img
                  src={siteLogoUrl}
                  alt="Website Logo Preview"
                  className="preview-logo"
                />
              ) : (
                <div
                  className="logo-placeholder"
                  style={{ borderColor: accentColor, color: accentColor }}
                >
                  DN
                </div>
              )}

              <div className="preview-brand-text">
                <strong>{siteName}</strong>
                <span>{siteTagline}</span>
              </div>
            </div>

            <div
              className="preview-accent"
              style={{ background: accentColor }}
            />
            <p className="preview-footer">
              {footerText || "Your website footer text will appear here."}
            </p>
          </div>
        </section>

        <form action={saveAppearance}>
          <section className="panel">
            <span className="eyebrow">WEBSITE IDENTITY</span>
            <h2>Basic Information</h2>

            <div className="field-grid">
              <label>
                Website Name
                <input
                  name="siteName"
                  defaultValue={siteName}
                  maxLength={120}
                  required
                  placeholder="Dimension Nexus"
                />
              </label>

              <label>
                Website Tagline
                <input
                  name="siteTagline"
                  defaultValue={siteTagline}
                  maxLength={250}
                  placeholder="Your digital dimension"
                />
              </label>
            </div>
          </section>

          <section className="panel">
            <span className="eyebrow">LOGO & FAVICON</span>
            <h2>Brand Assets</h2>
            <p className="hint">
              এখানে আগে থেকে Hosting বা Storage-এ থাকা Logo এবং Favicon-এর
              URL যোগ করতে পারবেন।
            </p>

            <label>
              Website Logo URL
              <input
                name="siteLogoUrl"
                type="url"
                defaultValue={siteLogoUrl}
                placeholder="https://example.com/logo.png"
              />
            </label>

            {siteLogoUrl && (
              <div className="asset-preview">
                <img src={siteLogoUrl} alt="Current website logo" />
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
              <div className="favicon-preview">
                <img src={faviconUrl} alt="Current favicon" />
                <span>Current Favicon Preview</span>
              </div>
            )}
          </section>

          <section className="panel">
            <span className="eyebrow">COLOR SYSTEM</span>
            <h2>Brand Colors</h2>

            <div className="color-grid">
              <label>
                Primary Brand Color
                <div className="color-control">
                  <input
                    type="color"
                    name="primaryColor"
                    defaultValue={primaryColor}
                    aria-label="Primary brand color"
                  />
                  <span>{primaryColor}</span>
                </div>
              </label>

              <label>
                Accent Color
                <div className="color-control">
                  <input
                    type="color"
                    name="accentColor"
                    defaultValue={accentColor}
                    aria-label="Accent color"
                  />
                  <span>{accentColor}</span>
                </div>
              </label>
            </div>

            <p className="hint">
              Primary Color Website-এর মূল Background বা Brand Area-এর জন্য।
              Accent Color Highlight এবং গুরুত্বপূর্ণ UI Element-এর জন্য।
            </p>
          </section>

          <section className="panel">
            <span className="eyebrow">FOOTER CONTENT</span>
            <h2>Footer Text</h2>

            <label>
              Website Footer Text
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
            <button type="submit">Save Appearance Settings</button>
            <p>
              Save করার পর Settings Database-এ সংরক্ষিত হবে।
              Public Website-এ কার্যকর করতে Frontend Integration প্রয়োজন।
            </p>
          </div>
        </form>
      </main>

      <style>{`
        .appearance-page {
          max-width: 920px;
          margin: 0 auto;
          padding-bottom: 25px;
          color: #eaf4ff;
        }

        .hero, .panel {
          padding: 21px;
          margin-bottom: 17px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          background: linear-gradient(125deg,#102943,#0b182b);
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h2 {
          margin: 9px 0 12px;
          font-size: 19px;
        }

        .hero p, .hint {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .preview-label {
          padding: 6px 9px;
          border-radius: 20px;
          background: #123448;
          color: #8be7f4;
          font-size: 9px;
          white-space: nowrap;
        }

        .brand-preview {
          padding: 19px;
          border: 1px solid;
          border-radius: 13px;
          margin-top: 12px;
        }

        .preview-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .preview-logo, .logo-placeholder {
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          border-radius: 12px;
          object-fit: contain;
          background: #ffffff;
        }

        .logo-placeholder {
          display: grid;
          place-items: center;
          border: 1px solid;
          background: #10243e;
          font-weight: 900;
          font-size: 17px;
        }

        .preview-brand-text {
          display: grid;
          gap: 5px;
          min-width: 0;
        }

        .preview-brand-text strong {
          font-size: 16px;
          overflow-wrap: anywhere;
        }

        .preview-brand-text span {
          color: #a8bdd3;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .preview-accent {
          height: 3px;
          width: 55px;
          border-radius: 10px;
          margin-top: 20px;
        }

        .preview-footer {
          color: #b5c7da;
          font-size: 11px;
          line-height: 1.6;
          margin: 15px 0 0;
          overflow-wrap: anywhere;
        }

        .field-grid, .color-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 15px;
        }

        form {
          display: grid;
          gap: 0;
        }

        label {
          display: grid;
          gap: 8px;
          color: #c2d1e1;
          font-size: 12px;
          font-weight: 600;
        }

        input:not([type="color"]), textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #304761;
          border-radius: 10px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font: inherit;
          font-size: 13px;
        }

        input:focus, textarea:focus {
          border-color: #22d3ee;
        }

        textarea {
          resize: vertical;
          line-height: 1.6;
        }

        .color-control {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 48px;
          padding: 7px 10px;
          border: 1px solid #304761;
          border-radius: 10px;
          background: #081629;
        }

        .color-control input {
          width: 38px;
          height: 34px;
          padding: 0;
          border: 0;
          background: transparent;
        }

        .color-control span {
          color: #d9e8f8;
          font-size: 12px;
          font-family: monospace;
        }

        .asset-preview, .favicon-preview {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 10px 0 16px;
          padding: 11px;
          border: 1px solid #29445d;
          border-radius: 10px;
          background: #09182a;
          color: #91a8c2;
          font-size: 11px;
        }

        .asset-preview img {
          width: 55px;
          height: 55px;
          object-fit: contain;
          border-radius: 8px;
          background: #fff;
        }

        .favicon-preview img {
          width: 32px;
          height: 32px;
          object-fit: contain;
          background: #fff;
          border-radius: 6px;
        }

        .save-area {
          padding: 18px;
          border: 1px solid #29445d;
          border-radius: 15px;
          background: #0d1c30;
        }

        .save-area button {
          width: 100%;
          min-height: 48px;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
          font-size: 13px;
          font-weight: 900;
          cursor: pointer;
        }

        .save-area p {
          margin: 11px 0 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
        }

        .error {
          color: #ffb3bd;
          background: #4b1e2a;
          border: 1px solid #8c4554;
        }

        .success {
          color: #8af0c9;
          background: #10372f;
          border: 1px solid #286b5b;
        }

        @media(max-width:560px) {
          .hero, .panel {
            padding: 16px;
          }

          .field-grid, .color-grid {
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
