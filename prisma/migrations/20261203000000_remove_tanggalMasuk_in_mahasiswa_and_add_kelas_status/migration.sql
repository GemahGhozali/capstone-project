-- CreateEnum
CREATE TYPE "StatusKelas" AS ENUM ('Aktif', 'Arsip');

-- AlterTable
ALTER TABLE "mahasiswa" DROP COLUMN "tanggal_masuk";

-- AlterTable
ALTER TABLE "kelas" ADD COLUMN     "status" "StatusKelas" NOT NULL DEFAULT 'Aktif';
