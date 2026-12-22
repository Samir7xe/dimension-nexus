
BEGIN;

-- 1. Create new enums.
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

-- 2. Add Fashion-specific product fields.
ALTER TABLE "Product"
ADD COLUMN "fashionGender" "FashionGender",
ADD COLUMN "fashionAgeGroup" "FashionAgeGroup";

-- 3. Add category scope.
ALTER TABLE "Category"
ADD COLUMN "scope" "CategoryScope" NOT NULL DEFAULT 'FASHION';

-- 4. Classify existing categories.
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

-- 5. Prepare mixed-category mapping.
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

-- 6. Remove old global uniqueness BEFORE inserting duplicates.
ALTER TABLE "Category"
DROP CONSTRAINT IF EXISTS "Category_slug_key";

DROP INDEX IF EXISTS "Category_slug_key";

-- 7. Duplicate mixed categories for applications.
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

-- 8. Prepare subcategory mapping.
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

-- 9. Duplicate subcategories.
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

-- 10. Move only non-Fashion products.
UPDATE "Product" AS p
SET
  "categoryId" = cm."newCategoryId",
  "subcategoryId" = COALESCE(
    (
      SELECT sm."newSubcategoryId"
      FROM "_MixedSubcategoryMap" AS sm
      WHERE sm."oldSubcategoryId" = p."subcategoryId"
    ),
    p."subcategoryId"
  )
FROM "_MixedCategoryMap" AS cm
WHERE p."categoryId" = cm."oldCategoryId"
  AND p."type" <> 'FASHION';

-- 11. Create scoped category uniqueness.
CREATE UNIQUE INDEX "Category_scope_slug_key"
ON "Category" ("scope", "slug");

CREATE INDEX "Category_scope_displayOrder_idx"
ON "Category" ("scope", "displayOrder");

-- 12. Remove temporary default.
ALTER TABLE "Category"
ALTER COLUMN "scope" DROP DEFAULT;

COMMIT;
