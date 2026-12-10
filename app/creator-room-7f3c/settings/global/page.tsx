import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";

const COOKIE = "dimension_admin_session";

function verifyToken(token: string, secret: string) {
  const [expiry, signature] = token.split(".");
  if (!expiry || !signature || !/^\d+$/.test(expiry) ||
      Number(expiry) <= Math.floor(Date.now() / 1000)) return false;

  const expected = createHmac("sha256", secret).update(expiry).digest("hex");
  const received = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return received.length === expectedBuffer.length &&
    timingSafeEqual(received, expectedBuffer);
}

async function requireAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  const token = (await cookies()).get(COOKIE)?.value || "";
  if (!secret || !verifyToken(token, secret)) redirect("/creator-room-7f3c");
}

async function saveGlobalSettings(formData: FormData) {
  "use server";
  await requireAdmin();

  const appName = String(formData.get("appName") || "").trim();
  const supportEmail = String(formData.get("supportEmail") || "").trim();
  const defaultLanguage = String(formData.get("defaultLanguage") || "en").trim();
  const timezone = String(formData.get("timezone") || "Asia/Kolkata").trim();
  const pageSize = String(formData.get("pageSize") || "20").trim();
  const publicRegistration = formData.get("publicRegistration") === "on";
  const maintenanceNotice = String(formData.get("maintenanceNotice") || "").trim();

  if (!appName || appName.length > 100) {
    throw new Error("Platform name ১–১০০ অক্ষরের মধ্যে হতে হবে।");
  }

  if (supportEmail && (
    supportEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)
  )) {
    throw new Error("Support email সঠিক নয়।");
  }

  if (!["en", "bn", "hi"].includes(defaultLanguage)) {
    throw new Error("Default language সঠিক নয়।");
  }

  if (!timezone || timezone.length > 80) {
    throw new Error("Timezone সঠিক নয়।");
  }

  try {
    Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    throw new Error("এই Timezone সমর্থিত নয়।");
  }

  if (!["10", "20", "50", "100"].includes(pageSize)) {
    throw new Error("Page size সঠিক নয়।");
  }

  if (maintenanceNotice.length > 1000) {
    throw new Error("Maintenance notice সর্বোচ্চ ১০০০ অক্ষরের হতে পারে।");
  }

  const settings = [
    { key: "globalAppName", value: appName, group: "global" },
    { key: "globalSupportEmail", value: supportEmail, group: "global" },
    { key: "globalDefaultLanguage", value: defaultLanguage, group: "global" },
    { key: "globalTimezone", value: timezone, group: "global" },
    { key: "globalPageSize", value: pageSize, group: "global" },
    {
      key: "globalPublicRegistration",
      value: String(publicRegistration),
      group: "global",
    },
    {
      key: "globalMaintenanceNotice",
      value: maintenanceNotice,
      group: "global",
    },
  ];

  await prisma.$transaction(
    settings.map((setting) =>
      prisma.siteSetting.upsert({
        where: { key: setting.key },
        create: setting,
        update: {
          value: setting.value,
          group: setting.group,
        },
      })
    )
  );

  redirect("/creator-room-7f3c/settings/global");
}

