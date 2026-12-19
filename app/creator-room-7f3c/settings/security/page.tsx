
import { redirect } from "next/navigation";
import AdminShell from "../../admin-shell";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function formatDuration(seconds: number) {
  if (seconds <= 0) return "Expired";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function Status({ ready, label }: { ready: boolean; label?: string }) {
  return (
    <span
      className={`rounded-full border px-3 py-1 text-[10px] font-bold ${
        ready
          ? "border-emerald-700/60 bg-emerald-950/40 text-emerald-300"
          : "border-amber-700/60 bg-amber-950/40 text-amber-300"
      }`}
    >
      {label || (ready ? "Configured" : "Check Required")}
    </span>
  );
}

export default async function SecurityCenterPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const now = Math.floor(Date.now() / 1000);
  const remainingSeconds = Math.max(0, session.expiresAt - now);

  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  );

  const [
    totalEvents,
    failedEvents,
    successfulEvents,
    events,
    superAdmins,
    admins,
    editors,
    supportUsers,
    totalAdminAccounts,
    activeAdminAccounts,
  ] = await Promise.all([
    prisma.securityEvent.count(),

    prisma.securityEvent.count({
      where: {
        success: false,
        createdAt: { gte: sevenDaysAgo },
      },
    }),

    prisma.securityEvent.count({
      where: {
        success: true,
        createdAt: { gte: sevenDaysAgo },
      },
    }),

    prisma.securityEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        eventType: true,
        description: true,
        success: true,
        createdAt: true,
      },
    }),

    prisma.adminAccount.count({
      where: { role: "SUPER_ADMIN" },
    }),

    prisma.adminAccount.count({
      where: { role: "ADMIN" },
    }),

    prisma.adminAccount.count({
      where: { role: "EDITOR" },
    }),

    prisma.adminAccount.count({
      where: { role: "SUPPORT" },
    }),

    prisma.adminAccount.count(),

    prisma.adminAccount.count({
      where: { isActive: true },
    }),
  ]);

  const checks = [
    {
      name: "Admin Session Secret",
      description:
        "Session signing secret must contain at least 32 characters.",
      ready: (process.env.ADMIN_SESSION_SECRET || "").length >= 32,
    },
    {
      name: "Admin Email Allowlist",
      description:
        "Authorized administrator email configuration.",
      ready: Boolean(process.env.ADMIN_EMAILS?.trim()),
    },
    {
      name: "Admin Password",
      description:
        "Admin password configuration is present.",
      ready: Boolean(process.env.ADMIN_PASSWORD?.trim()),
    },
    {
      name: "Resend API Key",
      description:
        "Email service API key is configured.",
      ready: Boolean(process.env.RESEND_API_KEY?.trim()),
    },
    {
      name: "Resend Sender Email",
      description:
        "Verified sender address is configured.",
      ready: Boolean(process.env.RESEND_FROM_EMAIL?.trim()),
    },
    {
      name: "Production Secure Cookies",
      description:
        "Production deployment enables Secure cookies.",
      ready: process.env.NODE_ENV === "production",
    },
  ];

  const configuredCount = checks.filter(
    (item) => item.ready
  ).length;

  const roles = [
    { name: "SUPER ADMIN", count: superAdmins },
    { name: "ADMIN", count: admins },
    { name: "EDITOR", count: editors },
    { name: "SUPPORT", count: supportUsers },
  ];

  return (
    <AdminShell
      activeGroup="settings"
      title="Security Center"
      description="Admin security, session protection, roles and security activity."
    >
      <main className="mx-auto w-full max-w-5xl space-y-5 text-slate-100">
        <section className="rounded-2xl border border-cyan-800/50 bg-gradient-to-br from-[#10243e] to-[#09182b] p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-extrabold tracking-[1.6px] text-cyan-300">
                PLATFORM SECURITY
              </p>

              <h2 className="mt-2 text-xl font-bold text-white">
                Security Overview
              </h2>

              <p className="mt-2 max-w-xl text-xs leading-6 text-slate-400">
                Admin login configuration, active session policy,
                role distribution এবং recorded Security Events
                পর্যবেক্ষণ করুন।
              </p>
            </div>

            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-cyan-700/60 bg-cyan-950/50 text-xs font-black text-cyan-300">
              SEC
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-700/70 bg-slate-950/40 p-4">
              <p className="text-[10px] text-slate-400">
                Configuration Checks
              </p>
              <p className="mt-2 text-2xl font-extrabold text-cyan-300">
                {configuredCount}/{checks.length}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                Passed checks
              </p>
            </div>

            <div className="rounded-xl border border-slate-700/70 bg-slate-950/40 p-4">
              <p className="text-[10px] text-slate-400">
                Recorded Events
              </p>
              <p className="mt-2 text-2xl font-extrabold text-cyan-300">
                {totalEvents.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                All time
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-[10px] font-extrabold tracking-widest text-cyan-300">
            AUTHENTICATION
          </p>

          <h2 className="mt-2 text-lg font-bold text-white">
            Current Admin Session
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">
                Signed-in Admin
              </p>
              <p className="mt-2 break-all text-sm font-semibold text-white">
                {session.email}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">
                Session Remaining
              </p>
              <p className="mt-2 text-lg font-bold text-cyan-300">
                {formatDuration(remainingSeconds)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">
                Session Issued
              </p>
              <p className="mt-2 text-sm text-slate-200">
                {formatDate(new Date(session.issuedAt * 1000))}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">
                Session Expiry
              </p>
              <p className="mt-2 text-sm text-slate-200">
                {formatDate(new Date(session.expiresAt * 1000))}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-800/50 bg-emerald-950/20 p-4">
            <div>
              <p className="text-sm font-semibold text-emerald-300">
                Session Cookie Protection
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                HttpOnly এবং SameSite Strict cookie policy
                বর্তমান Admin Auth implementation-এ ব্যবহৃত।
              </p>
            </div>

            <Status ready={true} label="Implemented" />
          </div>

          <p className="mt-3 text-xs leading-5 text-slate-400">
            বর্তমান Session Duration: ৮ ঘণ্টা। Trusted Browser
            Cookie-এর মেয়াদ ২৪ ঘণ্টা। Password verification
            প্রতিটি Login-এ প্রয়োজন।
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-[10px] font-extrabold tracking-widest text-cyan-300">
            CONFIGURATION
          </p>

          <h2 className="mt-2 text-lg font-bold text-white">
            Security Checks
          </h2>

          <p className="mt-1 text-xs leading-6 text-slate-400">
            Environment Variable-এর উপস্থিতি যাচাই করা হচ্ছে।
            কোনো Password, API Key বা Secret Value প্রকাশ করা হয় না।
          </p>

          <div className="mt-4 space-y-3">
            {checks.map((check) => (
              <article
                key={check.name}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-white">
                    {check.name}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    {check.description}
                  </p>
                </div>

                <Status ready={check.ready} />
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-[10px] font-extrabold tracking-widest text-cyan-300">
            ROLES & PERMISSIONS
          </p>

          <h2 className="mt-2 text-lg font-bold text-white">
            Admin Role Overview
          </h2>

          <p className="mt-1 text-xs leading-6 text-slate-400">
            Database-এ সংরক্ষিত Admin Account এবং তাদের Role-এর
            সংখ্যা। এটি Role Distribution; প্রতিটি API-তে
            Permission Enforcement আলাদাভাবে যাচাই করতে হবে।
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">
                Total Admin Accounts
              </p>
              <p className="mt-2 text-2xl font-bold text-white">
                {totalAdminAccounts}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs text-slate-400">
                Active Accounts
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-300">
                {activeAdminAccounts}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {roles.map((role) => (
              <article
                key={role.name}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <p className="text-[10px] font-bold tracking-wider text-slate-400">
                  {role.name}
                </p>
                <p className="mt-2 text-xl font-extrabold text-cyan-300">
                  {role.count}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Accounts
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-[10px] font-extrabold tracking-widest text-cyan-300">
            PROTECTION STATUS
          </p>

          <h2 className="mt-2 text-lg font-bold text-white">
            Rate Limiting & Threat Protection
          </h2>

          <div className="mt-4 rounded-xl border border-amber-800/50 bg-amber-950/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-amber-300">
                  Global API Rate Limiting
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  বর্তমান repository inspection-এ সব API-এর জন্য
                  কার্যকর Global Rate Limiter পাওয়া যায়নি।
                </p>
              </div>

              <Status ready={false} label="Not Verified" />
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-sm font-semibold text-white">
              Permission Enforcement
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Role সংরক্ষণের ব্যবস্থা আছে। কিন্তু শুধু Role
              সংরক্ষিত থাকলেই API Permission Enforcement
              নিশ্চিত হয় না।
            </p>
            <div className="mt-3">
              <Status ready={false} label="Requires API Audit" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-[10px] font-extrabold tracking-widest text-cyan-300">
            LAST 7 DAYS
          </p>

          <h2 className="mt-2 text-lg font-bold text-white">
            Security Activity
          </h2>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <article className="rounded-xl border border-emerald-800/50 bg-emerald-950/20 p-4">
              <p className="text-[10px] font-bold text-emerald-300">
                SUCCESSFUL EVENTS
              </p>
              <p className="mt-2 text-2xl font-extrabold text-white">
                {successfulEvents.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Last 7 days
              </p>
            </article>

            <article className="rounded-xl border border-red-800/50 bg-red-950/20 p-4">
              <p className="text-[10px] font-bold text-red-300">
                FAILED EVENTS
              </p>
              <p className="mt-2 text-2xl font-extrabold text-white">
                {failedEvents.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Last 7 days
              </p>
            </article>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-[10px] font-extrabold tracking-widest text-cyan-300">
            SECURITY AUDIT
          </p>

          <h2 className="mt-2 text-lg font-bold text-white">
            Recent Security Events
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            সর্বশেষ ৫০টি সংরক্ষিত Security Event।
          </p>

          {events.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-7 text-center">
              <p className="font-semibold text-white">
                No Security Events Yet
              </p>
              <p className="mt-2 text-xs text-slate-400">
                এখনো কোনো Security Event database-এ রেকর্ড করা হয়নি।
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          event.success
                            ? "bg-emerald-400"
                            : "bg-red-400"
                        }`}
                      />
                      <h3 className="break-all text-sm font-semibold text-white">
                        {event.eventType}
                      </h3>
                    </div>

                    <Status
                      ready={event.success}
                      label={event.success ? "Success" : "Failed"}
                    />
                  </div>

                  <p className="mt-3 break-words text-xs leading-6 text-slate-400">
                    {event.description || "No additional description."}
                  </p>

                  <div className="mt-3 border-t border-slate-800 pt-3">
                    <time className="text-[10px] text-slate-500">
                      {formatDate(event.createdAt)}
                    </time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-amber-800/50 bg-amber-950/20 p-5">
          <h2 className="font-semibold text-amber-300">
            Security Implementation Notice
          </h2>

          <p className="mt-2 text-xs leading-6 text-slate-300">
            এই পেজ Configuration এবং Security Activity পর্যবেক্ষণ
            করে। এটি নিজে থেকে Rate Limiting, Threat Blocking বা
            Role-based API Authorization চালু করে না। এগুলোর
            বাস্তব Enforcement-এর জন্য সংশ্লিষ্ট Server API-তে
            নিরাপত্তা যাচাই যুক্ত করা প্রয়োজন।
          </p>
        </section>
      </main>
    </AdminShell>
  );
}
