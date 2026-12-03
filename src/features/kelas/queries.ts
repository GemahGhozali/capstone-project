import "server-only";

import { prisma } from "@/libs/prisma";
import { StatusKelas } from "@/generated/prisma/enums";

interface GetAllKelasFilter {
  status?: StatusKelas[];
}

export async function getAllKelas({ status }: GetAllKelasFilter = {}) {
  const classList = await prisma.kelas.findMany({
    where: {
      ...(status?.length && { AND: [{ status: { in: status } }] }),
    },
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
