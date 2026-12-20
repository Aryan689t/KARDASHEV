-- Enforce at most one active version per resource at the database level
CREATE UNIQUE INDEX "resource_versions_one_active_per_resource_idx"
ON "public"."resource_versions" ("resource_id")
WHERE "is_active" = true;
