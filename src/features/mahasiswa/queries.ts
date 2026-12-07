import "server-only";

import { prisma } from "@/libs/prisma";
import { StatusMahasiswa } from "@/generated/prisma/enums";
import { userIsValidAndHasRole } from "@/libs/dal";

interface GetAllMahasiswaFilter {
  status?: StatusMahasiswa[];
  kelasId?: string;
}

export async function getAllMahasiswa({ status, kelasId }: GetAllMahasiswaFilter = {}) {
  await userIsValidAndHasRole("Kaprodi");

  try {
    const mahasiswaList = await prisma.mahasiswa.findMany({
      where: {
        ...(status?.length && { status: { in: status } }),
        ...(kelasId && { kelasId }),
      },
      orderBy: { nim: "asc" },
      select: {
        nim: true,
        status: true,
        kelas: {
          select: { nama: true, angkatan: true },
        },
        user: {
          select: {
            id: true,
            namaLengkap: true,
            fotoProfil: true,
          },
        },
      },
    });

    return mahasiswaList.map((mahasiswa) => {
      const { user: account } = mahasiswa;

      return {
        id: account.id,
        fotoProfil: account.fotoProfil,
        namaLengkap: account.namaLengkap,
        nim: mahasiswa.nim,
        kelas: mahasiswa.kelas,
        status: mahasiswa.status,
      };
    });
  } catch (error) {
    console.log("❌ Get All Mahasiswa Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getMahasiswaById(id: string) {
  await userIsValidAndHasRole("Kaprodi");

  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        namaLengkap: true,
        alamatEmail: true,
        fotoProfil: true,
        mahasiswa: {
          select: {
            nim: true,
            status: true,
            kelas: {
              select: {
                id: true,
                nama: true,
                angkatan: true,
              },
            },
          },
        },
      },
    });

    if (!user || !user.mahasiswa) return null;

    const { mahasiswa } = user;

    return {
      id,
      fotoProfil: user.fotoProfil,
      namaLengkap: user.namaLengkap,
      nim: mahasiswa.nim,
      kelas: mahasiswa.kelas,
      status: mahasiswa.status,
      alamatEmail: user.alamatEmail,
    };
  } catch (error) {
    console.log("❌ Get Mahasiswa By ID Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}
