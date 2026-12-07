import "server-only";

import { prisma } from "@/libs/prisma";
import { StatusProposal } from "@/generated/prisma/enums";
import { userIsValidAndHasRole } from "@/libs/dal";

export async function getAllProposal(status?: StatusProposal[]) {
  const { currentRole } = await userIsValidAndHasRole("Dosen Capstone Project", "Kaprodi");

  try {
    const isDosenCapstoneProject = currentRole === "Dosen Capstone Project";

    const allProposal = await prisma.proposal.findMany({
      where: {
        ...(isDosenCapstoneProject && { status: { not: "Arsip" } }),
        ...(status?.length && { status: { in: status } }),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        judul: true,
        mitra: true,
        status: true,
        createdAt: true,
        tim: {
          select: {
            nama: true,
          },
        },
      },
    });

    return allProposal.map((proposal) => ({
      id: proposal.id,
      judul: proposal.judul,
      mitra: proposal.mitra,
      status: proposal.status,
      namaTim: proposal.tim.nama,
      tanggalPengajuan: proposal.createdAt,
    }));
  } catch (error) {
    console.log("❌ Get All Proposal Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getProposalById(id: string) {
  const { currentRole } = await userIsValidAndHasRole("Dosen Capstone Project", "Kaprodi");

  try {
    const isDosenCapstoneProject = currentRole === "Dosen Capstone Project";

    const proposal = await prisma.proposal.findUnique({
      where: {
        id,
        ...(isDosenCapstoneProject && { status: { not: "Arsip" } }),
      },
      select: {
        id: true,
        filePath: true,
        fileName: true,
        fileSize: true,
        judul: true,
        mitra: true,
        status: true,
        createdAt: true,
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
        tim: {
          select: {
            nama: true,
            anggotaTim: {
              select: {
                kategoriCapstone: true,
                peran: true,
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
              },
            },
          },
        },
      },
    });

    if (!proposal) return null;

    return {
      id: proposal.id,
      filePath: proposal.filePath,
      fileName: proposal.fileName,
      fileSize: proposal.fileSize,
      judul: proposal.judul,
      mitra: proposal.mitra,
      status: proposal.status,
      tim: {
        nama: proposal.tim.nama,
        anggotaTim: proposal.tim.anggotaTim.map((anggota) => ({
          nim: anggota.mahasiswa.nim,
          namaLengkap: anggota.mahasiswa.user.namaLengkap,
          fotoProfil: anggota.mahasiswa.user.fotoProfil,
          kategoriCapstone: anggota.kategoriCapstone,
          peran: anggota.peran,
        })),
      },
      reviews: proposal.reviews.map((review) => ({
        id: review.id,
        status: review.status,
        catatan: review.catatan,
        tanggal: review.createdAt,
        dosen: {
          namaLengkap: review.dosen?.user?.namaLengkap ?? "Dosen Capstone Project",
          fotoProfil: review.dosen?.user?.fotoProfil,
        },
      })),
    };
  } catch (error) {
    console.log("❌ Get Proposal By ID Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}

export async function getMahasiswaProposalManagementData() {
  const { id: mahasiswaId } = await userIsValidAndHasRole("Mahasiswa");

  try {
    const mahasiswaMembership = await prisma.anggotaTim.findUnique({
      where: { mahasiswaId },
      select: {
        peran: true,
        tim: {
          select: {
            anggotaTim: {
              select: {
                statusPersetujuan: true,
              },
            },
            proposal: {
              select: {
                id: true,
                judul: true,
                mitra: true,
                filePath: true,
                fileName: true,
                fileSize: true,
                status: true,
                reviews: {
                  orderBy: { createdAt: "desc" },
                  select: {
                    id: true,
                    catatan: true,
                    status: true,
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
        },
      },
    });

    if (!mahasiswaMembership) {
      return {
        hasTeam: false,
        isKetua: true,
        isTeamComplete: false,
        proposal: undefined,
      };
    }

    const team = mahasiswaMembership.tim;
    const isKetua = mahasiswaMembership.peran === "Ketua";
    const isTeamComplete = team.anggotaTim.every((anggota) => anggota.statusPersetujuan === "Disetujui");

    const proposal = team.proposal;
    const proposalReviews = proposal?.reviews?.map((review) => ({
      id: review.id,
      catatan: review.catatan,
      status: review.status,
      tanggal: review.createdAt,
      dosen: {
        namaLengkap: review.dosen?.user?.namaLengkap ?? "Dosen Capstone Project",
        fotoProfil: review.dosen?.user?.fotoProfil,
      },
    }));

    const formattedProposal = proposal
      ? {
          id: proposal.id,
          judul: proposal.judul,
          mitra: proposal.mitra,
          filePath: proposal.filePath,
          fileName: proposal.fileName,
          fileSize: proposal.fileSize,
          status: proposal.status,
          reviews: proposalReviews ?? [],
        }
      : undefined;

    return {
      hasTeam: true,
      isKetua,
      isTeamComplete,
      proposal: formattedProposal,
    };
  } catch (error) {
    console.log("❌ Get Mahasiswa Proposal Management Data Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}
