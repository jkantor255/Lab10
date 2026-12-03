-- The composite index supports category-filtered catalogue queries ordered by
-- the bytewise name key and ID. It replaces the now-redundant category index.
DROP INDEX "Product_categoryId_idx";

CREATE INDEX "Product_catalog_name_idx"
ON "Product" ("categoryId", "nameSortKey", "id");

-- Product codes are part of the persisted Lab 06 URL/data contract.
ALTER TABLE "Product"
ADD CONSTRAINT "product_code_ascii_length"
CHECK ("code" ~ '^[A-Z0-9]{10}$');
