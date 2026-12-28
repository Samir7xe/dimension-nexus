
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const APPLICATION = "Dimension Nexus";
const FORMAT_VERSION = 2;
const MAX_RESTORE_BYTES = 50 * 1024 * 1024;
const MAX_RESTORE_RECORDS = 50000;

type BackupTables = Record<string, unknown[]>;

type RestoreDelegate = {
  createMany: (args: {
    data: Record<string, unknown>[];
    skipDuplicates: boolean;
  }) => Promise<{ count: number }>;
};

const RESTORE_ORDER = [
  "user",
  "category",
  "subcategory",
  "mediaAsset",
  "product",
  "productDescriptionVersion",
  "productMedia",
  "productDownloadConfig",
  "productApkVersion",
  "productTag",
  "productTagLink",
  "productReview",
  "productWishlist",
  "productReport",
  "productAlternative",
  "productView",
  "productUpdateSubscription",
  "fashionCollection",
  "fashionCollectionProduct",
  "fashionProductColorImage",
  "fashionProductLike",
  "fashionGoClick",
  "fashionGetup",
  "fashionGetupProduct",
  "announcement",
  "contentPage",
  "navigationMenu",
  "navigationItem",
  "siteSetting",
  "activityLog",
  "securityEvent",
  "downloadEvent",
  "analyticsEvent",
  "notification",
  "supportMessage",
] as const;

const TABLE_TO_DELEGATE: Record<string, string> = {
  users: "user",
  products: "product",
  productDescriptionVersions: "productDescriptionVersion",
  categories: "category",
  subcategories: "subcategory",
  mediaAssets: "mediaAsset",
  productMedia: "productMedia",
  downloadConfigs: "productDownloadConfig",
  apkVersions: "productApkVersion",
  productTags: "productTag",
  productTagLinks: "productTagLink",
  productReviews: "productReview",
  productWishlists: "productWishlist",
  productReports: "productReport",
  productAlternatives: "productAlternative",
  productViews: "productView",
  productUpdateSubscriptions: "productUpdateSubscription",
  fashionCollections: "fashionCollection",
  fashionCollectionProducts: "fashionCollectionProduct",
  fashionProductColorImages: "fashionProductColorImage",
  fashionProductLikes: "fashionProductLike",
  fashionGoClicks: "fashionGoClick",
  fashionGetups: "fashionGetup",
  fashionGetupProducts: "fashionGetupProduct",
  announcements: "announcement",
  contentPages: "contentPage",
  navigationMenus: "navigationMenu",
  navigationItems: "navigationItem",
  siteSettings: "siteSetting",
  adminAccounts: "adminAccount",
  activityLogs: "activityLog",
  securityEvents: "securityEvent",
  downloadEvents: "downloadEvent",
  analyticsEvents: "analyticsEvent",
  notifications: "notification",
  supportMessages: "supportMessage",
  backupRecords: "backupRecord",
};

function jsonReplacer(_key: string, value: unknown) {
  if (typeof value === "bigint") {
    return value.toString();
  }

  return value;
}

function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { success: false, message },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

