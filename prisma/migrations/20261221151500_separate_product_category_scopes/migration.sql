BEGIN;

-- 1. Create the new enums.
CREATE TYPE "FashionGender" AS ENUM (
  'MALE',
  'FEMALE'
);

CREATE TYPE "FashionAgeGroup" AS ENUM (
  'CHILD',
  'TEENAGER',
  'ADULT',
  'ELDERLY'
);

CREATE TYPE "CategoryScope" AS ENUM (
  'FASHION',
  'APPLICATION_PRODUCT'
);

-- 2. Add Fashion-specific fields to Product.
ALTER TABLE "Product"
ADD COLUMN "fashionGender" "FashionGender",
ADD COLUMN "fashionAgeGroup" "FashionAgeGroup";

-- 3. Add Category scope.
-- Existing categories initially remain in Fashion.
ALTER TABLE "Category"
ADD COLUMN "scope" "CategoryScope" NOT NULL DEFAULT 'FASHION';

-- 4. Classify categories that are already linked to products.
-- Categories containing Fashion products remain Fashion.
-- Categories containing only non-Fashion products become Application Product.
UPDATE "Category" AS c
SET "scope" = CASE
  WHEN EXISTS (
    SELECT 1
    FROM "Product" AS p
    WHERE p."categoryId" = c."id"
      AND p."type" = 'FASHION'
  )
  THEN 'FASHION'::"CategoryScope"

  WHEN EXISTS (
    SELECT 1
    FROM "Product" AS p
    WHERE p."categoryId" = c."id"
      AND p."type" <> 'FASHION'
  )
  THEN 'APPLICATION_PRODUCT'::"CategoryScope"

  ELSE 'FASHION'::"CategoryScope"
END;

-- 5. Keep a mapping for categories that contain both
-- Fashion and Application Products.
CREATE TEMP TABLE "_MixedCategoryMap" (
  "oldCategoryId" TEXT PRIMARY KEY,
  "newCategoryId" TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO "_MixedCategoryMap" (
  "oldCategoryId",
  "newCategoryId"
)
SELECT
  c."id",
  'app_' || md5(c."id")
FROM "Category" AS c
WHERE EXISTS (
  SELECT 1
  FROM "Product" AS p
  WHERE p."categoryId" = c."id"
    AND p."type" = 'FASHION'
)
AND EXISTS (
  SELECT 1
  FROM "Product" AS p
  WHERE p."categoryId" = c."id"
    AND p."type" <> 'FASHION'
);

-- 6. Duplicate mixed categories for Application Products.
-- The original category remains assigned to Fashion.
INSERT INTO "Category" (
  "id",
  "name",
  "slug",
  "scope",
  "description",
  "displayOrder",
  "isVisible",
  "createdAt",
  "updatedAt"
)
SELECT
  m."newCategoryId",
  c."name",
  c."slug",
  'APPLICATION_PRODUCT'::"CategoryScope",
  c."description",
  c."displayOrder",
  c."isVisible",
  c."createdAt",
  c."updatedAt"
FROM "Category" AS c
INNER JOIN "_MixedCategoryMap" AS m
  ON m."oldCategoryId" = c."id";

-- 7. Keep a mapping for duplicated subcategories.
CREATE TEMP TABLE "_MixedSubcategoryMap" (
  "oldSubcategoryId" TEXT PRIMARY KEY,
  "newSubcategoryId" TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO "_MixedSubcategoryMap" (
  "oldSubcategoryId",
  "newSubcategoryId"
)
SELECT
  s."id",
  'app_' || md5(s."id")
FROM "Subcategory" AS s
INNER JOIN "_MixedCategoryMap" AS m
  ON m."oldCategoryId" = s."categoryId";

-- 8. Duplicate subcategories under the new Application categories.
INSERT INTO "Subcategory" (
  "id",
  "name",
  "slug",
  "description",
  "categoryId",
  "displayOrder",
  "isVisible",
  "createdAt",
  "updatedAt"
)
SELECT
  sm."newSubcategoryId",
  s."name",
  s."slug",
  s."description",
  cm."newCategoryId",
  s."displayOrder",
  s."isVisible",
  s."createdAt",
  s."updatedAt"
FROM "Subcategory" AS s
INNER JOIN "_MixedSubcategoryMap" AS sm
  ON sm."oldSubcategoryId" = s."id"
INNER JOIN "_MixedCategoryMap" AS cm
  ON cm."oldCategoryId" = s."categoryId";

-- 9. Move only non-Fashion products to the duplicated categories.
-- Their original Fashion category and subcategory remain intact.
UPDATE "Product" AS p
SET
  "categoryId" = cm."newCategoryId",
  "subcategoryId" = COALESCE(
    sm."newSubcategoryId",
    p."subcategoryId"
  )
FROM "_MixedCategoryMap" AS cm
LEFT JOIN "_MixedSubcategoryMap" AS sm
  ON sm."oldSubcategoryId" = p."subcategoryId"
WHERE p."categoryId" = cm."oldCategoryId"
  AND p."type" <> 'FASHION';

-- 10. Replace the old globally unique slug constraint
-- with uniqueness within each category scope.
DROP INDEX IF EXISTS "Category_slug_key";

CREATE UNIQUE INDEX "Category_scope_slug_key"
ON "Category" ("scope", "slug");

-- 11. Add an index for scope-based category ordering.
CREATE INDEX "Category_scope_displayOrder_idx"
ON "Category" ("scope", "displayOrder");

-- 12. Remove the temporary default.
-- New categories must explicitly specify their scope.
ALTER TABLE "Category"
ALTER COLUMN "scope" DROP DEFAULT;

COMMIT;
