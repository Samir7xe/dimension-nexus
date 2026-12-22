-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."AdminRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUPPORT');

-- CreateEnum
CREATE TYPE "public"."AnnouncementType" AS ENUM ('INFO', 'SUCCESS', 'WARNING', 'IMPORTANT');

-- CreateEnum
CREATE TYPE "public"."BackupStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "public"."DownloadEventType" AS ENUM ('APK_DOWNLOAD', 'PLAY_STORE_CLICK');

-- CreateEnum
CREATE TYPE "public"."DownloadMode" AS ENUM ('APK', 'PLAY_STORE', 'COMING_SOON');

-- CreateEnum
CREATE TYPE "public"."MediaType" AS ENUM ('IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "public"."NotificationType" AS ENUM ('INFO', 'SUCCESS', 'WARNING', 'IMPORTANT');

-- CreateEnum
CREATE TYPE "public"."ProductReportReason" AS ENUM ('BROKEN_LINK', 'INCORRECT_INFORMATION', 'SECURITY_CONCERN', 'COPYRIGHT', 'INAPPROPRIATE_CONTENT', 'OTHER');

-- CreateEnum
CREATE TYPE "public"."ProductReportStatus" AS ENUM ('PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "public"."ProductType" AS ENUM ('ANDROID_APK', 'PLAY_STORE_APP', 'WEBSITE', 'WEB_APP', 'ONLINE_TOOL', 'DIGITAL_PRODUCT', 'FASHION');

-- CreateEnum
CREATE TYPE "public"."PublishStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "public"."ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."SupportStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateTable
CREATE TABLE "public"."ActivityLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "action" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "description" TEXT,
    "targetId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AdminAccount" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "public"."AdminRole" NOT NULL DEFAULT 'ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "emailVerifiedAt" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AnalyticsEvent" (
    "id" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "path" TEXT,
    "visitorId" TEXT,
    "sessionId" TEXT,
    "country" TEXT,
    "deviceType" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Announcement" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "public"."AnnouncementType" NOT NULL DEFAULT 'INFO',
    "productId" TEXT,
    "isGlobal" BOOLEAN NOT NULL DEFAULT false,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."BackupRecord" (
    "id" TEXT NOT NULL,
    "fileName" TEXT,
    "storageLocation" TEXT,
    "status" "public"."BackupStatus" NOT NULL DEFAULT 'PENDING',
    "backupType" TEXT NOT NULL DEFAULT 'manual',
    "fileSize" BIGINT,
    "checksum" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "BackupRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ContentPage" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "status" "public"."PublishStatus" NOT NULL DEFAULT 'draft',
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "seoKeywords" TEXT,
    "canonicalUrl" TEXT,
    "createdById" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DownloadEvent" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT,
    "eventType" "public"."DownloadEventType" NOT NULL,
    "visitorId" TEXT,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "referrer" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DownloadEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FashionCollection" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FashionCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FashionCollectionProduct" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FashionCollectionProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FashionGoClick" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "visitorId" TEXT,
    "targetUrl" TEXT NOT NULL,
    "referrer" TEXT,
    "userAgent" TEXT,
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FashionGoClick_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FashionProductColorImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "colorName" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FashionProductColorImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."FashionProductLike" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FashionProductLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MediaAsset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "storageKey" TEXT,
    "mimeType" TEXT,
    "mediaType" "public"."MediaType" NOT NULL DEFAULT 'OTHER',
    "fileSize" BIGINT,
    "altText" TEXT,
    "folder" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."NavigationItem" (
    "id" TEXT NOT NULL,
    "menuId" TEXT NOT NULL,
    "parentId" TEXT,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "target" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NavigationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."NavigationMenu" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NavigationMenu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Notification" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" "public"."NotificationType" NOT NULL DEFAULT 'INFO',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "adminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "canonicalUrl" TEXT,
    "categoryId" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "logoMediaId" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "publishStatus" "public"."PublishStatus" NOT NULL DEFAULT 'draft',
    "publishedAt" TIMESTAMP(3),
    "seoDescription" TEXT,
    "seoKeywords" TEXT,
    "seoTitle" TEXT,
    "shortDescription" TEXT,
    "subcategoryId" TEXT,
    "type" "public"."ProductType" NOT NULL DEFAULT 'DIGITAL_PRODUCT',
    "accessUrl" TEXT,
    "configuration" JSONB,
    "developerName" TEXT,
    "developerUrl" TEXT,
    "documentationUrl" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "licenseType" TEXT,
    "packageName" TEXT,
    "platforms" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pricingModel" TEXT,
    "supportUrl" TEXT,
    "systemRequirements" JSONB,
    "websiteUrl" TEXT,
    "fashionAffiliateUrl" TEXT,
    "fashionAvailability" TEXT,
    "fashionSeason" TEXT,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "originalPrice" DECIMAL(12,2),
    "sellingPrice" DECIMAL(12,2),
    "customType" TEXT,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductAlternative" (
    "id" TEXT NOT NULL,
    "sourceProductId" TEXT NOT NULL,
    "targetProductId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductAlternative_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductApkVersion" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "versionName" TEXT NOT NULL,
    "versionCode" INTEGER NOT NULL,
    "packageName" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT,
    "fileSize" BIGINT,
    "releaseNotes" TEXT,
    "minSupportedVersionCode" INTEGER,
    "isLatest" BOOLEAN NOT NULL DEFAULT false,
    "forceUpdate" BOOLEAN NOT NULL DEFAULT false,
    "status" "public"."PublishStatus" NOT NULL DEFAULT 'draft',
    "publishedAt" TIMESTAMP(3),
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductApkVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductDescriptionVersion" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "description" TEXT,
    "changeNote" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductDescriptionVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductDownloadConfig" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "mode" "public"."DownloadMode" NOT NULL,
    "apkUrl" TEXT,
    "playStoreUrl" TEXT,
    "comingSoonMessage" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductDownloadConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductMedia" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductReport" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "visitorId" TEXT,
    "reporterName" TEXT,
    "reporterEmail" TEXT,
    "reason" "public"."ProductReportReason" NOT NULL,
    "message" TEXT,
    "status" "public"."ProductReportStatus" NOT NULL DEFAULT 'PENDING',
    "adminNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductReview" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT,
    "visitorId" TEXT,
    "reviewerName" TEXT,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "comment" TEXT,
    "status" "public"."ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "adminReply" TEXT,
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductTag" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductTagLink" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductTagLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductUpdateSubscription" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "email" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductUpdateSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductView" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "visitorId" TEXT,
    "sessionId" TEXT,
    "referrer" TEXT,
    "deviceType" TEXT,
    "country" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProductWishlist" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT,
    "visitorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductWishlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SecurityEvent" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "eventType" TEXT NOT NULL,
    "description" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SiteSetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'general',
    "description" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Subcategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "categoryId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subcategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SupportMessage" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "assignedAdminId" TEXT,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "public"."SupportStatus" NOT NULL DEFAULT 'OPEN',
    "adminReply" TEXT,
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "googleId" TEXT,
    "emailVerifiedAt" TIMESTAMP(3),
    "verifiedPhone" TEXT,
    "phoneVerifiedAt" TIMESTAMP(3),
    "facebookId" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActivityLog_adminId_createdAt_idx" ON "public"."ActivityLog"("adminId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ActivityLog_module_createdAt_idx" ON "public"."ActivityLog"("module" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "AdminAccount_email_key" ON "public"."AdminAccount"("email" ASC);

-- CreateIndex
CREATE INDEX "AnalyticsEvent_eventName_createdAt_idx" ON "public"."AnalyticsEvent"("eventName" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "AnalyticsEvent_path_createdAt_idx" ON "public"."AnalyticsEvent"("path" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "Announcement_isGlobal_isActive_idx" ON "public"."Announcement"("isGlobal" ASC, "isActive" ASC);

-- CreateIndex
CREATE INDEX "Announcement_productId_isActive_idx" ON "public"."Announcement"("productId" ASC, "isActive" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "public"."Category"("slug" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ContentPage_slug_key" ON "public"."ContentPage"("slug" ASC);

-- CreateIndex
CREATE INDEX "ContentPage_status_idx" ON "public"."ContentPage"("status" ASC);

-- CreateIndex
CREATE INDEX "DownloadEvent_productId_eventType_createdAt_idx" ON "public"."DownloadEvent"("productId" ASC, "eventType" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "DownloadEvent_visitorId_createdAt_idx" ON "public"."DownloadEvent"("visitorId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "FashionCollection_createdAt_idx" ON "public"."FashionCollection"("createdAt" ASC);

-- CreateIndex
CREATE INDEX "FashionCollection_isActive_displayOrder_idx" ON "public"."FashionCollection"("isActive" ASC, "displayOrder" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "FashionCollection_slug_key" ON "public"."FashionCollection"("slug" ASC);

-- CreateIndex
CREATE INDEX "FashionCollectionProduct_collectionId_displayOrder_idx" ON "public"."FashionCollectionProduct"("collectionId" ASC, "displayOrder" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "FashionCollectionProduct_collectionId_productId_key" ON "public"."FashionCollectionProduct"("collectionId" ASC, "productId" ASC);

-- CreateIndex
CREATE INDEX "FashionCollectionProduct_productId_idx" ON "public"."FashionCollectionProduct"("productId" ASC);

-- CreateIndex
CREATE INDEX "FashionGoClick_productId_createdAt_idx" ON "public"."FashionGoClick"("productId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "FashionGoClick_visitorId_createdAt_idx" ON "public"."FashionGoClick"("visitorId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "FashionProductColorImage_mediaId_idx" ON "public"."FashionProductColorImage"("mediaId" ASC);

-- CreateIndex
CREATE INDEX "FashionProductColorImage_productId_displayOrder_idx" ON "public"."FashionProductColorImage"("productId" ASC, "displayOrder" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "FashionProductColorImage_productId_mediaId_key" ON "public"."FashionProductColorImage"("productId" ASC, "mediaId" ASC);

-- CreateIndex
CREATE INDEX "FashionProductLike_productId_createdAt_idx" ON "public"."FashionProductLike"("productId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "FashionProductLike_productId_visitorId_key" ON "public"."FashionProductLike"("productId" ASC, "visitorId" ASC);

-- CreateIndex
CREATE INDEX "FashionProductLike_visitorId_idx" ON "public"."FashionProductLike"("visitorId" ASC);

-- CreateIndex
CREATE INDEX "MediaAsset_createdAt_idx" ON "public"."MediaAsset"("createdAt" ASC);

-- CreateIndex
CREATE INDEX "MediaAsset_folder_idx" ON "public"."MediaAsset"("folder" ASC);

-- CreateIndex
CREATE INDEX "MediaAsset_mediaType_idx" ON "public"."MediaAsset"("mediaType" ASC);

-- CreateIndex
CREATE INDEX "NavigationItem_menuId_displayOrder_idx" ON "public"."NavigationItem"("menuId" ASC, "displayOrder" ASC);

-- CreateIndex
CREATE INDEX "NavigationItem_parentId_idx" ON "public"."NavigationItem"("parentId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "NavigationMenu_location_key" ON "public"."NavigationMenu"("location" ASC);

-- CreateIndex
CREATE INDEX "Notification_adminId_isRead_createdAt_idx" ON "public"."Notification"("adminId" ASC, "isRead" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "Product_categoryId_idx" ON "public"."Product"("categoryId" ASC);

-- CreateIndex
CREATE INDEX "Product_displayOrder_idx" ON "public"."Product"("displayOrder" ASC);

-- CreateIndex
CREATE INDEX "Product_isFeatured_publishStatus_idx" ON "public"."Product"("isFeatured" ASC, "publishStatus" ASC);

-- CreateIndex
CREATE INDEX "Product_isVerified_idx" ON "public"."Product"("isVerified" ASC);

-- CreateIndex
CREATE INDEX "Product_publishStatus_isVisible_idx" ON "public"."Product"("publishStatus" ASC, "isVisible" ASC);

-- CreateIndex
CREATE INDEX "Product_publishedAt_idx" ON "public"."Product"("publishedAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "public"."Product"("slug" ASC);

-- CreateIndex
CREATE INDEX "Product_subcategoryId_idx" ON "public"."Product"("subcategoryId" ASC);

-- CreateIndex
CREATE INDEX "Product_type_publishStatus_idx" ON "public"."Product"("type" ASC, "publishStatus" ASC);

-- CreateIndex
CREATE INDEX "ProductAlternative_sourceProductId_displayOrder_idx" ON "public"."ProductAlternative"("sourceProductId" ASC, "displayOrder" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductAlternative_sourceProductId_targetProductId_key" ON "public"."ProductAlternative"("sourceProductId" ASC, "targetProductId" ASC);

-- CreateIndex
CREATE INDEX "ProductAlternative_targetProductId_idx" ON "public"."ProductAlternative"("targetProductId" ASC);

-- CreateIndex
CREATE INDEX "ProductApkVersion_productId_isLatest_idx" ON "public"."ProductApkVersion"("productId" ASC, "isLatest" ASC);

-- CreateIndex
CREATE INDEX "ProductApkVersion_productId_status_idx" ON "public"."ProductApkVersion"("productId" ASC, "status" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductApkVersion_productId_versionCode_key" ON "public"."ProductApkVersion"("productId" ASC, "versionCode" ASC);

-- CreateIndex
CREATE INDEX "ProductApkVersion_publishedAt_idx" ON "public"."ProductApkVersion"("publishedAt" ASC);

-- CreateIndex
CREATE INDEX "ProductDescriptionVersion_createdById_createdAt_idx" ON "public"."ProductDescriptionVersion"("createdById" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ProductDescriptionVersion_productId_createdAt_idx" ON "public"."ProductDescriptionVersion"("productId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductDescriptionVersion_productId_version_key" ON "public"."ProductDescriptionVersion"("productId" ASC, "version" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductDownloadConfig_productId_key" ON "public"."ProductDownloadConfig"("productId" ASC);

-- CreateIndex
CREATE INDEX "ProductMedia_productId_displayOrder_idx" ON "public"."ProductMedia"("productId" ASC, "displayOrder" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductMedia_productId_mediaId_key" ON "public"."ProductMedia"("productId" ASC, "mediaId" ASC);

-- CreateIndex
CREATE INDEX "ProductReport_productId_status_createdAt_idx" ON "public"."ProductReport"("productId" ASC, "status" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ProductReport_status_createdAt_idx" ON "public"."ProductReport"("status" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ProductReview_productId_status_createdAt_idx" ON "public"."ProductReview"("productId" ASC, "status" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ProductReview_userId_idx" ON "public"."ProductReview"("userId" ASC);

-- CreateIndex
CREATE INDEX "ProductReview_visitorId_idx" ON "public"."ProductReview"("visitorId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductTag_slug_key" ON "public"."ProductTag"("slug" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductTagLink_productId_tagId_key" ON "public"."ProductTagLink"("productId" ASC, "tagId" ASC);

-- CreateIndex
CREATE INDEX "ProductTagLink_tagId_idx" ON "public"."ProductTagLink"("tagId" ASC);

-- CreateIndex
CREATE INDEX "ProductUpdateSubscription_email_idx" ON "public"."ProductUpdateSubscription"("email" ASC);

-- CreateIndex
CREATE INDEX "ProductUpdateSubscription_productId_isActive_idx" ON "public"."ProductUpdateSubscription"("productId" ASC, "isActive" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductUpdateSubscription_productId_visitorId_key" ON "public"."ProductUpdateSubscription"("productId" ASC, "visitorId" ASC);

-- CreateIndex
CREATE INDEX "ProductView_productId_createdAt_idx" ON "public"."ProductView"("productId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ProductView_sessionId_idx" ON "public"."ProductView"("sessionId" ASC);

-- CreateIndex
CREATE INDEX "ProductView_visitorId_createdAt_idx" ON "public"."ProductView"("visitorId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "ProductWishlist_productId_visitorId_key" ON "public"."ProductWishlist"("productId" ASC, "visitorId" ASC);

-- CreateIndex
CREATE INDEX "ProductWishlist_userId_createdAt_idx" ON "public"."ProductWishlist"("userId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "ProductWishlist_visitorId_createdAt_idx" ON "public"."ProductWishlist"("visitorId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "SecurityEvent_adminId_createdAt_idx" ON "public"."SecurityEvent"("adminId" ASC, "createdAt" ASC);

-- CreateIndex
CREATE INDEX "SecurityEvent_eventType_createdAt_idx" ON "public"."SecurityEvent"("eventType" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "SiteSetting_key_key" ON "public"."SiteSetting"("key" ASC);

-- CreateIndex
CREATE INDEX "Subcategory_categoryId_idx" ON "public"."Subcategory"("categoryId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "Subcategory_categoryId_slug_key" ON "public"."Subcategory"("categoryId" ASC, "slug" ASC);

-- CreateIndex
CREATE INDEX "SupportMessage_assignedAdminId_idx" ON "public"."SupportMessage"("assignedAdminId" ASC);

-- CreateIndex
CREATE INDEX "SupportMessage_status_createdAt_idx" ON "public"."SupportMessage"("status" ASC, "createdAt" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "User_facebookId_key" ON "public"."User"("facebookId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "public"."User"("googleId" ASC);

-- CreateIndex
CREATE UNIQUE INDEX "User_verifiedPhone_key" ON "public"."User"("verifiedPhone" ASC);

-- AddForeignKey
ALTER TABLE "public"."ActivityLog" ADD CONSTRAINT "ActivityLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."AdminAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Announcement" ADD CONSTRAINT "Announcement_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."AdminAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Announcement" ADD CONSTRAINT "Announcement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ContentPage" ADD CONSTRAINT "ContentPage_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."AdminAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DownloadEvent" ADD CONSTRAINT "DownloadEvent_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DownloadEvent" ADD CONSTRAINT "DownloadEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FashionCollectionProduct" ADD CONSTRAINT "FashionCollectionProduct_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "public"."FashionCollection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FashionCollectionProduct" ADD CONSTRAINT "FashionCollectionProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FashionGoClick" ADD CONSTRAINT "FashionGoClick_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FashionProductColorImage" ADD CONSTRAINT "FashionProductColorImage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "public"."MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FashionProductColorImage" ADD CONSTRAINT "FashionProductColorImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."FashionProductLike" ADD CONSTRAINT "FashionProductLike_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MediaAsset" ADD CONSTRAINT "MediaAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "public"."AdminAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."NavigationItem" ADD CONSTRAINT "NavigationItem_menuId_fkey" FOREIGN KEY ("menuId") REFERENCES "public"."NavigationMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."NavigationItem" ADD CONSTRAINT "NavigationItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "public"."NavigationItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Notification" ADD CONSTRAINT "Notification_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."AdminAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "public"."Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_logoMediaId_fkey" FOREIGN KEY ("logoMediaId") REFERENCES "public"."MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "public"."Subcategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductAlternative" ADD CONSTRAINT "ProductAlternative_sourceProductId_fkey" FOREIGN KEY ("sourceProductId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductAlternative" ADD CONSTRAINT "ProductAlternative_targetProductId_fkey" FOREIGN KEY ("targetProductId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductApkVersion" ADD CONSTRAINT "ProductApkVersion_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductDescriptionVersion" ADD CONSTRAINT "ProductDescriptionVersion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "public"."AdminAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductDescriptionVersion" ADD CONSTRAINT "ProductDescriptionVersion_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductDownloadConfig" ADD CONSTRAINT "ProductDownloadConfig_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductMedia" ADD CONSTRAINT "ProductMedia_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "public"."MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductMedia" ADD CONSTRAINT "ProductMedia_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductReport" ADD CONSTRAINT "ProductReport_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductReview" ADD CONSTRAINT "ProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductReview" ADD CONSTRAINT "ProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductTagLink" ADD CONSTRAINT "ProductTagLink_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductTagLink" ADD CONSTRAINT "ProductTagLink_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "public"."ProductTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductUpdateSubscription" ADD CONSTRAINT "ProductUpdateSubscription_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductView" ADD CONSTRAINT "ProductView_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductWishlist" ADD CONSTRAINT "ProductWishlist_productId_fkey" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProductWishlist" ADD CONSTRAINT "ProductWishlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SecurityEvent" ADD CONSTRAINT "SecurityEvent_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."AdminAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Subcategory" ADD CONSTRAINT "Subcategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "public"."Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SupportMessage" ADD CONSTRAINT "SupportMessage_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "public"."AdminAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SupportMessage" ADD CONSTRAINT "SupportMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