function jsonSuccess(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(
    { success: true, ...data },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function sanitizeSiteSettings(
  records: Record<string, unknown>[]
) {
  return records.filter((record) => {
    const group =
      typeof record.group === "string"
        ? record.group.toLowerCase()
        : "";

    const key =
      typeof record.key === "string"
        ? record.key.toLowerCase()
        : "";

    if (group === "admin-security") {
      return false;
    }

    if (
      /password|secret|token|otp|session|api[_-]?key|private[_-]?key/.test(
        key
      )
    ) {
      return false;
    }

    return true;
  });
}

function prepareRestoreRecord(
  delegateName: string,
  input: unknown
): Record<string, unknown> {
  if (!isRecord(input)) {
    throw new Error("Backup contains an invalid database record.");
  }

  const record: Record<string, unknown> = {
    ...input,
  };

  // Never import or overwrite administrator credentials.
  // Admin references are detached when restoring into another database.
  const nullableAdminRelations: Record<string, string[]> = {
    productDescriptionVersion: ["createdById"],
    mediaAsset: ["uploadedById"],
    announcement: ["createdById"],
    contentPage: ["createdById"],
    activityLog: ["adminId"],
    securityEvent: ["adminId"],
    notification: ["adminId"],
    supportMessage: ["assignedAdminId"],
  };

  for (const field of nullableAdminRelations[delegateName] ?? []) {
    if (field in record) {
      record[field] = null;
    }
  }

  // Convert JSON date strings back into Date objects.
  for (const [key, value] of Object.entries(record)) {
    if (
      typeof value === "string" &&
      /At$/.test(key) &&
      value.length > 0
    ) {
      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid date value in ${delegateName}.${key}.`);
      }

      record[key] = date;
    }
  }

  // Prisma BigInt fields are serialized as strings in the JSON backup.
  if (
    typeof record.fileSize === "string" &&
    /^\d+$/.test(record.fileSize)
  ) {
    record.fileSize = BigInt(record.fileSize);
  }

  return record;
}

async function createDatabaseBackup(sessionEmail: string) {
  const [
    users,
    products,
    productDescriptionVersions,
    categories,
    subcategories,
    mediaAssets,
    productMedia,
    downloadConfigs,
    apkVersions,
    productTags,
    productTagLinks,
    productReviews,
    productWishlists,
    productReports,
    productAlternatives,
    productViews,
    productUpdateSubscriptions,
    fashionCollections,
    fashionCollectionProducts,
    fashionProductColorImages,
    fashionProductLikes,
    fashionGoClicks,
    fashionGetups,
    fashionGetupProducts,
    announcements,
    contentPages,
    navigationMenus,
    navigationItems,
    siteSettings,
    adminAccounts,
    activityLogs,
    securityEvents,
    downloadEvents,
    analyticsEvents,
    notifications,
    supportMessages,
    backupRecords,
  ] = await Promise.all([
    prisma.user.findMany(),
    prisma.product.findMany(),
    prisma.productDescriptionVersion.findMany(),
    prisma.category.findMany(),
    prisma.subcategory.findMany(),
    prisma.mediaAsset.findMany(),
    prisma.productMedia.findMany(),
    prisma.productDownloadConfig.findMany(),
    prisma.productApkVersion.findMany(),
    prisma.productTag.findMany(),
    prisma.productTagLink.findMany(),
    prisma.productReview.findMany(),
    prisma.productWishlist.findMany(),
    prisma.productReport.findMany(),
    prisma.productAlternative.findMany(),
    prisma.productView.findMany(),
    prisma.productUpdateSubscription.findMany(),
    prisma.fashionCollection.findMany(),
    prisma.fashionCollectionProduct.findMany(),
    prisma.fashionProductColorImage.findMany(),
    prisma.fashionProductLike.findMany(),
    prisma.fashionGoClick.findMany(),
    prisma.fashionGetup.findMany(),
    prisma.fashionGetupProduct.findMany(),
    prisma.announcement.findMany(),
    prisma.contentPage.findMany(),
    prisma.navigationMenu.findMany(),
    prisma.navigationItem.findMany(),
    prisma.siteSetting.findMany(),
    prisma.adminAccount.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.activityLog.findMany(),
    prisma.securityEvent.findMany(),
    prisma.downloadEvent.findMany(),
    prisma.analyticsEvent.findMany(),
    prisma.notification.findMany(),
    prisma.supportMessage.findMany(),
    prisma.backupRecord.findMany(),
  ]);

  const exportedAt = new Date();

  const tables = {
    users,
    products,
    productDescriptionVersions,
    categories,
    subcategories,
    mediaAssets,
    productMedia,
    downloadConfigs,
    apkVersions,
    productTags,
    productTagLinks,
    productReviews,
    productWishlists,
    productReports,
    productAlternatives,
    productViews,
    productUpdateSubscriptions,
    fashionCollections,
    fashionCollectionProducts,
    fashionProductColorImages,
    fashionProductLikes,
    fashionGoClicks,
    fashionGetups,
    fashionGetupProducts,
    announcements,
    contentPages,
    navigationMenus,
    navigationItems,
    siteSettings: sanitizeSiteSettings(
      siteSettings as unknown as Record<string, unknown>[]
    ),
    adminAccounts,
    activityLogs,
    securityEvents,
    downloadEvents,
    analyticsEvents,
    notifications,
    supportMessages,
    backupRecords,
  };

  return {
    application: APPLICATION,
    formatVersion: FORMAT_VERSION,
    backupType: "DATABASE",
    exportedAt: exportedAt.toISOString(),
    exportedBy: sessionEmail,
    tables,
    security: {
      adminPasswordHashesIncluded: false,
      sessionSecretsIncluded: false,
      adminSecuritySettingsIncluded: false,
      note:
        "Administrator credentials, session secrets and temporary security settings are excluded.",
    },
    limitations: [
      "This is a logical database backup, not a physical PostgreSQL backup.",
      "Uploaded media binaries are backed up separately through the Media Backup workflow.",
      "Administrator accounts and password hashes are intentionally not restored.",
    ],
  };
}

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return jsonError("Unauthorized", 401);
  }

  try {
    const backup = await createDatabaseBackup(session.email);
    const content = JSON.stringify(backup, jsonReplacer, 2);

    const checksum = createHash("sha256")
      .update(content)
      .digest("hex");

    const exportedAt = new Date();

    const fileName = `dimension-nexus-database-${exportedAt
      .toISOString()
      .replace(/[:.]/g, "-")}.json`;

    const fileSize = Buffer.byteLength(content, "utf8");

    await prisma.backupRecord.create({
      data: {
        fileName,
        backupType: "DATABASE",
        status: "COMPLETED",
        fileSize: BigInt(fileSize),
        checksum,
        completedAt: new Date(),
      },
    });

    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(fileSize),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Backup-Checksum": checksum,
      },
    });
  } catch (error) {
    console.error("Database backup export failed:", error);

    return jsonError(
      "Database backup could not be generated. Check the server logs.",
      500
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return jsonError("Unauthorized", 401);
  }

  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");

  if (
    (origin && origin !== request.nextUrl.origin) ||
    fetchSite === "cross-site"
  ) {
    return jsonError("Cross-origin request is not allowed.", 403);
  }

  const contentLength = Number(
    request.headers.get("content-length")
  );

  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_RESTORE_BYTES
  ) {
    return jsonError("Backup file is too large.", 413);
  }

  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return jsonError("Could not read the backup file.");
  }

  if (
    new TextEncoder().encode(rawBody).byteLength >
    MAX_RESTORE_BYTES
  ) {
    return jsonError("Backup file is too large.", 413);
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return jsonError("The selected file is not valid JSON.");
  }

  if (!isRecord(parsed)) {
    return jsonError("Invalid backup structure.");
  }

  if (
    parsed.application !== APPLICATION ||
    ![1, FORMAT_VERSION].includes(
      Number(parsed.formatVersion)
    ) ||
    parsed.backupType !== "DATABASE" ||
    !isRecord(parsed.tables)
  ) {
    return jsonError(
      "This file is not a supported Dimension Nexus database backup."
    );
  }

  const tables = parsed.tables as BackupTables;

  let totalRecords = 0;

  for (const [tableName, records] of Object.entries(tables)) {
    if (!(tableName in TABLE_TO_DELEGATE)) {
      return jsonError(`Unsupported backup table: ${tableName}.`);
    }

    if (!Array.isArray(records)) {
      return jsonError(`Invalid data in backup table: ${tableName}.`);
    }

    totalRecords += records.length;

    if (totalRecords > MAX_RESTORE_RECORDS) {
      return jsonError(
        `Backup exceeds the ${MAX_RESTORE_RECORDS} record restore limit.`,
        413
      );
    }
  }

  // These tables are validated but deliberately not imported.
  // Admin login credentials and local backup history remain unchanged.
  const excludedTables = new Set([
    "adminAccounts",
    "backupRecords",
  ]);

  let restored = 0;
  let skipped = 0;

  try {
    await prisma.$transaction(
      async (tx) => {
        const transaction = tx as unknown as Record<
          string,
          unknown
        >;

        for (const delegateName of RESTORE_ORDER) {
          const tableName = Object.entries(
            TABLE_TO_DELEGATE
          ).find(([, value]) => value === delegateName)?.[0];

          if (!tableName || excludedTables.has(tableName)) {
            continue;
          }

          const rows = tables[tableName];

          if (!rows || rows.length === 0) {
            continue;
          }

          const delegate = transaction[
            delegateName
          ] as RestoreDelegate | undefined;

          if (
            !delegate ||
            typeof delegate.createMany !== "function"
          ) {
            throw new Error(
              `Restore delegate is unavailable: ${delegateName}.`
            );
          }

          const prepared = rows.map((row) =>
            prepareRestoreRecord(delegateName, row)
          );

          const result = await delegate.createMany({
            data: prepared,
            skipDuplicates: true,
          });

          restored += result.count;
          skipped += prepared.length - result.count;
        }
      },
      {
        maxWait: 10000,
        timeout: 120000,
      }
    );

    await prisma.backupRecord.create({
      data: {
        fileName: "database-restore.json",
        backupType: "DATABASE_RESTORE",
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    return jsonSuccess({
      message:
        "Database restore completed. Existing records were preserved; duplicate records were skipped.",
      restoredRecords: restored,
      skippedRecords: skipped,
      adminAccountsRestored: false,
      restoreMode: "SAFE_MERGE",
    });
  } catch (error) {
    console.error("Database restore failed:", error);

    return jsonError(
      "Database restore failed. No partial database changes were committed. Check server logs and backup compatibility.",
      500
    );
  }
}
