
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

type SearchParams = {
  module?: string;
  action?: string;
  q?: string;
  security?: string;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function CountCard({
  label,
  value,
  tone = "cyan",
}: {
  label: string;
  value: number;
  tone?: "cyan" | "green" | "gold" | "blue";
}) {
  return (
    <div className={`count-card tone-${tone}`}>
      <span>{label}</span>
      <strong>{value.toLocaleString("en-IN")}</strong>
    </div>
  );
}

export default async function ActivityLogsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }

  const params = await searchParams;
  const selectedModule = (params.module || "").trim();
  const selectedAction = (params.action || "").trim();
  const query = (params.q || "").trim().slice(0, 150);
  const securityOnly = params.security === "true";

  const activityWhere = {
    ...(selectedModule ? { module: selectedModule } : {}),
    ...(selectedAction ? { action: selectedAction } : {}),
    ...(query
      ? {
          OR: [
            {
              description: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
            {
              module: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
            {
              action: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
            {
              targetId: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
            {
              adminId: {
                contains: query,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const securityWhere = query
    ? {
        OR: [
          {
            eventType: {
              contains: query,
              mode: "insensitive" as const,
            },
          },
          {
            description: {
              contains: query,
              mode: "insensitive" as const,
            },
          },
          {
            adminId: {
              contains: query,
              mode: "insensitive" as const,
            },
          },
        ],
      }
    : {};

  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  );

  const [
    activityLogs,
    securityEvents,
    activityTotal,
    securityTotal,
    activityRecent,
    securityRecent,
    allActivityCount,
    allSecurityCount,
    modules,
    actions,
  ] = await Promise.all([
    securityOnly
      ? Promise.resolve([])
      : prisma.activityLog.findMany({
          where: activityWhere,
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

    prisma.securityEvent.findMany({
      where: securityOnly ? securityWhere : securityWhere,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        eventType: true,
        description: true,
        success: true,
        createdAt: true,
        adminId: true,
      },
    }),

    prisma.activityLog.count({
      where: activityWhere,
    }),

    prisma.securityEvent.count({
      where: securityWhere,
    }),

    prisma.activityLog.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),

    prisma.securityEvent.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),

    prisma.activityLog.count(),

    prisma.securityEvent.count(),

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
  ]);

  const combined = [
    ...activityLogs.map((log) => ({
      id: `activity-${log.id}`,
      kind: "activity" as const,
      title: log.action,
      category: log.module,
      description: log.description,
      adminId: log.adminId,
      targetId: log.targetId,
      metadata: log.metadata,
      success: true,
      createdAt: log.createdAt,
    })),

    ...securityEvents.map((event) => ({
      id: `security-${event.id}`,
      kind: "security" as const,
      title: event.eventType,
      category: "SECURITY",
      description: event.description,
      adminId: event.adminId,
      targetId: null,
      metadata: null,
      success: event.success,
      createdAt: event.createdAt,
    })),
  ]
    .sort(
      (a, b) =>
        b.createdAt.getTime() - a.createdAt.getTime()
    )
    .slice(0, 100);

  const totalMatching =
    (securityOnly ? 0 : activityTotal) + securityTotal;

  const totalAll = allActivityCount + allSecurityCount;
  const recentTotal = activityRecent + securityRecent;

  const baseUrl = "/creator-room-7f3c/settings/activity-logs";

  function filterUrl(overrides: Record<string, string>) {
    const search = new URLSearchParams();

    if (query) search.set("q", query);
    if (selectedModule) search.set("module", selectedModule);
    if (selectedAction) search.set("action", selectedAction);

    for (const [key, value] of Object.entries(overrides)) {
      if (value) search.set(key, value);
      else search.delete(key);
    }

    const suffix = search.toString();
    return suffix ? `${baseUrl}?${suffix}` : baseUrl;
  }

  return (
    <AdminShell
      activeGroup="information"
      title="Activity Logs"
      description="Administrative activity and system security history."
    >
      <main className="activity-page">
        <section className="activity-hero">
          <div className="hero-top">
            <div>
              <span className="eyebrow">
                SECURITY / AUDIT SYSTEM
              </span>
              <h2>Activity Control Center</h2>
              <p>
                Admin কার্যকলাপ এবং System Security Events
                একই জায়গা থেকে পর্যবেক্ষণ করুন।
              </p>
            </div>
            <div className="hero-symbol">◷</div>
          </div>

          <div className="count-grid">
            <CountCard
              label="ALL RECORDED EVENTS"
              value={totalAll}
              tone="cyan"
            />
            <CountCard
              label="LAST 7 DAYS"
              value={recentTotal}
              tone="green"
            />
            <CountCard
              label="ADMIN ACTIVITIES"
              value={allActivityCount}
              tone="blue"
            />
            <CountCard
              label="SECURITY EVENTS"
              value={allSecurityCount}
              tone="gold"
            />
          </div>
        </section>

        <section className="filter-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ACTIVITY EXPLORER</span>
              <h3>Find Activity Records</h3>
              <p>
                Keyword, Module অথবা Action দিয়ে রেকর্ড খুঁজুন।
              </p>
            </div>
          </div>

          <form method="GET" className="filter-form">
            <div className="field search-field">
              <label htmlFor="activity-search">Search</label>
              <input
                id="activity-search"
                type="search"
                name="q"
                defaultValue={query}
                maxLength={150}
                placeholder="Search activity or security event..."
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

            <input
              type="hidden"
              name="security"
              value={securityOnly ? "true" : ""}
            />

            <div className="filter-actions">
              <button type="submit">Apply Filters</button>
              <Link href={baseUrl}>Reset Filters</Link>
            </div>
          </form>

          <div className="view-tabs">
            <Link
              href={filterUrl({ security: "" })}
              className={!securityOnly ? "tab-active" : ""}
            >
              All Events
            </Link>
            <Link
              href={filterUrl({ security: "true" })}
              className={securityOnly ? "tab-active" : ""}
            >
              Security Events Only
            </Link>
          </div>
        </section>

        <section className="history-section">
          <div className="history-heading">
            <div>
              <span className="eyebrow">AUDIT TRAIL</span>
              <h2>
                {securityOnly
                  ? "Security Event History"
                  : "Activity History"}
              </h2>
              <p>
                সর্বশেষ সংরক্ষিত রেকর্ড সময় অনুযায়ী সাজানো।
              </p>
            </div>
            <span className="record-count">
              {totalMatching.toLocaleString("en-IN")} Records
            </span>
          </div>

          {combined.length === 0 ? (
            <div className="empty-state">
              <span>◷</span>
              <h3>No Activity Records Found</h3>
              <p>
                নির্বাচিত Filter-এর সঙ্গে মেলে এমন কোনো রেকর্ড
                পাওয়া যায়নি।
              </p>
            </div>
          ) : (
            <div className="timeline">
              {combined.map((item) => (
                <article
                  className={`log-card ${
                    item.kind === "security"
                      ? "security-event"
                      : ""
                  }`}
                  key={item.id}
                >
                  <div className="log-top">
                    <div className="log-identity">
                      <span
                        className={`event-symbol ${
                          item.kind === "security"
                            ? "security-symbol"
                            : ""
                        }`}
                      >
                        {item.kind === "security" ? "!" : "✓"}
                      </span>

                      <div>
                        <h3>{item.title}</h3>
                        <span className="module-label">
                          {item.category}
                        </span>
                      </div>
                    </div>

                    <time>{formatDate(item.createdAt)}</time>
                  </div>

                  {item.description && (
                    <p className="description">
                      {item.description}
                    </p>
                  )}

                  <div className="log-details">
                    <span
                      className={`status-pill ${
                        item.success
                          ? "status-success"
                          : "status-failed"
                      }`}
                    >
                      {item.kind === "security"
                        ? item.success
                          ? "SUCCESS"
                          : "FAILED"
                        : "RECORDED"}
                    </span>

                    {item.adminId && (
                      <div className="detail">
                        <span>Admin ID</span>
                        <strong>{item.adminId}</strong>
                      </div>
                    )}

                    {item.targetId && (
                      <div className="detail">
                        <span>Target ID</span>
                        <strong>{item.targetId}</strong>
                      </div>
                    )}
                  </div>

                  {item.metadata !== null && (
                    <details className="metadata">
                      <summary>View Event Metadata</summary>
                      <pre>
                        {JSON.stringify(item.metadata, null, 2)}
                      </pre>
                    </details>
                  )}
                </article>
              ))}
            </div>
          )}

          {totalMatching > 100 && (
            <p className="limit-note">
              সর্বশেষ ১০০টি রেকর্ড দেখানো হচ্ছে। আরও পুরোনো
              রেকর্ডের জন্য Filter ব্যবহার করুন।
            </p>
          )}
        </section>

        <section className="security-note">
          <span className="note-icon">!</span>
          <div>
            <strong>Audit Logging Information</strong>
            <p>
              এই পেজে ActivityLog এবং SecurityEvent টেবিলে
              সংরক্ষিত রেকর্ড দেখানো হয়। সব Admin Action
              স্বয়ংক্রিয়ভাবে এখানে আসবে এমন নয়; প্রতিটি
              মডিউলে Audit Logging integration থাকতে হবে।
              IP Address ও User Agent এই তালিকায় প্রকাশ করা হয় না।
            </p>
          </div>
        </section>
      </main>

      <style>{`
        .activity-page {
          --log-bg: var(--bg, #071522);
          --log-panel: var(--panel, #0d2633);
          --log-card: var(--surface-card, var(--panel, #0d2633));
          --log-text: var(--text, #edf7fa);
          --log-muted: var(--muted, #91aab4);
          --log-line: var(--line, rgba(150,205,210,.16));
          --log-cyan: var(--cyan, #38dff5);
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          color: var(--log-text);
        }

        .activity-hero,
        .filter-panel,
        .log-card,
        .security-note {
          border: 1px solid var(--log-line);
          border-radius: 16px;
          background: var(--log-panel);
        }

        .activity-hero {
          padding: 22px;
          background:
            radial-gradient(ellipse at 90% 0%, rgba(56,223,245,.13), transparent 42%),
            radial-gradient(ellipse at 5% 100%, rgba(255,207,91,.08), transparent 40%),
            var(--log-panel);
        }

        .hero-top {
          display: flex;
          justify-content: space-between;
          gap: 15px;
        }

        .eyebrow {
          color: var(--log-cyan);
          font-size: 9px;
          font-weight: 850;
          letter-spacing: 1.4px;
        }

        .activity-hero h2 {
          margin: 10px 0 7px;
          font-size: 23px;
          font-weight: 850;
        }

        .activity-hero p,
        .section-heading p,
        .history-heading p {
          margin: 0;
          color: var(--log-muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .hero-symbol {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          border: 1px solid var(--log-line);
          border-radius: 13px;
          color: var(--log-cyan);
          font-size: 25px;
        }

        .count-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 9px;
          margin-top: 22px;
        }

        .count-card {
          display: grid;
          gap: 8px;
          padding: 13px;
          border: 1px solid var(--log-line);
          border-radius: 11px;
          background: var(--log-card);
        }

        .count-card span {
          color: var(--log-muted);
          font-size: 8px;
          font-weight: 850;
          letter-spacing: .7px;
        }

        .count-card strong {
          font-size: 23px;
          font-weight: 900;
        }

        .tone-cyan strong { color: var(--log-cyan); }
        .tone-green strong { color: #35c98c; }
        .tone-blue strong { color: #579cf0; }
        .tone-gold strong { color: #d9ae55; }

        .filter-panel {
          margin-top: 18px;
          padding: 19px;
        }

        .section-heading h3 {
          margin: 6px 0;
          font-size: 16px;
        }

        .filter-form {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr;
          gap: 12px;
          margin-top: 17px;
        }

        .field {
          display: grid;
          gap: 7px;
        }

        .field label {
          color: var(--log-muted);
          font-size: 10px;
          font-weight: 750;
        }

        .field input,
        .field select {
          width: 100%;
          min-height: 42px;
          box-sizing: border-box;
          padding: 0 11px;
          border: 1px solid var(--log-line);
          border-radius: 9px;
          outline: none;
          background: var(--log-bg);
          color: var(--log-text);
          font: inherit;
          font-size: 11px;
        }

        .field input:focus,
        .field select:focus {
          border-color: var(--log-cyan);
        }

        .filter-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          grid-column: 1 / -1;
        }

        .filter-actions button,
        .filter-actions a {
          display: inline-flex;
          min-height: 40px;
          align-items: center;
          justify-content: center;
          padding: 0 16px;
          border: 1px solid var(--log-line);
          border-radius: 9px;
          font-size: 10px;
          font-weight: 800;
          text-decoration: none;
          cursor: pointer;
        }

        .filter-actions button {
          border: 0;
          background: var(--gradient, linear-gradient(110deg,#70e8dc,#75a8ff));
          color: #06202a;
        }

        .filter-actions a {
          background: var(--log-card);
          color: var(--log-text);
        }

        .view-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 16px;
          padding-top: 13px;
          border-top: 1px solid var(--log-line);
        }

        .view-tabs a {
          padding: 8px 12px;
          border: 1px solid var(--log-line);
          border-radius: 20px;
          color: var(--log-muted);
          font-size: 9px;
          font-weight: 800;
          text-decoration: none;
        }

        .view-tabs a.tab-active {
          border-color: var(--log-cyan);
          background: rgba(56,223,245,.09);
          color: var(--log-cyan);
        }

        .history-section {
          margin-top: 26px;
        }

        .history-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }

        .history-heading h2 {
          margin: 6px 0;
          font-size: 19px;
        }

        .record-count {
          flex-shrink: 0;
          padding: 7px 10px;
          border: 1px solid var(--log-line);
          border-radius: 20px;
          color: var(--log-cyan);
          font-size: 9px;
          font-weight: 800;
        }

        .timeline {
          display: grid;
          gap: 11px;
        }

        .log-card {
          padding: 16px;
          background: var(--log-card);
        }

        .security-event {
          border-left: 3px solid #d6a64e;
        }

        .log-top {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .log-identity {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .event-symbol {
          display: grid;
          place-items: center;
          width: 35px;
          height: 35px;
          flex-shrink: 0;
          border: 1px solid rgba(53,201,140,.3);
          border-radius: 10px;
          background: rgba(53,201,140,.09);
          color: #35c98c;
          font-size: 13px;
          font-weight: 900;
        }

        .security-symbol {
          border-color: rgba(214,166,78,.35);
          background: rgba(214,166,78,.1);
          color: #d6a64e;
        }

        .log-identity h3 {
          margin: 0 0 5px;
          overflow-wrap: anywhere;
          font-size: 12px;
        }

        .module-label {
          display: inline-block;
          padding: 4px 7px;
          border: 1px solid var(--log-line);
          border-radius: 20px;
          color: var(--log-cyan);
          font-size: 8px;
        }

        .log-top time {
          color: var(--log-muted);
          font-size: 9px;
        }

        .description {
          margin: 12px 0 0;
          color: var(--log-text);
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .log-details {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          margin-top: 12px;
        }

        .status-pill {
          padding: 5px 8px;
          border: 1px solid var(--log-line);
          border-radius: 20px;
          font-size: 8px;
          font-weight: 850;
        }

        .status-success {
          color: #35c98c;
          background: rgba(53,201,140,.08);
        }

        .status-failed {
          color: #ef8585;
          background: rgba(239,133,133,.08);
        }

        .detail {
          display: grid;
          gap: 4px;
          min-width: 110px;
          padding: 8px 10px;
          border: 1px solid var(--log-line);
          border-radius: 8px;
        }

        .detail span {
          color: var(--log-muted);
          font-size: 8px;
        }

        .detail strong {
          color: var(--log-text);
          font-size: 9px;
          overflow-wrap: anywhere;
        }

        .metadata {
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid var(--log-line);
        }

        .metadata summary {
          color: var(--log-cyan);
          font-size: 9px;
          font-weight: 800;
          cursor: pointer;
        }

        .metadata pre {
          max-height: 250px;
          overflow: auto;
          margin-top: 10px;
          padding: 12px;
          border: 1px solid var(--log-line);
          border-radius: 9px;
          background: var(--log-bg);
          color: var(--log-text);
          font-size: 9px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .empty-state {
          display: grid;
          justify-items: center;
          gap: 8px;
          padding: 34px 15px;
          border: 1px dashed var(--log-line);
          border-radius: 12px;
          color: var(--log-muted);
          text-align: center;
        }

        .empty-state > span {
          color: var(--log-cyan);
          font-size: 26px;
        }

        .empty-state h3 {
          margin: 0;
          color: var(--log-text);
          font-size: 14px;
        }

        .empty-state p {
          margin: 0;
          font-size: 10px;
        }

        .limit-note {
          margin-top: 13px;
          color: var(--log-muted);
          font-size: 9px;
          text-align: center;
        }

        .security-note {
          display: flex;
          gap: 12px;
          margin-top: 22px;
          padding: 16px;
          border-color: rgba(214,166,78,.35);
          background: var(--log-card);
        }

        .note-icon {
          display: grid;
          place-items: center;
          width: 28px;
          height: 28px;
          flex-shrink: 0;
          border-radius: 9px;
          background: rgba(214,166,78,.12);
          color: #d6a64e;
          font-weight: 900;
        }

        .security-note strong {
          color: #d6a64e;
          font-size: 10px;
        }

        .security-note p {
          margin: 7px 0 0;
          color: var(--log-muted);
          font-size: 10px;
          line-height: 1.8;
        }

        @media (max-width: 650px) {
          .count-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .filter-form {
            grid-template-columns: 1fr;
          }

          .filter-actions {
            grid-column: auto;
          }
        }

        @media (max-width: 430px) {
          .activity-hero,
          .filter-panel,
          .log-card {
            padding: 14px;
          }

          .activity-hero h2 {
            font-size: 20px;
          }

          .log-top {
            flex-direction: column;
          }

          .history-heading h2 {
            font-size: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .activity-page * {
            scroll-behavior: auto !important;
            transition: none !important;
          }
        }
      `}</style>
    </AdminShell>
  );
}
