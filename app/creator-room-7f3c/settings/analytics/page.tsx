import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminShell } from "@/app/creator-room-7f3c/admin-shell";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/creator-room-7f3c");
  }
}

function formatNumber(value: number) {
  return value.toLocaleString("en-IN");
}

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

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <article className="rounded-2xl border border-cyan-900/50 bg-slate-900 p-4">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-cyan-300">
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </article>
  );
}

export default async function AnalyticsPage() {
  await requireAdmin();

  const now = new Date();
  const sevenDaysAgo = new Date(
    now.getTime() - 7 * 24 * 60 * 60 * 1000
  );
  const thirtyDaysAgo = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000
  );

  const [
    totalAnalytics,
    weeklyAnalytics,
    monthlyAnalytics,
    totalApkDownloads,
    totalPlayStoreClicks,
    weeklyApkDownloads,
    weeklyPlayStoreClicks,
    recentEvents,
    recentDownloads,
    popularPaths,
    popularProducts,
  ] = await Promise.all([
    prisma.analyticsEvent.count(),

    prisma.analyticsEvent.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),

    prisma.analyticsEvent.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),

    prisma.downloadEvent.count({
      where: { eventType: "APK_DOWNLOAD" },
    }),

    prisma.downloadEvent.count({
      where: { eventType: "PLAY_STORE_CLICK" },
    }),

    prisma.downloadEvent.count({
      where: {
        eventType: "APK_DOWNLOAD",
        createdAt: { gte: sevenDaysAgo },
      },
    }),

    prisma.downloadEvent.count({
      where: {
        eventType: "PLAY_STORE_CLICK",
        createdAt: { gte: sevenDaysAgo },
      },
    }),

    prisma.analyticsEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        eventName: true,
        path: true,
        deviceType: true,
        country: true,
        createdAt: true,
      },
    }),

    prisma.downloadEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        eventType: true,
        createdAt: true,
        product: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
    }),

    prisma.analyticsEvent.groupBy({
      by: ["path"],
      where: {
        createdAt: { gte: thirtyDaysAgo },
        path: { not: null },
      },
      _count: { _all: true },
      orderBy: {
        _count: { path: "desc" },
      },
      take: 10,
    }),

    prisma.downloadEvent.groupBy({
      by: ["productId"],
      where: {
        createdAt: { gte: thirtyDaysAgo },
      },
      _count: { _all: true },
      orderBy: {
        _count: { productId: "desc" },
      },
      take: 10,
    }),
  ]);

  const productIds = popularProducts.map((item) => item.productId);

  const productRecords = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: {
          id: true,
          name: true,
        },
      })
    : [];

  const productNames = new Map(
    productRecords.map((product) => [
      product.id,
      product.name,
    ])
  );

  return (
    <AdminShell
      activeGroup="settings"
      title="Analytics & Statistics"
      description="Review recorded website activity and product download events."
    >
      <main className="mx-auto w-full max-w-6xl space-y-6 text-slate-100">
        <section className="rounded-2xl border border-cyan-900/50 bg-gradient-to-br from-slate-900 to-slate-950 p-5 sm:p-7">
          <span className="text-[10px] font-extrabold tracking-[2px] text-cyan-400">
            PLATFORM ANALYTICS
          </span>

          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Performance Overview
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            ডেটাবেসে সংরক্ষিত Website Activity এবং Product
            Download Records-এর ভিত্তিতে পরিসংখ্যান দেখানো হচ্ছে।
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="TOTAL WEBSITE EVENTS"
              value={totalAnalytics}
              description="All recorded events"
            />
            <StatCard
              label="LAST 7 DAYS"
              value={weeklyAnalytics}
              description="Recent website events"
            />
            <StatCard
              label="LAST 30 DAYS"
              value={monthlyAnalytics}
              description="Monthly website events"
            />
          </div>
        </section>

        <section className="space-y-4">
          <div>
            <span className="text-[10px] font-bold tracking-[1.5px] text-cyan-400">
              PRODUCT DOWNLOAD ANALYTICS
            </span>
            <h2 className="mt-2 text-xl font-bold">
              Download Activity
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              APK Download এবং Play Store Click আলাদাভাবে গণনা করা হচ্ছে।
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <article className="rounded-2xl border border-emerald-900/60 bg-emerald-950/30 p-5">
              <p className="text-xs font-bold tracking-wider text-emerald-300">
                APK DOWNLOADS
              </p>
              <p className="mt-3 text-3xl font-extrabold text-white">
                {formatNumber(totalApkDownloads)}
              </p>
              <p className="mt-2 text-xs text-emerald-200/70">
                Last 7 days: {formatNumber(weeklyApkDownloads)}
              </p>
            </article>

            <article className="rounded-2xl border border-blue-900/60 bg-blue-950/30 p-5">
              <p className="text-xs font-bold tracking-wider text-blue-300">
                PLAY STORE CLICKS
              </p>
              <p className="mt-3 text-3xl font-extrabold text-white">
                {formatNumber(totalPlayStoreClicks)}
              </p>
              <p className="mt-2 text-xs text-blue-200/70">
                Last 7 days: {formatNumber(weeklyPlayStoreClicks)}
              </p>
            </article>
          </div>

          <div className="rounded-xl border border-amber-900/50 bg-amber-950/20 p-4 text-xs leading-6 text-amber-200/80">
            Play Store Click মানে ব্যবহারকারী Play Store লিংকে
            ক্লিক করেছেন। এটি App Install হওয়ার প্রমাণ নয়।
          </div>
        </section>

        <section className="space-y-3">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-cyan-400">
              LAST 30 DAYS
            </span>
            <h2 className="mt-1 text-xl font-bold">Popular Pages</h2>
            <p className="mt-1 text-xs text-slate-400">
              সবচেয়ে বেশি Event রেকর্ড হওয়া Page।
            </p>
          </div>

          {popularPaths.length === 0 ? (
            <EmptyState message="এখনো কোনো Page Activity রেকর্ড হয়নি।" />
          ) : (
            <div className="space-y-2">
              {popularPaths.map((item, index) => (
                <article
                  key={item.path}
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cyan-950 text-sm font-bold text-cyan-300">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="break-all text-sm font-semibold text-white">
                      {item.path || "Unknown Page"}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Recorded Events
                    </p>
                  </div>
                  <strong className="text-sm text-cyan-300">
                    {formatNumber(item._count._all)}
                  </strong>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-cyan-400">
              LAST 30 DAYS
            </span>
            <h2 className="mt-1 text-xl font-bold">Popular Products</h2>
            <p className="mt-1 text-xs text-slate-400">
              APK Download এবং Play Store Click মিলিয়ে মোট Event।
            </p>
          </div>

          {popularProducts.length === 0 ? (
            <EmptyState message="এখনো কোনো Product Download Event রেকর্ড হয়নি।" />
          ) : (
            <div className="space-y-2">
              {popularProducts.map((item, index) => (
                <article
                  key={item.productId}
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cyan-950 text-sm font-bold text-cyan-300">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {productNames.get(item.productId) || "Unknown Product"}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Download / Click Events
                    </p>
                  </div>
                  <strong className="text-sm text-cyan-300">
                    {formatNumber(item._count._all)}
                  </strong>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-cyan-400">
              RECENT ACTIVITY
            </span>
            <h2 className="mt-1 text-xl font-bold">Website Events</h2>
            <p className="mt-1 text-xs text-slate-400">
              সর্বশেষ ২০টি Analytics Event।
            </p>
          </div>

          {recentEvents.length === 0 ? (
            <EmptyState message="এখনো কোনো Website Event পাওয়া যায়নি।" />
          ) : (
            <div className="space-y-2">
              {recentEvents.map((event) => (
                <article
                  key={event.id}
                  className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <p className="break-words text-sm font-bold text-white">
                    {event.eventName}
                  </p>
                  <p className="break-all text-xs text-cyan-300">
                    {event.path || "Path not recorded"}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400">
                    <span>{event.deviceType || "Device unknown"}</span>
                    <span>{event.country || "Country unknown"}</span>
                  </div>
                  <time className="block text-[10px] text-slate-500">
                    {formatDate(event.createdAt)}
                  </time>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-cyan-400">
              RECENT PRODUCT EVENTS
            </span>
            <h2 className="mt-1 text-xl font-bold">Download History</h2>
            <p className="mt-1 text-xs text-slate-400">
              সর্বশেষ ২০টি Product Event।
            </p>
          </div>

          {recentDownloads.length === 0 ? (
            <EmptyState message="এখনো কোনো Download বা Play Store Click Event পাওয়া যায়নি।" />
          ) : (
            <div className="space-y-2">
              {recentDownloads.map((event) => (
                <article
                  key={event.id}
                  className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <p className="text-sm font-bold text-white">
                    {event.product.name}
                  </p>
                  <p className="text-xs text-cyan-300">
                    {event.eventType === "APK_DOWNLOAD"
                      ? "APK Download"
                      : "Play Store Click"}
                  </p>
                  <time className="block text-[10px] text-slate-500">
                    {formatDate(event.createdAt)}
                  </time>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-amber-900/50 bg-amber-950/20 p-5">
          <h2 className="font-bold text-amber-300">
            Analytics Data Limitations
          </h2>
          <p className="mt-2 text-xs leading-6 text-amber-100/70">
            এই Dashboard শুধু ডেটাবেসে ইতিমধ্যে রেকর্ড হওয়া Event
            দেখায়। Analytics Tracking Integration, bot filtering,
            event deduplication এবং visitor/session tracking
            সম্পূর্ণভাবে চালু না হওয়া পর্যন্ত এই সংখ্যাগুলোকে
            পূর্ণাঙ্গ Traffic Report হিসেবে ধরা যাবে না।
            Website Event সংখ্যা Unique Visitor বা Page View-এর
            সমান নয়।
          </p>
        </section>
      </main>
    </AdminShell>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-400">
      {message}
    </div>
  );
}
