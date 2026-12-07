-- What an oud house sells: pure oud oil, oud wood and burners.
ALTER TYPE "Form" ADD VALUE 'OUD_OIL';
ALTER TYPE "Form" ADD VALUE 'OUD_WOOD';
ALTER TYPE "Form" ADD VALUE 'MABKHARA';

-- A burner is not a scent: these are null for a MABKHARA only (the seed validates it).
ALTER TABLE "Fragrance" ALTER COLUMN "family" DROP NOT NULL,
ALTER COLUMN "structure" DROP NOT NULL,
ALTER COLUMN "intensity" DROP NOT NULL,
ALTER COLUMN "wear" DROP NOT NULL,
ADD COLUMN "origin" TEXT;

-- One sample size per product: 2 ml for oils and perfumes, 6 g for bakhoor and oud wood.
ALTER TABLE "Variant" ADD COLUMN "sample" BOOLEAN NOT NULL DEFAULT false;
