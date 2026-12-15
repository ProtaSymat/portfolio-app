-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "galleryHidden" TEXT[] DEFAULT ARRAY[]::TEXT[];
