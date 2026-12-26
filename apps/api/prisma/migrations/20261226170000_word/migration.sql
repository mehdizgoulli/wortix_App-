-- CreateEnum
CREATE TYPE "Level" AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1', 'C2');

-- CreateEnum
CREATE TYPE "Topic" AS ENUM ('ALLTAG', 'TERMINE', 'BANK', 'FREUNDE', 'ARBEIT');

-- CreateTable
CREATE TABLE "Word" (
    "id" UUID NOT NULL,
    "lexiconEntryId" UUID NOT NULL,
    "plural" TEXT,
    "isPluralRare" BOOLEAN NOT NULL,
    "femaleEntryId" UUID,
    "emoji" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "example" TEXT NOT NULL,
    "phrase" TEXT NOT NULL,
    "topic" "Topic" NOT NULL,
    "level" "Level" NOT NULL,
    "confusableGroup" TEXT,
    "position" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL,

    CONSTRAINT "Word_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_acceptedEntries" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_acceptedEntries_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Word_lexiconEntryId_key" ON "Word"("lexiconEntryId");

-- CreateIndex
CREATE INDEX "_acceptedEntries_B_index" ON "_acceptedEntries"("B");

-- AddForeignKey
ALTER TABLE "Word" ADD CONSTRAINT "Word_lexiconEntryId_fkey" FOREIGN KEY ("lexiconEntryId") REFERENCES "LexiconEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Word" ADD CONSTRAINT "Word_femaleEntryId_fkey" FOREIGN KEY ("femaleEntryId") REFERENCES "LexiconEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_acceptedEntries" ADD CONSTRAINT "_acceptedEntries_A_fkey" FOREIGN KEY ("A") REFERENCES "LexiconEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_acceptedEntries" ADD CONSTRAINT "_acceptedEntries_B_fkey" FOREIGN KEY ("B") REFERENCES "Word"("id") ON DELETE CASCADE ON UPDATE CASCADE;

