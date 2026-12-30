-- Add Weekly Offer category scope.
ALTER TYPE "CategoryScope"
ADD VALUE 'WEEKLY_OFFER';

-- Create Weekly Offer product assignment table.
CREATE TABLE "WeeklyOfferProduct" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyOfferProduct_pkey" PRIMARY KEY ("id")
);

-- One product can belong to only one Weekly Offer category.
CREATE UNIQUE INDEX "WeeklyOfferProduct_productId_key"
ON "WeeklyOfferProduct"("productId");

CREATE INDEX "WeeklyOfferProduct_categoryId_isEnabled_endsAt_idx"
ON "WeeklyOfferProduct"("categoryId", "isEnabled", "endsAt");

CREATE INDEX "WeeklyOfferProduct_isEnabled_endsAt_idx"
ON "WeeklyOfferProduct"("isEnabled", "endsAt");

-- Connect assignments to existing products and categories.
ALTER TABLE "WeeklyOfferProduct"
ADD CONSTRAINT "WeeklyOfferProduct_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "WeeklyOfferProduct"
ADD CONSTRAINT "WeeklyOfferProduct_categoryId_fkey"
FOREIGN KEY ("categoryId")
REFERENCES "Category"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
