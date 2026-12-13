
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

export default async function SecurityCenterPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  );

  const [
    totalEvents,
    failedEvents,
    successfulEvents,
    events,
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
  ]);

  const checks = [
    {
      name: "Admin Session Secret",
      description: "Session signing secret must contain at least 32 characters.",
      ready: (process.env.ADMIN_SESSION_SECRET || "").length >= 32,
    },
    {
      name: "Admin Email Allowlist",
      description: "Authorized administrator email configuration.",
      ready: Boolean(process.env.ADMIN_EMAILS?.trim()),
    },
    {
      name: "Admin Password",
      description: "Password required before requesting an OTP.",
      ready: Boolean(process.env.ADMIN_PASSWORD?.trim()),
    },
    {
      name: "Resend API Key",
      description: "Email service API key required to send admin OTP.",
      ready: Boolean(process.env.RESEND_API_KEY?.trim()),
    },
    {
      name: "Resend Sender Email",
      description: "Verified sender address configured for OTP emails.",
      ready: Boolean(process.env.RESEND_FROM_EMAIL?.trim()),
    },
    {
      name: "Production Secure Cookies",
      description: "Secure cookie policy is enabled in production.",
      ready: process.env.NODE_ENV === "production",
    },
  ];

  const configuredCount = checks.filter(
    (item) => item.ready
  ).length;

  return (
    <AdminShell
      activeGroup="settings"
      title="Security Center"
      description="Monitor admin login configuration and recorded security activity."
    >
      <main className="security-page">
        <section className="hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">PLATFORM SECURITY</span>
              <h2>Security Overview</h2>
              <p>
                Admin login, email OTP configuration এবং
                database-এ সংরক্ষিত Security Events পর্যবেক্ষণ করুন।
              </p>
            </div>

            <div className="security-icon" aria-hidden="true">
              SEC
            </div>
          </div>

          <div className="overview">
            <div className="overview-card">
              <span className="metric-label">Configuration Checks</span>
              <strong>{configuredCount}/{checks.length}</strong>
              <span className="metric-caption">Checks passed</span>
            </div>

            <div className="overview-card">
              <span className="metric-label">Recorded Events</span>
              <strong>{totalEvents.toLocaleString("en-IN")}</strong>
              <span className="metric-caption">All time</span>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <span className="eyebrow">CONFIGURATION</span>
            <h2>Security Checks</h2>
            <p>
              Environment Variables-এর উপস্থিতি যাচাই করা হচ্ছে।
              কোনো Password, API Key বা Secret Value দেখানো হয় না।
            </p>
          </div>

          <div className="check-list">
            {checks.map((check) => (
              <article className="check-card" key={check.name}>
                <div className="check-indicator">
                  <span
                    className={`indicator-dot ${
                      check.ready ? "passed-dot" : "missing-dot"
                    }`}
                  />
                </div>

                <div className="check-info">
                  <strong>{check.name}</strong>
                  <span>{check.description}</span>
                </div>

                <span className={`status ${check.ready ? "passed" : "missing"}`}>
                  {check.ready ? "Configured" : "Check Required"}
                </span>
              </article>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <span className="eyebrow">LAST 7 DAYS</span>
            <h2>Security Activity</h2>
            <p>Database-এ রেকর্ড করা সফল ও ব্যর্থ Security Events।</p>
          </div>

          <div className="stats-grid">
            <article className="stat-card success-card">
              <div className="stat-heading">
                <span className="stat-symbol">✓</span>
                <span>SUCCESSFUL EVENTS</span>
              </div>
              <strong>{successfulEvents.toLocaleString("en-IN")}</strong>
              <small>Last 7 days</small>
            </article>

            <article className="stat-card warning-card">
              <div className="stat-heading">
                <span className="stat-symbol">!</span>
                <span>FAILED EVENTS</span>
              </div>
              <strong>{failedEvents.toLocaleString("en-IN")}</strong>
              <small>Last 7 days</small>
            </article>
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <span className="eyebrow">SECURITY AUDIT</span>
            <h2>Recent Security Events</h2>
            <p>সর্বশেষ ৫০টি সংরক্ষিত Security Event।</p>
          </div>

          {events.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">SEC</div>
              <h3>No Security Events Yet</h3>
              <p>এখনো কোনো Security Event database-এ রেকর্ড করা হয়নি।</p>
            </div>
          ) : (
            <div className="event-list">
              {events.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-heading">
                    <div className="event-title">
                      <span
                        className={`event-indicator ${
                          event.success ? "event-success" : "event-failed"
                        }`}
                      />
                      <strong>{event.eventType}</strong>
                    </div>

                    <span className={`status ${event.success ? "passed" : "missing"}`}>
                      {event.success ? "Success" : "Failed"}
                    </span>
                  </div>

                  <p className="event-description">
                    {event.description || "No additional description."}
                  </p>

                  <div className="event-footer">
                    <span>Security Event</span>
                    <time>{formatDate(event.createdAt)}</time>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="notice">
          <div className="notice-heading">
            <span className="notice-icon">!</span>
            <strong>Security Implementation Notice</strong>
          </div>
          <p>
            এই পেজ Environment Configuration এবং database-এ
            সংরক্ষিত Security Events পর্যবেক্ষণ করে। এটি নিজে থেকে
            vulnerability scanning, automatic threat detection,
            rate limiting, role management অথবা threat blocking
            চালু করে না। এসব সুবিধার জন্য পৃথক নিরাপত্তা ব্যবস্থা
            বাস্তবায়ন প্রয়োজন।
          </p>
        </section>
      </main>

      <style>{`
        .security-page {
          width: 100%;
          max-width: 1000px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero, .panel, .notice {
          padding: 20px;
          border: 1px solid #243951;
          border-radius: 18px;
          background: #0d1c30;
        }

        .hero {
          background:
            radial-gradient(circle at 100% 0%, rgba(34,211,238,.12), transparent 38%),
            linear-gradient(125deg, #10243e, #0b182b);
          border-color: #28516a;
        }

        .hero-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 15px;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        h2 {
          margin: 9px 0;
          font-size: 20px;
          font-weight: 750;
          letter-spacing: -.4px;
        }

        .hero-top p, .section-heading p {
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.75;
        }

        .hero-top p {
          max-width: 560px;
          margin: 0;
        }

        .security-icon {
          display: grid;
          width: 55px;
          height: 55px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid #286079;
          border-radius: 16px;
          background: #0b2c40;
          color: #67e8f9;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .overview {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 22px;
        }

        .overview-card {
          display: grid;
          gap: 6px;
          padding: 15px;
          border: 1px solid #29445d;
          border-radius: 13px;
          background: rgba(5,18,34,.65);
        }

        .metric-label, .metric-caption {
          color: #91a8c2;
          font-size: 10px;
        }

        .overview-card strong {
          color: #67e8f9;
          font-size: 25px;
          font-weight: 800;
        }

        .panel {
          margin-top: 19px;
        }

        .section-heading {
          margin-bottom: 17px;
        }

        .section-heading h2 {
          margin: 8px 0 5px;
        }

        .section-heading p {
          margin: 0;
        }

        .check-list, .event-list {
          display: grid;
          gap: 10px;
        }

        .check-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px;
          border: 1px solid #263e57;
          border-radius: 12px;
          background: #09182a;
        }

        .check-indicator {
          display: grid;
          width: 30px;
          height: 30px;
          flex-shrink: 0;
          place-items: center;
          border-radius: 10px;
          background: #132b40;
        }

        .indicator-dot, .event-indicator {
          display: block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .passed-dot, .event-success {
          background: #4adeb0;
          box-shadow: 0 0 10px #4adeb055;
        }

        .missing-dot, .event-failed {
          background: #fb7185;
          box-shadow: 0 0 10px #fb718555;
        }

        .check-info {
          display: grid;
          flex: 1;
          min-width: 0;
          gap: 5px;
        }

        .check-info strong {
          color: #eaf4ff;
          font-size: 12px;
        }

        .check-info span {
          color: #91a8c2;
          font-size: 10px;
          line-height: 1.6;
        }

        .status {
          flex-shrink: 0;
          padding: 6px 9px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
          text-align: center;
        }

        .passed {
          border: 1px solid #286b5b;
          background: #10372f;
          color: #8af0c9;
        }

        .missing {
          border: 1px solid #8c4554;
          background: #4b1e2a;
          color: #ffb3bd;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .stat-card {
          display: grid;
          gap: 9px;
          padding: 17px;
          border: 1px solid;
          border-radius: 14px;
        }

        .success-card {
          border-color: #286b5b;
          background: linear-gradient(145deg, #10372f, #0c2927);
        }

        .warning-card {
          border-color: #8c4554;
          background: linear-gradient(145deg, #4b1e2a, #2b1725);
        }

        .stat-heading {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #b4c8dc;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .8px;
        }

        .stat-symbol {
          font-size: 16px;
        }

        .stat-card strong {
          color: #fff;
          font-size: 27px;
          font-weight: 850;
        }

        .stat-card small {
          color: #a5b9ce;
          font-size: 10px;
        }

        .event-card {
          padding: 15px;
          border: 1px solid #263e57;
          border-radius: 13px;
          background: #09182a;
        }

        .event-heading, .event-title, .event-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .event-title {
          justify-content: flex-start;
          min-width: 0;
        }

        .event-title strong {
          overflow-wrap: anywhere;
          color: #eaf4ff;
          font-size: 12px;
        }

        .event-description {
          margin: 12px 0;
          color: #91a8c2;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .event-footer {
          padding-top: 10px;
          border-top: 1px solid #243951;
          color: #718ba5;
          font-size: 9px;
        }

        .empty {
          padding: 35px 15px;
          text-align: center;
          border: 1px dashed #29445d;
          border-radius: 13px;
          background: #09182a;
        }

        .empty-icon {
          color: #67e8f9;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .empty h3 {
          margin: 12px 0 6px;
          color: #eaf4ff;
          font-size: 14px;
        }

        .empty p {
          margin: 0;
          color: #91a8c2;
          font-size: 11px;
        }

        .notice {
          margin-top: 19px;
          border-color: #66532d;
          background: #292315;
        }

        .notice-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #f8d98c;
          font-size: 12px;
        }

        .notice-icon {
          display: grid;
          width: 24px;
          height: 24px;
          place-items: center;
          border: 1px solid #8b713b;
          border-radius: 50%;
          font-weight: 900;
        }

        .notice p {
          margin: 10px 0 0;
          color: #c6b98f;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 560px) {
          .hero, .panel, .notice {
            padding: 15px;
          }

          .overview, .stats-grid {
            gap: 8px;
          }

          .overview-card, .stat-card {
            padding: 12px;
          }

          .overview-card strong, .stat-card strong {
            font-size: 22px;
          }

          .check-card {
            align-items: flex-start;
            flex-wrap: wrap;
            padding: 12px;
          }

          .check-info {
            flex-basis: calc(100% - 45px);
          }

          .check-card .status {
            margin-left: 42px;
          }

          .event-heading {
            align-items: flex-start;
          }
        }
      `}</style>
    </AdminShell>
  );
}
