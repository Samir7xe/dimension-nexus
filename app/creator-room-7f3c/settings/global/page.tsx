
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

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
  const publicRegistration =
    formData.get("publicRegistration") === "on";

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
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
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
          create: { ...setting, group: "global" },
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
            <span className="eyebrow">SYSTEM CONFIGURATION</span>
            <h2>Global Settings</h2>
            <p>
              Dimension Nexus-এর মূল Platform Preferences,
              Regional Settings এবং General Configuration
              এখান থেকে পরিচালনা করুন।
            </p>
          </div>

          <div className="hero-icon" aria-hidden="true">⚙</div>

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
                      timeZone: "Asia/Kolkata",
                    }).format(lastUpdated)
                  : "Not configured"}
              </strong>
            </div>
          </div>
        </section>

        {params.error && (
          <div className="feedback error" role="alert">
            <strong>Unable to save settings</strong>
            <p>
              {errorMessages[params.error] ||
                "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।"}
            </p>
          </div>
        )}

        {params.success === "saved" && (
          <div className="feedback success" role="status">
            <strong>✓ Settings saved successfully</strong>
            <p>আপনার Global Settings ডেটাবেসে সংরক্ষণ করা হয়েছে।</p>
          </div>
        )}

        <form action={saveGlobalSettings} className="settings-form">
          <section className="settings-section">
            <div className="section-heading">
              <span className="section-icon">◈</span>
              <div>
                <small>01 / GENERAL</small>
                <h3>Platform Information</h3>
                <p>প্ল্যাটফর্মের পরিচিতি এবং Support Contact।</p>
              </div>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Platform Name *</span>
                <input
                  name="appName"
                  defaultValue={appName}
                  maxLength={100}
                  required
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
              <span className="section-icon">◎</span>
              <div>
                <small>02 / REGIONAL</small>
                <h3>Language & Time</h3>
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
              <span className="section-icon">▦</span>
              <div>
                <small>03 / ADMIN PREFERENCES</small>
                <h3>Display & Registration</h3>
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
            </label>

            <label className="preference-card">
              <span>
                <strong>Public Registration Preference</strong>
                <small>
                  ভবিষ্যৎ Public Registration Integration-এর জন্য
                  এই Preference সংরক্ষণ করুন।
                </small>
                <em>
                  Preference only — Registration System-এ এখনো
                  প্রয়োগ করা হয়নি।
                </em>
              </span>

              <input
                type="checkbox"
                name="publicRegistration"
                defaultChecked={publicRegistration}
              />
            </label>
          </section>

          <section className="settings-section">
            <div className="section-heading">
              <span className="section-icon">▤</span>
              <div>
                <small>04 / MAINTENANCE</small>
                <h3>Maintenance Notice</h3>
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

            <p className="info-note">
              এই বার্তাটি বর্তমানে ডেটাবেসে সংরক্ষণ হবে।
              Public Maintenance Screen-এর সঙ্গে এটি এখনো যুক্ত নয়।
            </p>
          </section>

          <section className="save-panel">
            <div>
              <strong>Save Platform Configuration</strong>
              <p>আপনার পরিবর্তনগুলো সংরক্ষণ করুন।</p>
            </div>
            <button type="submit">Save Global Settings ✓</button>
          </section>
        </form>

        <section className="security-note">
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
        </section>
      </main>

      <style>{`
        .global-page{width:100%;max-width:1050px;margin:auto;padding-bottom:30px;color:#eaf4ff}
        .hero{position:relative;overflow:hidden;padding:25px;border:1px solid #28506b;border-radius:19px;background:radial-gradient(circle at 90% 10%,#16445b 0,transparent 36%),linear-gradient(130deg,#142d49,#0a192c 75%)}
        .hero-main{max-width:690px;padding-right:65px}
        .eyebrow,.section-heading small{color:#36d8e9;font-size:10px;font-weight:800;letter-spacing:1.4px}
        .hero h2{margin:13px 0 9px;font-size:clamp(23px,4vw,30px)}
        .hero-main p,.section-heading p{margin:0;color:#9bb1c9;font-size:12px;line-height:1.8}
        .hero-icon{position:absolute;top:25px;right:25px;display:grid;place-items:center;width:58px;height:58px;border:1px solid #2b6077;border-radius:16px;background:#102e43;color:#43d9e8;font-size:28px}
        .hero-footer{display:flex;flex-wrap:wrap;gap:25px;margin-top:23px;padding-top:15px;border-top:1px solid #29445d}
        .hero-footer div{display:grid;gap:6px}.hero-footer span{color:#7795b0;font-size:8px;font-weight:800;letter-spacing:1px}.hero-footer strong{color:#dcecff;font-size:11px}
        .feedback{margin-top:15px;padding:14px;border-radius:12px;font-size:12px}.feedback p{margin:5px 0 0;font-size:11px;line-height:1.6}.feedback.error{border:1px solid #824352;background:#351d2a;color:#ffb8c2}.feedback.success{border:1px solid #286b5b;background:#10372f;color:#8af0c9}
        .settings-form{display:grid;gap:16px;margin-top:18px}
        .settings-section{padding:20px;border:1px solid #263e57;border-radius:16px;background:#0d1c30}
        .section-heading{display:flex;align-items:center;gap:12px;margin-bottom:19px}
        .section-icon{display:grid;place-items:center;width:42px;height:42px;flex-shrink:0;border-radius:12px;background:#123847;color:#36d8e9;font-size:19px}
        .section-heading h3{margin:5px 0 4px;font-size:16px}
        .section-heading p{font-size:10px}
        .field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        .field{display:grid;gap:8px;min-width:0}
        .field>span{color:#c8d8e9;font-size:11px;font-weight:800}
        .field input,.field select,.field textarea{box-sizing:border-box;width:100%;min-height:44px;padding:12px;border:1px solid #304963;border-radius:9px;outline:none;background:#081729;color:#eaf4ff;font:inherit;font-size:11px}
        .field textarea{resize:vertical;line-height:1.7}
        .field input:focus,.field select:focus,.field textarea:focus{border-color:#36d8e9;box-shadow:0 0 0 2px #36d8e91a}
        .field small{color:#718ba6;font-size:9px;line-height:1.5}
        .preference-card{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:17px;padding:15px;border:1px solid #29445d;border-radius:12px;background:#09182a;cursor:pointer}
        .preference-card>span{display:grid;gap:6px}.preference-card strong{color:#dcecff;font-size:12px}.preference-card small{color:#91a8c2;font-size:10px;line-height:1.6}.preference-card em{color:#e5bd7b;font-size:9px;font-style:normal}
        .preference-card input{width:20px;height:20px;accent-color:#22c8d8;flex-shrink:0}
        .info-note{margin:13px 0 0;padding:11px;border:1px solid #29445d;border-radius:9px;background:#0a192b;color:#91a8c2;font-size:10px;line-height:1.7}
        .save-panel{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:15px;padding:19px;border:1px solid #285064;border-radius:15px;background:linear-gradient(120deg,#102638,#0d1c30)}
        .save-panel strong{color:#eaf4ff;font-size:13px}.save-panel p{margin:6px 0 0;color:#91a8c2;font-size:10px}
        .save-panel button{min-height:45px;padding:0 18px;border:0;border-radius:10px;background:linear-gradient(110deg,#72e5db,#76a9ff);color:#061526;font-size:11px;font-weight:900;cursor:pointer}
        .security-note{margin-top:19px;padding:17px;border:1px solid #6b5230;border-radius:14px;background:#292317}
        .security-note strong{color:#f5c875;font-size:11px}.security-note ul{display:grid;gap:8px;margin:9px 0 0;padding-left:17px;color:#d2c2a5;font-size:10px;line-height:1.8}
        @media(max-width:650px){.field-grid{grid-template-columns:1fr}}
        @media(max-width:480px){.hero,.settings-section{padding:16px}.hero-icon{top:17px;right:17px;width:44px;height:44px;font-size:21px}.hero-main{padding-right:42px}.hero-footer{gap:16px}.hero-footer strong{font-size:10px}.section-icon{width:37px;height:37px}.save-panel{align-items:stretch}.save-panel button{width:100%}}
      `}</style>
    </AdminShell>
  );
}
