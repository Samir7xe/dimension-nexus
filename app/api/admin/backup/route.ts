import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonReplacer(_key: string, value: unknown) {
  if (typeof value === "bigint") {
    return value.toString();
  }

  return value;
}

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const [
      users,
      products,
      categories,
      subcategories,
      mediaAssets,
      productMedia,
      downloadConfigs,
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
    ] = await Promise.all([
      prisma.user.findMany(),
      prisma.product.findMany(),
      prisma.category.findMany(),
      prisma.subcategory.findMany(),
      prisma.mediaAsset.findMany(),
      prisma.productMedia.findMany(),
      prisma.productDownloadConfig.findMany(),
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
    ]);

    const exportedAt = new Date();

    const backup = {
      application: "Dimension Nexus",
      formatVersion: 1,
      backupType: "DATABASE",
      exportedAt: exportedAt.toISOString(),
      exportedBy: session.email,
      tables: {
        users,
        products,
        categories,
        subcategories,
        mediaAssets,
        productMedia,
        downloadConfigs,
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
      },
      security: {
        adminPasswordHashesIncluded: false,
        sessionSecretsIncluded: false,
        note: "Admin password hashes and session secrets are intentionally excluded.",
      },
      limitations: [
        "Uploaded media file binaries are not included. Only their database metadata and URLs are exported.",
        "This export is a data backup, not a complete PostgreSQL physical backup.",
      ],
    };

    const content = JSON.stringify(backup, jsonReplacer, 2);
    const checksum = createHash("sha256")
      .update(content)
      .digest("hex");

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

    return NextResponse.json(
      {
        success: false,
        message: "Database backup could not be generated.",
      },
      { status: 500 }
    );
  }
}
