
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";
const PAGE_PATH = "/creator-room-7f3c/information/appearance";

const defaults: Record<string, string> = {
  siteName: "Dimension Nexus",
  tagline: "Explore the Digital Dimension",
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#0B1B30",
  accentColor: "#22D3EE",
  backgroundColor: "#071426",
  footerText: "© Dimension Nexus. All rights reserved.",
  announcementBar: "",
  maintenanceMode: "false",
};

const fields = [
  "siteName",
  "tagline",
  "logoUrl",
  "faviconUrl",
  "primaryColor",
  "accentColor",
  "backgroundColor",
  "footerText",
  "announcementBar",
  "maintenanceMode",
] as const;

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");

  if (
    !expiry ||
    !signature ||
    !/^\d+$/.test(expiry) ||
    Number(expiry) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(expiry)
    .digest("hex");

  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer)
  );
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";

  if (!secret || !verifyToken(token, secret)) {
    redirect("/creator-room-7f3c");
  }
}

function getText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function validColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function validOptionalUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function saveAppearance(formData: FormData) {
  "use server";

  await requireAdmin();

  const values: Record<string, string> = {};

  for (const key of fields) {
    values[key] = getText(formData.get(key));
  }

  if (
    !values.siteName ||
    values.siteName.length > 100 ||
    values.tagline.length > 180 ||
    values.footerText.length > 300 ||
    values.announcementBar.length > 500
  ) {
    redirect(`${PAGE_PATH}?error=invalid`);
  }

  if (
    !validOptionalUrl(values.logoUrl) ||
    !validOptionalUrl(values.faviconUrl)
  ) {
    redirect(`${PAGE_PATH}?error=url`);
  }

  if (
    !validColor(values.primaryColor) ||
    !validColor(values.accentColor) ||
    !validColor(values.backgroundColor)
  ) {
    redirect(`${PAGE_PATH}?error=color`);
  }

  values.maintenanceMode =
    formData.get("maintenanceMode") === "on" ? "true" : "false";

  try {
    await prisma.$transaction(
      fields.map((key) =>
        prisma.siteSetting.upsert({
          where: { key },
          create: {
            key,
            value: values[key],
            group: "appearance",
            description: `Website appearance setting: ${key}`,
          },
          update: {
            value: values[key],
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

const errorMessages: Record<string, string> = {
  invalid: "নাম বা অন্য কোনো লেখার দৈর্ঘ্য সঠিক নয়।",
  url: "Logo এবং Favicon-এর জন্য সঠিক HTTP/HTTPS URL দিন।",
  color: "সঠিক HEX Color ব্যবহার করুন। উদাহরণ: #22D3EE",
  save: "সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
};

export default async function WebsiteAppearance({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const savedSettings = await prisma.siteSetting.findMany({
    where: { key: { in: [...fields] } },
    select: { key: true, value: true },
  });

  const settings = { ...defaults };

  for (const setting of savedSettings) {
    if (setting.key in settings) {
      settings[setting.key] = setting.value;
    }
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Website Appearance"
      description="Manage your website identity, branding and visual settings."
    >
      <main className="appearance">
        <section className="hero">
          <span className="eyebrow">DESIGN & BRANDING STUDIO</span>
          <h2>Website Identity</h2>
          <p>
            এখান থেকে ওয়েবসাইটের নাম, লোগো, ব্র্যান্ড কালার
            এবং অন্যান্য Appearance Settings নিয়ন্ত্রণ করুন।
          </p>
          <div className="preview">
            <div
              className="preview-mark"
              style={{ background: settings.accentColor }}
            >
              DN
            </div>
            <div className="preview-copy">
              <strong>{settings.siteName}</strong>
              <small>{settings.tagline}</small>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="notice error" role="alert">
            {errorMessages[params.error] || "একটি সমস্যা হয়েছে।"}
          </div>
        )}

        {params.success === "saved" && (
          <div className="notice success" role="status">
            Website Appearance Settings সফলভাবে সংরক্ষিত হয়েছে।
          </div>
        )}

        <form action={saveAppearance}>
          <section className="panel">
            <span className="eyebrow">01 — WEBSITE IDENTITY</span>
            <h2>Brand Information</h2>

            <label>
              Website Name
              <input
                name="siteName"
                defaultValue={settings.siteName}
                maxLength={100}
                required
              />
            </label>

            <label>
              Website Tagline
              <input
                name="tagline"
                defaultValue={settings.tagline}
                maxLength={180}
                placeholder="Your website tagline"
              />
            </label>

            <label>
              Logo Image URL
              <input
                name="logoUrl"
                type="url"
                defaultValue={settings.logoUrl}
                placeholder="https://example.com/logo.png"
              />
              <small>
                Media Library-তে থাকা Logo-এর URL এখানে দিতে পারবেন।
              </small>
            </label>

            <label>
              Favicon URL
              <input
                name="faviconUrl"
                type="url"
                defaultValue={settings.faviconUrl}
                placeholder="https://example.com/favicon.ico"
              />
            </label>
          </section>

          <section className="panel">
            <span className="eyebrow">02 — COLOR SYSTEM</span>
            <h2>Brand Colors</h2>
            <p className="helper">
              HEX Color Code ব্যবহার করুন। যেমন #22D3EE
            </p>

            <label>
              Primary Color
              <div className="color-row">
                <input
                  name="primaryColor"
                  defaultValue={settings.primaryColor}
                  pattern="#[0-9a-fA-F]{6}"
                  required
                />
                <span
                  className="swatch"
                  style={{ background: settings.primaryColor }}
                />
              </div>
            </label>

            <label>
              Accent Color
              <div className="color-row">
                <input
                  name="accentColor"
                  defaultValue={settings.accentColor}
                  pattern="#[0-9a-fA-F]{6}"
                  required
                />
                <span
                  className="swatch"
                  style={{ background: settings.accentColor }}
                />
              </div>
            </label>

            <label>
              Background Color
              <div className="color-row">
                <input
                  name="backgroundColor"
                  defaultValue={settings.backgroundColor}
                  pattern="#[0-9a-fA-F]{6}"
                  required
                />
                <span
                  className="swatch"
                  style={{ background: settings.backgroundColor }}
                />
              </div>
            </label>
          </section>

          <section className="panel">
            <span className="eyebrow">03 — WEBSITE CONTENT</span>
            <h2>Footer & Announcement</h2>

            <label>
              Footer Text
              <textarea
                name="footerText"
                defaultValue={settings.footerText}
                rows={3}
                maxLength={300}
              />
            </label>

            <label>
              Announcement Bar Message
              <textarea
                name="announcementBar"
                defaultValue={settings.announcementBar}
                rows={3}
                maxLength={500}
                placeholder="Optional announcement for website visitors..."
              />
            </label>
          </section>

          <section className="panel">
            <span className="eyebrow">04 — WEBSITE CONTROL</span>
            <h2>Maintenance Mode</h2>

            <label className="toggle-row">
              <span>
                <strong>Enable Maintenance Mode</strong>
                <small>
                  এই সেটিং সংরক্ষিত হবে। Public website-এ
                  Maintenance Screen চালু করতে আলাদা
                  frontend integration প্রয়োজন।
                </small>
              </span>
              <input
                type="checkbox"
                name="maintenanceMode"
                defaultChecked={settings.maintenanceMode === "true"}
              />
            </label>
          </section>

          <button className="save-button" type="submit">
            Save Appearance Settings
          </button>
        </form>

        <p className="footnote">
          Note: এই মডিউল Settings Database-এ সংরক্ষণ করে।
          Public Website-এ Logo, Colors, Footer বা Maintenance
          Mode কার্যকর করতে পরবর্তী ধাপে Frontend Integration করতে হবে।
        </p>
      </main>

      <style jsx>{`
        .appearance {
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }
        .hero, .panel {
          padding: 20px;
          margin-bottom: 18px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }
        .hero {
          background: linear-gradient(125deg,#10243e,#0b182b);
        }
        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }
        h2 {
          margin: 9px 0 15px;
          font-size: 19px;
        }
        .hero p, .helper {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }
        .preview {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 20px;
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: #081629;
        }
        .preview-mark {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          border-radius: 12px;
          color: #071426;
          font-weight: 900;
        }
        .preview-copy {
          display: grid;
          gap: 5px;
          min-width: 0;
        }
        .preview-copy strong {
          overflow-wrap: anywhere;
          font-size: 14px;
        }
        .preview-copy small {
          color: #91a8c2;
          font-size: 11px;
        }
        form {
          display: grid;
          gap: 0;
        }
        label {
          display: grid;
          gap: 7px;
          margin-top: 15px;
          color: #b7c8dc;
          font-size: 12px;
        }
        input:not([type="checkbox"]), textarea {
          box-sizing: border-box;
          width: 100%;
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
        .color-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .color-row input {
          flex: 1;
          min-width: 0;
        }
        .swatch {
          flex: 0 0 35px;
          width: 35px;
          height: 35px;
          border: 1px solid #52677d;
          border-radius: 9px;
        }
        .toggle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 14px;
          border: 1px solid #304761;
          border-radius: 11px;
          background: #081629;
        }
        .toggle-row span {
          display: grid;
          gap: 7px;
        }
        .toggle-row strong {
          color: #edf5ff;
          font-size: 12px;
        }
        .toggle-row small {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }
        .toggle-row input {
          width: 19px;
          height: 19px;
          accent-color: #22d3ee;
          flex-shrink: 0;
        }
        .save-button {
          min-height: 48px;
          width: 100%;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(110deg,#70e8dc,#75a8ff);
          color: #061526;
          font-weight: 900;
          cursor: pointer;
        }
        .notice {
          padding: 13px;
          margin-bottom: 15px;
          border-radius: 10px;
          font-size: 12px;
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
        .footnote {
          padding: 12px 4px;
          color: #8199b4;
          font-size: 10px;
          line-height: 1.7;
        }
        @media(max-width:430px) {
          .hero, .panel { padding: 16px; }
        }
      `}</style>
    </AdminShell>
  );
}
