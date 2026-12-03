import "server-only";

import { prisma } from "@/libs/prisma";

export async function getAllKelas() {
  const classList = await prisma.kelas.findMany({
    select: {
      id: true,
      nama: true,
      kode: true,
      angkatan: true,
      status: true,
      _count: {
        select: {
          mahasiswa: true,
        },
      },
    },
  });

  return classList.map((kelas) => ({
    id: kelas.id,
    nama: kelas.nama,
    kode: kelas.kode,
    angkatan: kelas.angkatan,
    status: kelas.status,
    totalMahasiswa: kelas._count.mahasiswa,
  }));
}
