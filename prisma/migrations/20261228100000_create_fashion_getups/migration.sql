
BEGIN;

-- 1. Create FashionGetup table.
CREATE TABLE "FashionGetup" (
    "id" TEXT NOT NULL,
    "imageMediaId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FashionGetup_pkey" PRIMARY KEY ("id")
);

-- 2. Create FashionGetupProduct table.
CREATE TABLE "FashionGetupProduct" (
    "id" TEXT NOT NULL,
    "getupId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FashionGetupProduct_pkey" PRIMARY KEY ("id")
);

-- 3. Create indexes.
CREATE INDEX "FashionGetup_isActive_displayOrder_idx"
ON "FashionGetup"("isActive", "displayOrder");

CREATE INDEX "FashionGetup_createdAt_idx"
ON "FashionGetup"("createdAt");

CREATE UNIQUE INDEX "FashionGetupProduct_getupId_productId_key"
ON "FashionGetupProduct"("getupId", "productId");

CREATE INDEX "FashionGetupProduct_getupId_displayOrder_idx"
ON "FashionGetupProduct"("getupId", "displayOrder");

CREATE INDEX "FashionGetupProduct_productId_idx"
ON "FashionGetupProduct"("productId");

-- 4. Add FashionGetup image relation.
ALTER TABLE "FashionGetup"
ADD CONSTRAINT "FashionGetup_imageMediaId_fkey"
FOREIGN KEY ("imageMediaId")
REFERENCES "MediaAsset"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- 5. Add Getup relation.
ALTER TABLE "FashionGetupProduct"
ADD CONSTRAINT "FashionGetupProduct_getupId_fkey"
FOREIGN KEY ("getupId")
REFERENCES "FashionGetup"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

-- 6. Add Product relation.
ALTER TABLE "FashionGetupProduct"
ADD CONSTRAINT "FashionGetupProduct_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

COMMIT;
