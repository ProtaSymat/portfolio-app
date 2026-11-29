-- AlterTable (additive only: new nullable / defaulted columns)
ALTER TABLE "projects" ADD COLUMN     "descriptionFr" TEXT,
ADD COLUMN     "imageAlts" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "published" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "titleFr" TEXT;

-- CreateIndex
CREATE INDEX "projects_published_position_idx" ON "projects"("published", "position");

-- Initial manual order = current public order (highlighted first, then newest)
UPDATE "projects" p
SET "position" = o.rn
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY "highlight" DESC, "createdAt" DESC, id DESC) AS rn
  FROM "projects"
) o
WHERE p.id = o.id;