export default async function GlobalSettingsPage() {
  await requireAdmin();

  const records = await prisma.siteSetting.findMany({
    where: { group: "global" },
    select: { key: true, value: true, updatedAt: true },
  });

  const values = new Map(records.map((item) => [item.key, item.value]));

  const appName = values.get("globalAppName") || "Dimension Nexus";
  const supportEmail = values.get("globalSupportEmail") || "";
  const defaultLanguage = values.get("globalDefaultLanguage") || "en";
  const timezone = values.get("globalTimezone") || "Asia/Kolkata";
  const pageSize = values.get("globalPageSize") || "20";
  const publicRegistration =
    values.get("globalPublicRegistration") === "true";
  const maintenanceNotice =
    values.get("globalMaintenanceNotice") || "";

  const lastUpdated = records.length
    ? records.reduce(
        (latest, item) =>
          item.updatedAt > latest ? item.updatedAt : latest,
        records[0].updatedAt
      )
    : null;

  return (
    <AdminShell
      activeGroup="settings"
      title="Global Settings"
      description="Manage platform-wide configuration and preferences."
    >
      <main className="global-page">
        <section className="hero">
          <span className="eyebrow">PLATFORM CONFIGURATION</span>
          <h2>Global Settings</h2>
          <p>
            Dimension Nexus-এর সাধারণ Platform Preferences
            এক জায়গা থেকে পরিচালনা করুন।
          </p>

          <div className="hero-bottom">
            <span>Configuration Records: {records.length}</span>
            <span>
              Last Updated: {lastUpdated
                ? new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(lastUpdated)
                : "Not configured"}
            </span>
          </div>
        </section>

        <form action={saveGlobalSettings}>
          <section className="panel">
            <div className="heading">
              <span className="eyebrow">GENERAL CONFIGURATION</span>
              <h2>Platform Information</h2>
              <p>প্ল্যাটফর্মের সাধারণ পরিচিতি ও যোগাযোগের তথ্য।</p>
            </div>

            <div className="fields">
              <label>
                Platform Name
                <input
                  name="appName"
                  defaultValue={appName}
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Support Email
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue={supportEmail}
                  maxLength={254}
                  placeholder="support@example.com"
                />
              </label>
            </div>
          </section>

          <section className="panel">
            <div className="heading">
              <span className="eyebrow">REGIONAL PREFERENCES</span>
              <h2>Language & Time</h2>
              <p>Default language এবং platform timezone নির্ধারণ করুন।</p>
            </div>

            <div className="fields">
              <label>
                Default Language
                <select name="defaultLanguage" defaultValue={defaultLanguage}>
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>

              <label>
                Timezone
                <input
                  name="timezone"
                  defaultValue={timezone}
                  maxLength={80}
                  required
                  placeholder="Asia/Kolkata"
                />
                <small>উদাহরণ: Asia/Kolkata, UTC, Europe/London</small>
              </label>
            </div>
          </section>

          <section className="panel">
            <div className="heading">
              <span className="eyebrow">ADMIN PREFERENCES</span>
              <h2>Display & Registration</h2>
              <p>Admin listing এবং registration preference সংরক্ষণ করুন।</p>
            </div>

            <label>
              Default Admin List Page Size
              <select name="pageSize" defaultValue={pageSize}>
                <option value="10">10 records</option>
                <option value="20">20 records</option>
                <option value="50">50 records</option>
                <option value="100">100 records</option>
              </select>
            </label>

            <div className="toggle-row">
              <div>
                <strong>Public Registration Preference</strong>
                <p>
                  ভবিষ্যৎ public registration integration-এর জন্য
                  এই preference সংরক্ষণ করা হবে।
                </p>
              </div>
              <input
                type="checkbox"
                name="publicRegistration"
                defaultChecked={publicRegistration}
              />
            </div>
          </section>

          <section className="panel">
            <div className="heading">
              <span className="eyebrow">MAINTENANCE INFORMATION</span>
              <h2>Maintenance Notice</h2>
              <p>
                Maintenance চলাকালে ব্যবহারকারীদের দেখানোর জন্য
                একটি বার্তা সংরক্ষণ করুন।
              </p>
            </div>

            <label>
              Maintenance Notice Text
              <textarea
                name="maintenanceNotice"
                rows={4}
                maxLength={1000}
                defaultValue={maintenanceNotice}
                placeholder="We are improving the platform. Please check back soon."
              />
            </label>
          </section>

          <div className="save-area">
            <button type="submit">Save Global Settings</button>
            <p>পরিবর্তনগুলো ডেটাবেসে সংরক্ষিত হবে।</p>
          </div>
        </form>

        <section className="notice">
          <strong>Important Configuration Notes</strong>
          <ul>
            <li>
              এই পেজে কোনো Password, API Key, Database URL বা
              Environment Secret দেখানো হয় না।
            </li>
            <li>
              Settings সংরক্ষণ হওয়া মানেই সংশ্লিষ্ট Public Website
              Feature চালু হওয়া নয়। Frontend ও Backend Integration
              আলাদাভাবে প্রয়োজন।
            </li>
            <li>
              Public Registration Preference এখনো User Registration
              System-এ প্রয়োগ করা হয়নি।
            </li>
            <li>
              Maintenance Notice সংরক্ষণ করা হচ্ছে; এটি Public
              Maintenance Screen-এর সঙ্গে এখনো যুক্ত নয়।
            </li>
          </ul>
        </section>
      </main>

      <style jsx>{`
        .global-page { max-width: 1000px; margin: 0 auto; color: #eaf4ff; }
        .hero, .panel, .notice {
          padding: 20px;
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }
        .hero { background: linear-gradient(125deg,#10243e,#0b182b); }
        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }
        h2 { margin: 9px 0; font-size: 20px; }
        .hero p, .heading p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }
        .hero-bottom {
          display: grid;
          gap: 7px;
          margin-top: 17px;
          padding-top: 13px;
          border-top: 1px solid #29445d;
          color: #91a8c2;
          font-size: 10px;
        }
        .panel { margin-top: 17px; }
        .heading { margin-bottom: 16px; }
        .heading p { margin: 5px 0 0; }
        .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
        label {
          display: grid;
          gap: 7px;
          color: #c8d8e9;
          font-size: 11px;
          font-weight: 700;
        }
        input:not([type="checkbox"]), select, textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid #304963;
          border-radius: 9px;
          background: #081729;
          color: #eaf4ff;
          font: inherit;
          font-size: 12px;
        }
        textarea { resize: vertical; line-height: 1.6; }
        input:focus, select:focus, textarea:focus {
          outline: 1px solid #22d3ee;
          border-color: #22d3ee;
        }
        label small { color: #7892ad; font-size: 10px; font-weight: 400; }
        .toggle-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-top: 17px;
          padding: 14px;
          border: 1px solid #29445d;
          border-radius: 11px;
          background: #09182a;
        }
        .toggle-row strong { color: #dcecff; font-size: 12px; }
        .toggle-row p {
          margin: 5px 0 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }
        .toggle-row input {
          width: 19px;
          height: 19px;
          flex-shrink: 0;
          accent-color: #0891b2;
        }
        .save-area {
          display: grid;
          justify-items: start;
          gap: 8px;
          margin-top: 18px;
        }
        button {
          width: 100%;
          min-height: 45px;
          border: 0;
          border-radius: 10px;
          background: #0891b2;
          color: white;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .save-area p { margin: 0; color: #7892ad; font-size: 10px; }
        .notice {
          margin-top: 18px;
          border-color: #6b5230;
          background: #292317;
        }
        .notice strong { color: #f5c875; font-size: 11px; }
        .notice ul {
          display: grid;
          gap: 9px;
          padding-left: 18px;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }
        @media(max-width: 480px) {
          .hero, .panel, .notice { padding: 15px; }
          .fields { grid-template-columns: 1fr; }
        }
      `}</style>
    </AdminShell>
  );
}
