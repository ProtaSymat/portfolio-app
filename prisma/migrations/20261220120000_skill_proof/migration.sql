-- AlterTable
ALTER TABLE "skills" ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "proof" TEXT,
ADD COLUMN     "proofFr" TEXT;
