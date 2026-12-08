-- AlterTable
ALTER TABLE "Doctor" ADD COLUMN     "photoAlt" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "photoMediaId" TEXT;

-- AddForeignKey
ALTER TABLE "Doctor" ADD CONSTRAINT "Doctor_photoMediaId_fkey" FOREIGN KEY ("photoMediaId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
