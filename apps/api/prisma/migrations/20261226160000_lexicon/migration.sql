-- CreateEnum
CREATE TYPE "PartOfSpeech" AS ENUM ('NOUN', 'VERB', 'ADJECTIVE', 'OTHER');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MASCULINE', 'FEMININE', 'NEUTER');

-- CreateEnum
CREATE TYPE "LexiconStatus" AS ENUM ('VERIFIED', 'UNVERIFIED');

-- CreateTable
CREATE TABLE "LexiconEntry" (
    "id" UUID NOT NULL,
    "lemma" TEXT NOT NULL,
    "partOfSpeech" "PartOfSpeech" NOT NULL,
    "gender" "Gender",
    "plurals" TEXT[] NOT NULL,
    "source" TEXT NOT NULL,
    "status" "LexiconStatus" NOT NULL,

    CONSTRAINT "LexiconEntry_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "LexiconEntry_verified_noun_has_gender_or_plural"
        CHECK ("status" <> 'VERIFIED' OR "partOfSpeech" <> 'NOUN'
            OR "gender" IS NOT NULL OR cardinality("plurals") > 0)
);

-- CreateIndex
-- NULLS NOT DISTINCT, so words without a gender cannot be saved twice either.
CREATE UNIQUE INDEX "LexiconEntry_lemma_partOfSpeech_gender_plurals_key"
    ON "LexiconEntry"("lemma", "partOfSpeech", "gender", "plurals") NULLS NOT DISTINCT;
