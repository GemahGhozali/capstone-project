import "server-only";

import { prisma } from "@/libs/prisma";
import { StatusResume } from "@/generated/prisma/enums";
import { userIsValidAndHasRole } from "@/libs/dal";

export async function getAllResume(status?: StatusResume[]) {
  const { id: userId, currentRole } = await userIsValidAndHasRole("Dosen Pembimbing", "Kaprodi");

  try {
    const isDosenPembimbing = currentRole === "Dosen Pembimbing";

    const allResume = await prisma.resume.findMany({
      where: {
        ...(isDosenPembimbing && { dosenId: userId, status: { not: "Arsip" } }),
        ...(status?.length && { status: { in: status } }),
      },
      orderBy: { mahasiswa: { nim: "asc" } },
      select: {
        id: true,
        status: true,
        subjudul: true,
        createdAt: true,
        proposal: {
          select: {
            mitra: true,
          },
        },
        mahasiswa: {
          select: {
            nim: true,
            user: {
              select: {
                namaLengkap: true,
                fotoProfil: true,
              },
            },
          },
        },
        dosen: {
          select: {
            user: {
              select: {
                namaLengkap: true,
              },
            },
          },
        },
      },
    });

    return allResume.map((resume) => ({
      id: resume.id,
      status: resume.status,
      subjudul: resume.subjudul,
      mitra: resume.proposal.mitra,
      namaMahasiswa: resume.mahasiswa.user.namaLengkap,
      nim: resume.mahasiswa.nim,
      fotoProfil: resume.mahasiswa.user.fotoProfil,
      tanggalPengajuan: resume.createdAt,
      dosenPembimbing: resume.dosen?.user.namaLengkap,
    }));
  } catch (error) {
    console.log("❌ Get All Resume Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getResumeById(id: string) {
  const { id: userId, currentRole } = await userIsValidAndHasRole("Dosen Pembimbing", "Kaprodi");

  try {
    const isDosenPembimbing = currentRole === "Dosen Pembimbing";

    const resume = await prisma.resume.findUnique({
      where: {
        id,
        ...(isDosenPembimbing && { dosenId: userId, status: { not: "Arsip" } }),
      },
      select: {
        id: true,
        filePath: true,
        fileName: true,
        fileSize: true,
        subjudul: true,
        status: true,

        // Informasi Dosen Pembimbing
        dosen: {
          select: {
            nip: true,
            user: {
              select: {
                id: true,
                namaLengkap: true,
                fotoProfil: true,
              },
            },
          },
        },

        // Informasi Proposal
        proposal: {
          select: {
            judul: true,
            mitra: true,
          },
        },

        // Informasi Mahasiswa
        mahasiswa: {
          select: {
            nim: true,
            anggotaTim: {
              select: {
                kategoriCapstone: true,
              },
            },
            kelas: {
              select: {
                nama: true,
                angkatan: true,
              },
            },
            user: {
              select: {
                namaLengkap: true,
                fotoProfil: true,
              },
            },
          },
        },

        // List Riwayat Review
        reviews: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            status: true,
            catatan: true,
            createdAt: true,
            dosen: {
              select: {
                user: {
                  select: {
                    namaLengkap: true,
                    fotoProfil: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!resume) return null;

    return {
      id: resume.id,
      filePath: resume.filePath,
      fileName: resume.fileName,
      fileSize: resume.fileSize,
      subjudul: resume.subjudul,
      status: resume.status,
      reviews: resume.reviews.map((review) => ({
        id: review.id,
        status: review.status,
        catatan: review.catatan,
        tanggal: review.createdAt,
        dosen: {
          namaLengkap: review.dosen?.user.namaLengkap ?? "Dosen Pembimbing",
          fotoProfil: review.dosen?.user.fotoProfil,
        },
      })),
      mahasiswa: {
        nim: resume.mahasiswa.nim,
        namaLengkap: resume.mahasiswa.user.namaLengkap,
        fotoProfil: resume.mahasiswa.user.fotoProfil,
        kelas: resume.mahasiswa.kelas,
        kategoriCapstone: resume.mahasiswa.anggotaTim?.kategoriCapstone!,
      },
      proposal: {
        judul: resume.proposal.judul,
        mitra: resume.proposal.mitra,
      },
      dosen: {
        id: resume.dosen?.user?.id,
        namaLengkap: resume.dosen?.user.namaLengkap ?? "Dosen Pembimbing",
        fotoProfil: resume.dosen?.user.fotoProfil,
        nip: resume.dosen?.nip ?? "NIP tidak teridentifikasi",
      },
    };
  } catch (error) {
    console.log("❌ Get Resume By ID Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getMahasiswaResumeManagementData() {
  const { id: mahasiswaId } = await userIsValidAndHasRole("Mahasiswa");

  try {
    const mahasiswa = await prisma.mahasiswa.findFirst({
      where: { id: mahasiswaId },
      select: {
        anggotaTim: {
          select: {
            tim: {
              select: {
                proposal: {
                  select: {
                    status: true,
                  },
                },
              },
            },
          },
        },
        resume: {
          select: {
            id: true,
            subjudul: true,
            filePath: true,
            fileName: true,
            fileSize: true,
            status: true,
            dosen: {
              select: {
                nip: true,
                user: {
                  select: {
                    id: true,
                    namaLengkap: true,
                    fotoProfil: true,
                  },
                },
              },
            },
            proposal: {
              select: {
                judul: true,
                mitra: true,
              },
            },
            reviews: {
              orderBy: { createdAt: "desc" },
              select: {
                id: true,
                status: true,
                catatan: true,
                createdAt: true,
                dosen: {
                  select: {
                    user: {
                      select: {
                        namaLengkap: true,
                        fotoProfil: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const proposal = mahasiswa?.anggotaTim?.tim?.proposal;
    const resume = mahasiswa?.resume;

    return {
      proposal,
      resume: resume
        ? {
            id: resume.id,
            subjudul: resume.subjudul,
            filePath: resume.filePath,
            fileName: resume.fileName,
            fileSize: resume.fileSize,
            status: resume.status,
            reviews: resume.reviews.map((review) => ({
              id: review.id,
              status: review.status,
              catatan: review.catatan,
              tanggal: review.createdAt,
              dosen: {
                namaLengkap: review.dosen?.user.namaLengkap ?? "Dosen Pembimbing",
                fotoProfil: review.dosen?.user.fotoProfil,
              },
            })),
            proposal: {
              judul: resume.proposal.judul,
              mitra: resume.proposal.mitra,
            },
            dosen: {
              id: resume.dosen?.user?.id,
              namaLengkap: resume.dosen?.user?.namaLengkap ?? "Dosen Pembimbing",
              fotoProfil: resume.dosen?.user.fotoProfil,
              nip: resume.dosen?.nip ?? "NIP tidak teridentifikasi",
            },
          }
        : undefined,
    };
  } catch (error) {
    console.log("❌ Get Mahasiswa Resume Management Data Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getAuthenticatedMahasiswaResume() {
  const { id: mahasiswaId } = await userIsValidAndHasRole("Mahasiswa");

  try {
    const mahasiswa = await prisma.mahasiswa.findUnique({
      where: { id: mahasiswaId },
      select: { id: true, resume: { select: { status: true } } },
    });

    return mahasiswa?.resume;
  } catch (error) {
    console.log("❌ Get Authenticated Mahasiswa Resume Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}
