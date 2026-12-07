import "server-only";

import { prisma } from "@/libs/prisma";
import { userIsValidAndHasRole } from "@/libs/dal";
import { StatusKelas, StatusMahasiswa } from "@/generated/prisma/enums";

interface GetAllKelasFilter {
  status?: StatusKelas[];
}

type MahasiswaStatusCount = Record<StatusMahasiswa, number>;

export async function getAllKelas({ status }: GetAllKelasFilter = {}) {
  await userIsValidAndHasRole("Kaprodi");

  try {
    const kelasList = await prisma.kelas.findMany({
      where: {
        ...(status?.length && { status: { in: status } }),
      },
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nama: true,
        kode: true,
        angkatan: true,
        status: true,
      },
    });

    if (kelasList.length === 0) return [];

    const kelasIds = kelasList.map((kelas) => kelas.id);

    const groupedCounts = await prisma.mahasiswa.groupBy({
      by: ["kelasId", "status"],
      _count: { _all: true },
      where: { kelasId: { in: kelasIds } },
    });

    const countMap = new Map<string, MahasiswaStatusCount>();

    for (const row of groupedCounts) {
      const current = countMap.get(row.kelasId) ?? ({} as MahasiswaStatusCount);
      current[row.status] = row?._count?._all ?? 0;
      countMap.set(row.kelasId, current);
    }

    return kelasList.map((kelas) => {
      const kelasTotalByStatus = countMap.get(kelas.id) ?? ({} as MahasiswaStatusCount);

      let totalMahasiswa: number;

      const totalArsip = kelasTotalByStatus["Arsip"] ?? 0;
      const totalAktif = kelasTotalByStatus["Aktif"] ?? 0;
      const totalTuntas = kelasTotalByStatus["Tuntas"] ?? 0;
      const totalNonaktif = kelasTotalByStatus["Nonaktif"] ?? 0;

      if (kelas.status === "Arsip") {
        totalMahasiswa = totalArsip;
      } else {
        totalMahasiswa = totalAktif + totalTuntas + totalNonaktif;
      }

      return {
        id: kelas.id,
        nama: kelas.nama,
        kode: kelas.kode,
        angkatan: kelas.angkatan,
        status: kelas.status,
        totalMahasiswa,
      };
    });
  } catch (error) {
    console.log("❌ Get All Kelas Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getKelasById(id: string) {
  await userIsValidAndHasRole("Kaprodi");

  try {
    const kelas = await prisma.kelas.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        kode: true,
        angkatan: true,
        status: true,
      },
    });

    if (!kelas) return null;

    return {
      id: kelas.id,
      nama: kelas.nama,
      kode: kelas.kode,
      angkatan: kelas.angkatan,
      status: kelas.status,
    };
  } catch (error) {
    console.log("❌ Get Kelas By ID Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}
