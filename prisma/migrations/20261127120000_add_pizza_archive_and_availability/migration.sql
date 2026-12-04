-- Additive only: two NOT NULL columns with defaults, so every existing row
-- becomes "not archived, available" with no data rewrite risk.
ALTER TABLE "Pizza"
  ADD COLUMN "isArchived" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "isAvailable" BOOLEAN NOT NULL DEFAULT true;
