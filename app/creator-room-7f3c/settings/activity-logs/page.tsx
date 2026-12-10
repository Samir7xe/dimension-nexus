import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/creator-room-7f3c");
}

function formatDate(date: Date) {
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

export default async function ActivityLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    module?: string;
    action?: string;
    q?: string;
  }>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const selectedModule = (params.module || "").trim();
  const selectedAction = (params.action || "").trim();
  const query = (params.q || "").trim();

  const where = {
    ...(selectedModule ? { module: selectedModule } : {}),
    ...(selectedAction ? { action: selectedAction } : {}),
    ...(query
      ? {
          OR: [
            { description: { contains: query, mode: "insensitive" as const } },
            { module: { contains: query, mode: "insensitive" as const } },
            { action: { contains: query, mode: "insensitive" as const } },
            { targetId: { contains: query, mode: "insensitive" as const } },
            { adminId: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const since = new Date();
  since.setDate(since.getDate() - 7);

  const [logs, total, modules, actions, recentCount, allCount] =
    await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          action: true,
          module: true,
          description: true,
          targetId: true,
          metadata: true,
          createdAt: true,
          adminId: true,
        },
      }),
      prisma.activityLog.count({ where }),
      prisma.activityLog.findMany({
        distinct: ["module"],
        select: { module: true },
        orderBy: { module: "asc" },
      }),
      prisma.activityLog.findMany({
        distinct: ["action"],
        select: { action: true },
        orderBy: { action: "asc" },
      }),
      prisma.activityLog.count({
        where: { createdAt: { gte: since } },
      }),
      prisma.activityLog.count(),
    ]);

  const clearUrl = "/creator-room-7f3c/settings/activity-logs";

  return (
    <AdminShell
      activeGroup="settings"
      title="Activity Logs"
      description="Monitor administrative activity and audit history."
    >
      <main className="activity-page">
        <section className="hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">SECURITY / AUDIT SYSTEM</span>
              <h2>Activity Control Center</h2>
              <p>
                Admin Panel-এর সংরক্ষিত কার্যকলাপ এবং পরিবর্তনের
                ইতিহাস পর্যবেক্ষণ করুন।
              </p>
            </div>
            <div className="hero-icon">◷</div>
          </div>

          <div className="stats">
            <div className="stat">
              <span>All Activities</span>
              <strong>{allCount}</strong>
            </div>
            <div className="stat">
              <span>Last 7 Days</span>
              <strong>{recentCount}</strong>
            </div>
            <div className="stat">
              <span>Matching Records</span>
              <strong>{total}</strong>
            </div>
            <div className="stat">
              <span>Displayed</span>
              <strong>{logs.length}</strong>
            </div>
          </div>
        </section>

        <section className="filter-panel">
          <div className="section-title">
            <div>
              <span className="eyebrow">ACTIVITY EXPLORER</span>
              <h3>Find Activity Records</h3>
              <p>Module, Action অথবা keyword দিয়ে রেকর্ড খুঁজুন।</p>
            </div>
          </div>

          <form method="GET" className="filter-form">
            <div className="field">
              <label htmlFor="activity-search">Search</label>
              <input
                id="activity-search"
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Search description, admin or target..."
              />
            </div>

            <div className="field">
              <label htmlFor="activity-module">Module</label>
              <select
                id="activity-module"
                name="module"
                defaultValue={selectedModule}
              >
                <option value="">All Modules</option>
                {modules.map((item) => (
                  <option key={item.module} value={item.module}>
                    {item.module}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="activity-action">Action</label>
              <select
                id="activity-action"
                name="action"
                defaultValue={selectedAction}
              >
                <option value="">All Actions</option>
                {actions.map((item) => (
                  <option key={item.action} value={item.action}>
                    {item.action}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-buttons">
              <button type="submit">Apply Filters</button>
              <Link href={clearUrl}>Reset Filters</Link>
            </div>
          </form>
        </section>

        <section className="history-section">
          <div className="history-heading">
            <div>
              <span className="eyebrow">AUDIT TRAIL</span>
              <h2>Activity History</h2>
              <p>সর্বশেষ সংরক্ষিত কার্যকলাপের তালিকা।</p>
            </div>
            <span className="record-count">{total} Records</span>
          </div>

          {logs.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">◷</span>
              <h3>No Activity Records Found</h3>
              <p>
                আপনার নির্বাচিত Filter-এর সঙ্গে মেলে এমন কোনো
                Activity Log পাওয়া যায়নি।
              </p>
            </div>
          ) : (
            <div className="timeline">
              {logs.map((log) => (
                <article className="log-card" key={log.id}>
                  <div className="log-top">
                    <div className="log-identity">
                      <span className="log-symbol">✓</span>
                      <div>
                        <h3>{log.action}</h3>
                        <span className="module-label">{log.module}</span>
                      </div>
                    </div>
                    <time>{formatDate(log.createdAt)}</time>
                  </div>

                  {log.description && (
                    <p className="description">{log.description}</p>
                  )}

                  <div className="log-details">
                    {log.adminId && (
                      <div className="detail">
                        <span>Admin ID</span>
                        <strong>{log.adminId}</strong>
                      </div>
                    )}

                    {log.targetId && (
                      <div className="detail">
                        <span>Target ID</span>
                        <strong>{log.targetId}</strong>
                      </div>
                    )}
                  </div>

                  {log.metadata !== null && (
                    <details className="metadata">
                      <summary>View Event Metadata</summary>
                      <pre>
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    </details>
                  )}
                </article>
              ))}
            </div>
          )}

          {total > 100 && (
            <p className="limit-note">
              সর্বশেষ ১০০টি রেকর্ড দেখানো হচ্ছে। আরও পুরোনো
              রেকর্ডের জন্য Filter ব্যবহার করুন।
            </p>
          )}
        </section>

        <section className="security-note">
          <div className="note-icon">!</div>
          <div>
            <strong>Audit Logging Information</strong>
            <p>
              এই পেজে ActivityLog টেবিলে সংরক্ষিত রেকর্ড দেখানো হয়।
              সব Admin Action স্বয়ংক্রিয়ভাবে এখানে আসবে এমন নয়;
              প্রতিটি মডিউলে Audit Logging integration থাকতে হবে।
              IP Address ও User Agent এই তালিকায় প্রকাশ করা হয় না।
            </p>
          </div>
        </section>
      </main>

      <style>{`
        .activity-page {
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          color: #eaf4ff;
        }

        .hero,
        .filter-panel,
        .log-card,
        .security-note {
          border: 1px solid #243951;
          border-radius: 17px;
          background: #0d1c30;
        }

        .hero {
          padding: 22px;
          background: linear-gradient(135deg, #122b48, #0b192c);
          border-color: #28506b;
        }

        .hero-top {
          display: flex;
          justify-content: space-between;
          gap: 15px;
        }

        .eyebrow {
          color: #22d3ee;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .hero h2 {
          margin: 10px 0 7px;
          font-size: 23px;
        }

        .hero p,
        .section-title p,
        .history-heading p {
          margin: 0;
          color: #91a8c2;
          font-size: 12px;
          line-height: 1.7;
        }

        .hero-icon {
          display: grid;
          place-items: center;
          width: 49px;
          height: 49px;
          flex-shrink: 0;
          border: 1px solid #286078;
          border-radius: 14px;
          background: #102e43;
          color: #36d8e9;
          font-size: 27px;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-top: 23px;
        }

        .stat {
          display: grid;
          gap: 8px;
          padding: 13px;
          border: 1px solid #29445d;
          border-radius: 12px;
          background: #0a192b;
        }

        .stat span {
          color: #91a8c2;
          font-size: 10px;
        }

        .stat strong {
          color: #28d4e8;
          font-size: 23px;
        }

        .filter-panel {
          margin-top: 18px;
          padding: 19px;
        }

        .section-title h3 {
          margin: 7px 0 5px;
          font-size: 16px;
        }

        .filter-form {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr;
          gap: 13px;
          margin-top: 18px;
        }

        .field {
          display: grid;
          gap: 7px;
        }

        .field label {
          color: #b7c8dc;
          font-size: 11px;
          font-weight: 700;
        }

        .field input,
        .field select {
          width: 100%;
          min-height: 43px;
          box-sizing: border-box;
          padding: 0 11px;
          border: 1px solid #304761;
          border-radius: 9px;
          outline: none;
          background: #081629;
          color: #edf5ff;
          font-size: 11px;
        }

        .field input:focus,
        .field select:focus {
          border-color: #22d3ee;
        }

        .filter-buttons {
          display: flex;
          align-items: end;
          gap: 8px;
          grid-column: 1 / -1;
        }

        .filter-buttons button,
        .filter-buttons a {
          display: inline-flex;
          min-height: 42px;
          align-items: center;
          justify-content: center;
          padding: 0 17px;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
        }

        .filter-buttons button {
          border: 0;
          background: linear-gradient(110deg, #70e8dc, #75a8ff);
          color: #061526;
        }

        .filter-buttons a {
          border: 1px solid #344a62;
          background: #101f33;
          color: #c2d4e8;
        }

        .history-section {
          margin-top: 27px;
        }

        .history-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 15px;
        }

        .history-heading h2 {
          margin: 7px 0 5px;
          font-size: 19px;
        }

        .record-count {
          flex-shrink: 0;
          padding: 7px 10px;
          border: 1px solid #285064;
          border-radius: 20px;
          background: #0b2030;
          color: #22d3ee;
          font-size: 10px;
          font-weight: 700;
        }

        .timeline {
          display: grid;
          gap: 12px;
        }

        .log-card {
          padding: 17px;
        }

        .log-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 10px;
        }

        .log-identity {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .log-symbol {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          flex-shrink: 0;
          border: 1px solid #286b5b;
          border-radius: 11px;
          background: #10372f;
          color: #8af0c9;
          font-size: 14px;
          font-weight: 800;
        }

        .log-identity h3 {
          overflow-wrap: anywhere;
          margin: 0 0 6px;
          color: #e8f5ff;
          font-size: 13px;
        }

        .module-label {
          display: inline-block;
          padding: 4px 7px;
          border: 1px solid #285064;
          border-radius: 20px;
          background: #102b40;
          color: #6bd9eb;
          font-size: 9px;
        }

        .log-top time {
          color: #8198b2;
          font-size: 10px;
        }

        .description {
          margin: 14px 0 0;
          color: #c2d2e4;
          font-size: 12px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .log-details {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 13px;
        }

        .detail {
          display: grid;
          gap: 4px;
          min-width: 120px;
          padding: 9px 11px;
          border: 1px solid #263d55;
          border-radius: 9px;
          background: #09182a;
        }

        .detail span {
          color: #7e97b2;
          font-size: 9px;
        }

        .detail strong {
          overflow-wrap: anywhere;
          color: #c7d9eb;
          font-size: 10px;
        }

        .metadata {
          margin-top: 13px;
          border-top: 1px solid #263b52;
          padding-top: 11px;
        }

        .metadata summary {
          color: #46d6e7;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
        }

        .metadata pre {
          max-height: 260px;
          overflow: auto;
          margin-top: 10px;
          padding: 13px;
          border: 1px solid #263d55;
          border-radius: 9px;
          background: #071426;
          color: #b9d1e8;
          font-size: 10px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .empty {
          display: grid;
          justify-items: center;
          gap: 9px;
          padding: 35px 15px;
          border: 1px dashed #38516a;
          border-radius: 13px;
          color: #91a8c2;
          text-align: center;
        }

        .empty-icon {
          color: #22d3ee;
          font-size: 28px;
        }

        .empty h3 {
          margin: 0;
          color: #d9e9f8;
          font-size: 14px;
        }

        .empty p {
          margin: 0;
          font-size: 11px;
        }

        .limit-note {
          margin-top: 13px;
          color: #8fa8c1;
          font-size: 10px;
          text-align: center;
        }

        .security-note {
          display: flex;
          gap: 12px;
          margin-top: 22px;
          padding: 17px;
          border-color: #6b5230;
          background: #292317;
        }

        .note-icon {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          flex-shrink: 0;
          border-radius: 9px;
          background: #49371d;
          color: #f5c875;
          font-weight: 800;
        }

        .security-note strong {
          color: #f5c875;
          font-size: 11px;
        }

        .security-note p {
          margin: 8px 0 0;
          color: #d2c2a5;
          font-size: 11px;
          line-height: 1.8;
        }

        @media (max-width: 650px) {
          .stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .filter-form {
            grid-template-columns: 1fr;
          }

          .filter-buttons {
            grid-column: auto;
          }
        }

        @media (max-width: 430px) {
          .hero,
          .filter-panel,
          .log-card {
            padding: 15px;
          }

          .hero h2 {
            font-size: 20px;
          }

          .log-top {
            flex-direction: column;
          }

          .history-heading h2 {
            font-size: 17px;
          }

          .filter-buttons {
            flex-direction: column;
          }

          .filter-buttons button,
          .filter-buttons a {
            width: 100%;
            box-sizing: border-box;
          }
        }
      `}</style>
    </AdminShell>
  );
}
