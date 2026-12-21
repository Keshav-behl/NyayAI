-- CreateEnum
CREATE TYPE "MatterStatus" AS ENUM ('ACTIVE', 'DISPOSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "HearingSource" AS ENUM ('MANUAL', 'IMPORT', 'COURT_DATA');

-- CreateTable
CREATE TABLE "matters" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientName" TEXT,
    "clientPhone" TEXT,
    "court" TEXT NOT NULL,
    "caseType" TEXT,
    "caseNumber" TEXT,
    "cnr" TEXT,
    "stage" TEXT,
    "status" "MatterStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "matters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hearings" (
    "id" TEXT NOT NULL,
    "matterId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "purpose" TEXT,
    "outcome" TEXT,
    "note" TEXT,
    "source" "HearingSource" NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hearings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "matters_ownerId_status_idx" ON "matters"("ownerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "matters_ownerId_cnr_key" ON "matters"("ownerId", "cnr");

-- CreateIndex
CREATE INDEX "hearings_ownerId_date_idx" ON "hearings"("ownerId", "date");

-- CreateIndex
CREATE INDEX "hearings_matterId_idx" ON "hearings"("matterId");

-- AddForeignKey
ALTER TABLE "matters" ADD CONSTRAINT "matters_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hearings" ADD CONSTRAINT "hearings_matterId_fkey" FOREIGN KEY ("matterId") REFERENCES "matters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
