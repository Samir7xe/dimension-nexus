
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const PAGE_PATH = "/creator-room-7f3c/settings/global";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function getValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function saveGlobalSettings(formData: FormData) {
  "use server";

  await requireAdmin();

  const appName = getValue(formData, "appName");
  const supportEmail = getValue(formData, "supportEmail");
  const defaultLanguage = getValue(formData, "defaultLanguage");
  const timezone = getValue(formData, "timezone");
  const pageSize = getValue(formData, "pageSize");
  const maintenanceNotice = getValue(formData, "maintenanceNotice");
  const publicRegistration = formData.get("publicRegistration") === "on";

  if (!appName || appName.length > 100) {
    redirect(`${PAGE_PATH}?error=app-name`);
  }

  if (
    supportEmail &&
    (supportEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail))
  ) {
    redirect(`${PAGE_PATH}?error=email`);
  }

  if (!["en", "bn", "hi"].includes(defaultLanguage)) {
    redirect(`${PAGE_PATH}?error=language`);
  }

  if (!timezone || timezone.length > 80) {
    redirect(`${PAGE_PATH}?error=timezone`);
  }

  try {
    Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    redirect(`${PAGE_PATH}?error=timezone`);
  }

  if (!["10", "20", "50", "100"].includes(pageSize)) {
    redirect(`${PAGE_PATH}?error=page-size`);
  }

  if (maintenanceNotice.length > 1000) {
    redirect(`${PAGE_PATH}?error=notice`);
  }

  const settings = [
    { key: "globalAppName", value: appName },
    { key: "globalSupportEmail", value: supportEmail },
    { key: "globalDefaultLanguage", value: defaultLanguage },
    { key: "globalTimezone", value: timezone },
    { key: "globalPageSize", value: pageSize },
    {
      key: "globalPublicRegistration",
      value: String(publicRegistration),
    },
    {
      key: "globalMaintenanceNotice",
      value: maintenanceNotice,
    },
  ];

  try {
    await prisma.$transaction(
      settings.map((setting) =>
        prisma.siteSetting.upsert({
          where: { key: setting.key },
          create: {
            ...setting,
            group: "global",
          },
          update: {
            value: setting.value,
            group: "global",
          },
        })
      )
    );
  } catch {
    redirect(`${PAGE_PATH}?error=save-failed`);
  }

  revalidatePath(PAGE_PATH);
  redirect(`${PAGE_PATH}?success=saved`);
}

