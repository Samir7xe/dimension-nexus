BEGIN;

-- 1. Create the AnnouncementProduct join table.
CREATE TABLE "AnnouncementProduct" (
    "announcementId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnouncementProduct_pkey"
        PRIMARY KEY ("announcementId", "productId")
);

-- 2. Preserve existing Announcement-to-Product relationships.
INSERT INTO "AnnouncementProduct" (
    "announcementId",
    "productId"
)
SELECT
    "id",
    "productId"
FROM "Announcement"
WHERE "productId" IS NOT NULL
ON CONFLICT ("announcementId", "productId") DO NOTHING;

-- 3. Create indexes and foreign keys.
CREATE INDEX "AnnouncementProduct_productId_idx"
ON "AnnouncementProduct"("productId");

ALTER TABLE "AnnouncementProduct"
ADD CONSTRAINT "AnnouncementProduct_announcementId_fkey"
FOREIGN KEY ("announcementId")
REFERENCES "Announcement"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "AnnouncementProduct"
ADD CONSTRAINT "AnnouncementProduct_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

-- 4. Remove the old single-product relationship.
DROP INDEX IF EXISTS "Announcement_productId_isActive_idx";

ALTER TABLE "Announcement"
DROP CONSTRAINT IF EXISTS "Announcement_productId_fkey";

ALTER TABLE "Announcement"
DROP COLUMN "productId";

COMMIT;
