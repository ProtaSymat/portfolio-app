-- CreateEnum
CREATE TYPE "SkillStatus" AS ENUM ('mastered', 'learning', 'hidden');

-- CreateTable
CREATE TABLE "skill_categories" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "nameFr" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skill_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "nameFr" TEXT,
    "status" "SkillStatus" NOT NULL DEFAULT 'mastered',
    "position" INTEGER NOT NULL DEFAULT 0,
    "categoryId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_texts" (
    "key" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_texts_pkey" PRIMARY KEY ("key","locale")
);

-- CreateIndex
CREATE INDEX "skills_categoryId_position_idx" ON "skills"("categoryId", "position");

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "skill_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "skill_categories" ("name", "nameFr", "position", "updatedAt") VALUES ('Front-end', 'Front-end', 0, CURRENT_TIMESTAMP);
INSERT INTO "skills" ("name", "status", "position", "categoryId", "updatedAt")
SELECT v.name, v.status::"SkillStatus", v.position, c.id, CURRENT_TIMESTAMP
FROM (VALUES
  ('HTML5', 'mastered', 0),
  ('CSS3', 'mastered', 1),
  ('SASS', 'mastered', 2),
  ('Bootstrap', 'mastered', 3),
  ('Tailwind CSS', 'mastered', 4),
  ('JavaScript', 'mastered', 5),
  ('TypeScript', 'mastered', 6),
  ('React', 'mastered', 7),
  ('Angular', 'mastered', 8),
  ('Next.js', 'mastered', 9),
  ('Gulp', 'mastered', 10),
  ('Vite', 'mastered', 11),
  ('Parcel', 'mastered', 12),
  ('Framer Motion', 'mastered', 13),
  ('Three.js', 'mastered', 14)
) AS v(name, status, position)
CROSS JOIN (SELECT id FROM "skill_categories" WHERE "name" = 'Front-end' ORDER BY id DESC LIMIT 1) c;
INSERT INTO "skill_categories" ("name", "nameFr", "position", "updatedAt") VALUES ('Back-end', 'Back-end', 1, CURRENT_TIMESTAMP);
INSERT INTO "skills" ("name", "status", "position", "categoryId", "updatedAt")
SELECT v.name, v.status::"SkillStatus", v.position, c.id, CURRENT_TIMESTAMP
FROM (VALUES
  ('PHP', 'mastered', 0),
  ('SQL', 'mastered', 1),
  ('MySQL', 'mastered', 2),
  ('PostgreSQL', 'mastered', 3),
  ('NoSQL', 'mastered', 4),
  ('Symfony', 'mastered', 5),
  ('CakePHP', 'mastered', 6),
  ('Laravel', 'mastered', 7),
  ('Node.js', 'mastered', 8),
  ('NestJS', 'mastered', 9),
  ('Prisma', 'mastered', 10),
  ('Postman', 'mastered', 11),
  ('Docker', 'mastered', 12),
  ('Jenkins', 'mastered', 13),
  ('Git', 'mastered', 14),
  ('WordPress', 'mastered', 15),
  ('Shopify', 'mastered', 16),
  ('Wix', 'mastered', 17),
  ('REST API', 'mastered', 18),
  ('COBOL', 'learning', 19),
  ('C#', 'learning', 20)
) AS v(name, status, position)
CROSS JOIN (SELECT id FROM "skill_categories" WHERE "name" = 'Back-end' ORDER BY id DESC LIMIT 1) c;
INSERT INTO "skill_categories" ("name", "nameFr", "position", "updatedAt") VALUES ('Others', 'Autres', 2, CURRENT_TIMESTAMP);
INSERT INTO "skills" ("name", "status", "position", "categoryId", "updatedAt")
SELECT v.name, v.status::"SkillStatus", v.position, c.id, CURRENT_TIMESTAMP
FROM (VALUES
  ('Lua', 'mastered', 0),
  ('Microservices', 'mastered', 1),
  ('CI/CD', 'mastered', 2),
  ('Agile', 'mastered', 3),
  ('Scrum', 'mastered', 4),
  ('Figma', 'mastered', 5),
  ('UX/UI', 'mastered', 6),
  ('InDesign', 'mastered', 7),
  ('Photoshop', 'mastered', 8),
  ('Illustrator', 'mastered', 9)
) AS v(name, status, position)
CROSS JOIN (SELECT id FROM "skill_categories" WHERE "name" = 'Others' ORDER BY id DESC LIMIT 1) c;