export default async function GlobalSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;

  const records = await prisma.siteSetting.findMany({
    where: { group: "global" },
    select: {
      key: true,
      value: true,
      updatedAt: true,
    },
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

  const errorMessages: Record<string, string> = {
    "app-name": "Platform Name ১–১০০ অক্ষরের মধ্যে হতে হবে।",
    email: "Support Email সঠিকভাবে লিখুন।",
    language: "নির্বাচিত Language গ্রহণযোগ্য নয়।",
    timezone: "Timezone সঠিক নয়। উদাহরণ: Asia/Kolkata",
    "page-size": "Page Size-এর একটি বৈধ অপশন নির্বাচন করুন।",
    notice: "Maintenance Notice সর্বোচ্চ ১০০০ অক্ষরের হতে পারে।",
    "save-failed": "Settings সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
  };

  return (
    <AdminShell
      activeGroup="settings"
      title="Global Settings"
      description="Manage platform-wide configuration and preferences."
    >
      <main className="global-page">
        <section className="hero">
          <div className="hero-main">
            <div className="eyebrow">
              <span className="live-dot" />
              SYSTEM CONFIGURATION
            </div>
            <h1>Global Settings</h1>
            <p>
              Dimension Nexus-এর মূল Platform Preferences,
              Regional Settings এবং General Configuration
              এখান থেকে পরিচালনা করুন।
            </p>
          </div>

          <div className="hero-icon">
            <span>⚙</span>
          </div>

          <div className="hero-footer">
            <div>
              <span>CONFIGURATION RECORDS</span>
              <strong>{records.length}</strong>
            </div>
            <div>
              <span>LAST UPDATED</span>
              <strong>
                {lastUpdated
                  ? new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(lastUpdated)
                  : "Not configured"}
              </strong>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="feedback error" role="alert">
            <span className="feedback-icon">!</span>
            <div>
              <strong>Unable to save settings</strong>
              <p>
                {errorMessages[params.error] ||
                  "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।"}
              </p>
            </div>
          </div>
        )}

        {params.success === "saved" && (
          <div className="feedback success" role="status">
            <span className="feedback-icon">✓</span>
            <div>
              <strong>Settings saved successfully</strong>
              <p>আপনার Global Settings ডেটাবেসে সংরক্ষণ করা হয়েছে।</p>
            </div>
          </div>
        )}

        <form action={saveGlobalSettings} className="settings-form">
          <section className="settings-section">
            <div className="section-heading">
              <div className="section-icon cyan">◈</div>
              <div>
                <span className="section-kicker">01 / GENERAL</span>
                <h2>Platform Information</h2>
                <p>প্ল্যাটফর্মের পরিচিতি এবং Support Contact।</p>
              </div>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Platform Name <b>*</b></span>
                <input
                  name="appName"
                  defaultValue={appName}
                  maxLength={100}
                  required
                  placeholder="Dimension Nexus"
                />
                <small>সর্বোচ্চ ১০০ অক্ষর।</small>
              </label>

              <label className="field">
                <span>Support Email</span>
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue={supportEmail}
                  maxLength={254}
                  placeholder="support@example.com"
                />
                <small>ব্যবহারকারীদের Support Contact Email।</small>
              </label>
            </div>
          </section>

          <section className="settings-section">
            <div className="section-heading">
              <div className="section-icon blue">◎</div>
              <div>
                <span className="section-kicker">02 / REGIONAL</span>
                <h2>Language & Time</h2>
                <p>Default Language এবং Platform Timezone।</p>
              </div>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Default Language</span>
                <select
                  name="defaultLanguage"
                  defaultValue={defaultLanguage}
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                  <option value="hi">हिन्दी</option>
                </select>
                <small>Platform-এর Default Language Preference।</small>
              </label>

              <label className="field">
                <span>Timezone</span>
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

          <section className="settings-section">
            <div className="section-heading">
              <div className="section-icon purple">▦</div>
              <div>
                <span className="section-kicker">03 / ADMIN PREFERENCES</span>
                <h2>Display & Registration</h2>
                <p>Admin Listing এবং Registration Preference।</p>
              </div>
            </div>

            <label className="field">
              <span>Default Admin List Page Size</span>
              <select name="pageSize" defaultValue={pageSize}>
                <option value="10">10 Records</option>
                <option value="20">20 Records</option>
                <option value="50">50 Records</option>
                <option value="100">100 Records</option>
              </select>
              <small>Admin listing-এর জন্য সংরক্ষিত Default Preference।</small>
            </label>

            <div className="preference-card">
              <div className="preference-copy">
                <span className="preference-title">
                  Public Registration Preference
                </span>
                <p>
                  ভবিষ্যৎ Public Registration Integration-এর জন্য
                  এই Preference সংরক্ষণ করুন।
                </p>
                <span className="preference-warning">
                  Preference only — Registration System-এ এখনো প্রয়োগ করা হয়নি।
                </span>
              </div>

              <label className="switch">
                <input
                  type="checkbox"
                  name="publicRegistration"
                  defaultChecked={publicRegistration}
                />
                <span className="switch-track" />
              </label>
            </div>
          </section>

          <section className="settings-section">
            <div className="section-heading">
              <div className="section-icon orange">▤</div>
              <div>
                <span className="section-kicker">04 / MAINTENANCE</span>
                <h2>Maintenance Notice</h2>
                <p>Maintenance সংক্রান্ত বার্তা সংরক্ষণ করুন।</p>
              </div>
            </div>

            <label className="field">
              <span>Maintenance Notice Text</span>
              <textarea
                name="maintenanceNotice"
                rows={5}
                maxLength={1000}
                defaultValue={maintenanceNotice}
                placeholder="We are improving the platform. Please check back soon."
              />
              <small>সর্বোচ্চ ১০০০ অক্ষর।</small>
            </label>

            <div className="maintenance-info">
              <span>i</span>
              <p>
                এই বার্তাটি বর্তমানে ডেটাবেসে সংরক্ষণ করা হবে।
                Public Maintenance Screen-এর সঙ্গে এটি যুক্ত নয়।
              </p>
            </div>
          </section>

          <section className="save-panel">
            <div>
              <strong>Save Platform Configuration</strong>
              <p>আপনার পরিবর্তনগুলো সংরক্ষণ করতে নিচের বাটনে চাপ দিন।</p>
            </div>
            <button type="submit">
              <span>Save Global Settings</span>
              <span className="save-check">✓</span>
            </button>
          </section>
        </form>

        <section className="security-note">
          <div className="security-symbol">i</div>
          <div>
            <strong>Configuration & Security Information</strong>
            <ul>
              <li>
                Password, API Key, Database URL বা Environment Secret
                এই পেজে দেখানো হয় না।
              </li>
              <li>
                Settings সংরক্ষণ হওয়া মানেই সংশ্লিষ্ট Website Feature
                স্বয়ংক্রিয়ভাবে চালু হওয়া নয়।
              </li>
              <li>
                Public Registration Preference এখনো Registration System-এ
                প্রয়োগ করা হয়নি।
              </li>
              <li>
                Maintenance Notice সংরক্ষিত হচ্ছে, কিন্তু Public
                Maintenance Screen-এর সঙ্গে Integration বাকি রয়েছে।
              </li>
            </ul>
          </div>
        </section>
      </main>

      <style>{`
        .global-page {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          padding-bottom: 30px;
          color: #eaf4ff;
        }

        .hero {
          position: relative;
          overflow: hidden;
          padding: 25px;
          border: 1px solid #28506b;
          border-radius: 19px;
          background:
            radial-gradient(circle at 90% 10%, #16445b 0, transparent 36%),
            linear-gradient(130deg, #142d49, #0a192c 75%);
        }

        .hero-main {
          position: relative;
          z-index: 1;
          max-width: 690px;
        }

        .eyebrow,
        .section-kicker {
          color: #36d8e9;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #36d8e9;
          box-shadow: 0 0 12px #36d8e9;
        }

        .hero h1 {
          margin: 13px 0 9px;
          font-size: clamp(23px, 4vw, 30px);
          letter-spacing: -.7px;
        }

        .hero-main p {
          max-width: 570px;
          margin: 0;
          color: #9bb1c9;
          font-size: 12px;
          line-height: 1.8;
        }

        .hero-icon {
          position: absolute;
          top: 25px;
          right: 25px;
          display: grid;
          place-items: center;
          width: 58px;
          height: 58px;
          border: 1px solid #2b6077;
          border-radius: 16px;
          background: #102e43;
          color: #43d9e8;
          font-size: 28px;
        }

        .hero-footer {
          display: flex;
          flex-wrap: wrap;
          gap: 25px;
          margin-top: 23px;
          padding-top: 15px;
          border-top: 1px solid #29445d;
        }

        .hero-footer div {
          display: grid;
          gap: 6px;
        }

        .hero-footer span {
          color: #7795b0;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .hero-footer strong {
          color: #dcecff;
          font-size: 11px;
          font-weight: 700;
        }

        .feedback {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          margin-top: 15px;
          padding: 14px;
          border-radius: 12px;
        }

        .feedback.error {
          border: 1px solid #824352;
          background: #351d2a;
          color: #ffb8c2;
        }

        .feedback.success {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .feedback-icon {
          display: grid;
          place-items: center;
          width: 27px;
          height: 27px;
          flex-shrink: 0;
          border-radius: 8px;
          background: #ffffff12;
          font-weight: 900;
        }

        .feedback strong {
          font-size: 12px;
        }

        .feedback p {
          margin: 5px 0 0;
          font-size: 10px;
          line-height: 1.7;
        }

        .settings-form {
          display: grid;
          gap: 16px;
          margin-top: 18px;
        }

        .settings-section {
          padding: 20px;
          border: 1px solid #263e57;
          border-radius: 16px;
          background: #0d1c30;
        }

        .section-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 19px;
        }

        .section-icon {
          display: grid;
          place-items: center;
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 12px;
          font-size: 19px;
        }

        .section-icon.cyan {
          background: #123847;
          color: #36d8e9;
        }

        .section-icon.blue {
          background: #1a2d4b;
          color: #9abaff;
        }

        .section-icon.purple {
          background: #2b2549;
          color: #c0adff;
        }

        .section-icon.orange {
          background: #3b2c1c;
          color: #f1c47c;
        }

        .section-heading h2 {
          margin: 5px 0 4px;
          font-size: 16px;
        }

        .section-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .field-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .field {
          display: grid;
          gap: 8px;
          min-width: 0;
        }

        .field > span {
          color: #c8d8e9;
          font-size: 11px;
          font-weight: 800;
        }

        .field > span b {
          color: #f0a5ae;
        }

        .field input,
        .field select,
        .field textarea {
          box-sizing: border-box;
          width: 100%;
          min-height: 44px;
          padding: 12px;
          border: 1px solid #304963;
          border-radius: 9px;
          outline: none;
          background: #081729;
          color: #eaf4ff;
          font: inherit;
          font-size: 11px;
        }

        .field textarea {
          resize: vertical;
          line-height: 1.7;
        }

        .field input:focus,
        .field select:focus,
        .field textarea:focus {
          border-color: #36d8e9;
          box-shadow: 0 0 0 2px #36d8e91a;
        }

        .field small {
          color: #718ba6;
          font-size: 9px;
          font-weight: 400;
          line-height: 1.5;
        }

        .preference-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-top: 17px;
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #09182a;
        }

        .preference-copy {
          min-width: 0;
        }

        .preference-title {
          color: #dcecff;
          font-size: 12px;
          font-weight: 800;
        }

        .preference-copy p {
          margin: 6px 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .preference-warning {
          color: #e5bd7b;
          font-size: 9px;
          line-height: 1.5;
        }

        .switch {
          position: relative;
          display: inline-flex;
          width: 45px;
          height: 25px;
          flex-shrink: 0;
          cursor: pointer;
        }

        .switch input {
          position: absolute;
          width: 1px;
          height: 1px;
          opacity: 0;
        }

        .switch-track {
          position: absolute;
          inset: 0;
          border: 1px solid #43546a;
          border-radius: 30px;
          background: #26364a;
          transition: .2s ease;
        }

        .switch-track::before {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 17px;
          height: 17px;
          border-radius: 50%;
          background: #a9b9ca;
          content: "";
          transition: .2s ease;
        }

        .switch input:checked + .switch-track {
          border-color: #168ba5;
          background: #087d98;
        }

        .switch input:checked + .switch-track::before {
          transform: translateX(19px);
          background: #ffffff;
        }

        .switch input:focus-visible + .switch-track {
          outline: 2px solid #36d8e9;
          outline-offset: 3px;
        }

        .maintenance-info {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          margin-top: 13px;
          padding: 11px;
          border: 1px solid #29445d;
          border-radius: 9px;
          background: #0a192b;
        }

        .maintenance-info span {
          display: grid;
          place-items: center;
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          border-radius: 6px;
          background: #123847;
          color: #36d8e9;
          font-size: 11px;
          font-weight: 900;
        }

        .maintenance-info p {
          margin: 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.7;
        }

        .save-panel {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
          padding: 19px;
          border: 1px solid #285064;
          border-radius: 15px;
          background: linear-gradient(120deg, #102638, #0d1c30);
        }

        .save-panel strong {
          color: #eaf4ff;
          font-size: 13px;
        }

        .save-panel p {
          margin: 6px 0 0;
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .save-panel button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 11px;
          min-height: 45px;
          padding: 0 17px;
          border: 0;
          border-radius: 10px;
          background: linear-gradient(110deg, #72e5db, #76a9ff);
          color: #061526;
          font-size: 11px;
          font-weight: 900;
          cursor: pointer;
        }

        .save-check {
          display: grid;
          place-items: center;
          width: 21px;
          height: 21px;
          border-radius: 7px;
          background: #06152620;
        }

        .security-note {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-top: 19px;
          padding: 17px;
          border: 1px solid #6b5230;
          border-radius: 14px;
          background: #292317;
        }

        .security-symbol {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          flex-shrink: 0;
          border-radius: 9px;
          background: #49361e;
          color: #f5c875;
          font-weight: 900;
        }

        .security-note strong {
          color: #f5c875;
          font-size: 11px;
        }

        .security-note ul {
          display: grid;
          gap: 8px;
          margin: 9px 0 0;
          padding-left: 17px;
          color: #d2c2a5;
          font-size: 10px;
          line-height: 1.8;
        }

        @media (max-width: 650px) {
          .field-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 480px) {
          .hero,
          .settings-section {
            padding: 16px;
          }

          .hero-icon {
            top: 17px;
            right: 17px;
            width: 44px;
            height: 44px;
            font-size: 21px;
          }

          .hero-main {
            padding-right: 42px;
          }

          .hero-footer {
            gap: 16px;
          }

          .hero-footer strong {
            font-size: 10px;
          }

          .section-icon {
            width: 37px;
            height: 37px;
          }

          .save-panel {
            align-items: stretch;
          }

          .save-panel button {
            width: 100%;
          }
        }
      `}</style>
    </AdminShell>
  );
}
