-- What each realm sells, in plain words. Existing rows get an empty string
-- until the seed fills them; the default is dropped so new rows must set it.
ALTER TABLE "Realm" ADD COLUMN "taglineEn" TEXT NOT NULL DEFAULT '',
ADD COLUMN "taglineAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Realm" ALTER COLUMN "taglineEn" DROP DEFAULT,
ALTER COLUMN "taglineAr" DROP DEFAULT;
