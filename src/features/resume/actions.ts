"use server";

import {
  ResumeInput,
  ReviewResumeInput,
  SubmitResumeSchema,
  UpdateResumeSchema,
  ReviewResumeSchema,
  BulkArchiveResumeSchema,
  BulkUnarchiveResumeSchema,
} from "./schemas";

import { prisma } from "@/libs/prisma";
import { StatusResume } from "@/generated/prisma/enums";
import { formatZodError } from "@/utils/format-zod-error";
import { ActionResponse } from "@/types";
import { unstable_rethrow } from "next/navigation";
import { userIsValidAndHasRole } from "@/libs/dal";
import { deleteFile, uploadFile } from "@/utils/file";
import { validateDosenPembimbing } from "@/features/dosen/services";

export async function submitResume(data: ResumeInput): Promise<ActionResponse> {
  const parsed = SubmitResumeSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { subjudul, dosenId, file } = parsed.data;

  try {
    const { id: mahasiswaId, namaLengkap: mahasiswaName } = await userIsValidAndHasRole("Mahasiswa");

    const mahasiswa = await prisma.mahasiswa.findUnique({
      where: { id: mahasiswaId },
      select: {
        anggotaTim: {
          select: {
            tim: {
              select: {
                proposal: {
                  select: {
                    id: true,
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
          },
        },
      },
    });

    // Validasi 1 : Cek apakah mahasiswa sudah berada didalam tim
    const anggotaTim = mahasiswa?.anggotaTim;

    if (!anggotaTim) {
      return { success: false, message: "Anda belum terdaftar di dalam tim manapun!" };
    }

    // Validasi 2 : Cek apakah tim mahasiswa sudah mengajukan proposal
    const proposal = anggotaTim.tim.proposal;

    if (!proposal) {
      return { success: false, message: "Tim Anda belum mengajukan proposal!" };
    }

    // Validasi 3 : Cek apakah proposal tim sudah disetujui
    const proposalNotApproved = proposal.status !== "Disetujui" && proposal.status !== "Arsip";

    if (proposalNotApproved) {
      return { success: false, message: "Proposal tim Anda belum disetujui!" };
    }

    // Validasi 4 : Cek apakah mahasiswa sudah pernah mengajukan resume
    if (mahasiswa.resume) {
      return { success: false, message: "Anda sudah mengajukan resume!" };
    }

    // Validasi 6 : Cek apakah dosen pembimbing yang dipilih memang valid
    const dosenPembimbingValidation = await validateDosenPembimbing(dosenId);

    if (!dosenPembimbingValidation.isValid) {
      return { success: false, message: dosenPembimbingValidation.message };
    }

    const dosen = await prisma.dosen.findUniqueOrThrow({
      where: { id: dosenId },
      select: { user: { select: { namaLengkap: true } } },
    });

    const dosenPembimbingName = dosen.user.namaLengkap;

    const filePath = await uploadFile({ file, uploadPath: "/documents/resume/" });
    const fileName = file.name;
    const fileSize = file.size;

    await prisma
      .$transaction(async (transaction) => {
        // Membuat data resume mahasiswa
        const newResume = await transaction.resume.create({
          data: { subjudul, dosenId, mahasiswaId, filePath, fileName, fileSize, proposalId: proposal.id },
        });

        // Membuat log aktivitas resume
        await transaction.activityLog.create({
          data: {
            userId: mahasiswaId,
            entity: "Resume",
            entityId: newResume.id,
            pesan: `${mahasiswaName} mengajukan resume "${subjudul}" kepada ${dosenPembimbingName}`,
          },
        });
      })

      // Rollback : Hapus file resume yang telah diupload jika transaction gagal
      .catch(async (error) => {
        if (filePath) await deleteFile(filePath);
        throw error;
      });

    return { success: true, message: "Resume berhasil disubmit!" };
  } catch (error) {
    console.log("❌ Submit Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function updateResume(id: string, data: ResumeInput): Promise<ActionResponse> {
  const parsed = UpdateResumeSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { subjudul, dosenId: newDosenId, file } = parsed.data;

  try {
    const { id: mahasiswaId, namaLengkap: mahasiswaName } = await userIsValidAndHasRole("Mahasiswa");

    const resume = await prisma.resume.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        filePath: true,
        fileName: true,
        fileSize: true,
        mahasiswaId: true,
        dosenId: true,
      },
    });

    // Validasi 1 : Cek apakah data resume ditemukan
    if (!resume) {
      return { success: false, message: "Resume tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah resume milik mahasiswa yang sedang login
    const resumeOwnedByAnotherStudent = resume.mahasiswaId !== mahasiswaId;

    if (resumeOwnedByAnotherStudent) {
      return { success: false, message: "Anda tidak berhak mengedit resume ini!" };
    }

    // Validasi 3 : Cek apakah status resume memperbolehkan edit (hanya Ditolak)
    const resumeAlreadyApproved = resume.status === "Disetujui";

    if (resumeAlreadyApproved) {
      return { success: false, message: "Resume anda tidak bisa diubah karena telah disetujui!" };
    }

    // Validasi 4 : Cek apakah resume telah diarsipkan (arsip tidak bisa diedit)
    const resumeIsArchived = resume.status === "Arsip";

    if (resumeIsArchived) {
      return { success: false, message: "Resume tidak bisa diubah karena telah diarsipkan!" };
    }

    // Validasi 5 : Cek apakah dosen pembimbing yang dipilih memenuhi syarat
    const dosenPembimbingValidation = await validateDosenPembimbing(newDosenId, { excludeResumeId: resume.id });

    if (!dosenPembimbingValidation.isValid) {
      return { success: false, message: dosenPembimbingValidation.message };
    }

    // Validasi 6 : Cek apakah file resume harus direplace dengan yang baru
    let newUploadedResumePath = null;
    let finalResumePath = resume.filePath;

    const isNewResumeUploaded = file instanceof File;

    if (isNewResumeUploaded) {
      newUploadedResumePath = await uploadFile({ file, uploadPath: "/documents/resume/" });
      finalResumePath = newUploadedResumePath;
    }

    const currentDosenId = resume.dosenId;
    const fileName = isNewResumeUploaded ? file.name : resume.fileName;
    const fileSize = isNewResumeUploaded ? file.size : resume.fileSize;

    await prisma
      .$transaction(async (transaction) => {
        // Memperbaharui data resume dan reset status menjadi "Menunggu"
        await transaction.resume.update({
          where: { id: resume.id },
          data: { dosenId: newDosenId, subjudul, fileName, fileSize, filePath: finalResumePath, status: "Menunggu" },
        });

        // Membuat log aktivitas resume
        await transaction.activityLog.create({
          data: {
            userId: mahasiswaId,
            entity: "Resume",
            entityId: resume.id,
            pesan: `${mahasiswaName} memperbaharui resume`,
          },
        });

        if (currentDosenId !== newDosenId) {
          const dosen = await transaction.dosen.findUniqueOrThrow({
            where: { id: newDosenId },
            select: { user: { select: { namaLengkap: true } } },
          });

          const dosenPembimbingName = dosen.user.namaLengkap;

          await transaction.activityLog.create({
            data: {
              userId: mahasiswaId,
              entity: "Resume",
              entityId: resume.id,
              pesan: `${mahasiswaName} mengajukan resume "${subjudul}" kepada ${dosenPembimbingName}`,
            },
          });
        }
      })

      // Rollback : Hapus file resume baru yang telah diupload jika transaction gagal
      .catch(async (error) => {
        if (newUploadedResumePath) await deleteFile(newUploadedResumePath);
        throw error;
      });

    // Validasi 7 : Cek apakah file resume lama perlu dihapus
    const oldResumeFile = resume.filePath;

    if (isNewResumeUploaded) {
      await deleteFile(oldResumeFile);
    }

    return { success: true, message: "Resume berhasil diperbaharui!" };
  } catch (error) {
    console.log("❌ Update Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function reviewResume(id: string, data: ReviewResumeInput): Promise<ActionResponse> {
  const parsed = ReviewResumeSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { status: newStatus, catatan } = parsed.data;

  try {
    const { id: dosenId, namaLengkap: dosenName } = await userIsValidAndHasRole("Dosen Pembimbing");

    const resume = await prisma.resume.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        dosenId: true,
        mahasiswaId: true,
        mahasiswa: {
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

    // Validasi 1 : Cek apakah data resume ditemukan
    if (!resume) {
      return { success: false, message: "Resume tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah resume telah diarsipkan (arsip tidak bisa direview)
    const resumeIsArchived = resume.status === "Arsip";

    if (resumeIsArchived) {
      return { success: false, message: "Resume sudah diarsipkan dan tidak bisa direview!" };
    }

    // Validasi 3 : Cek apakah reviewer adalah dosen pembimbing yang dipilih
    const reviewerIsNotSelectedSupervisor = resume.dosenId !== dosenId;

    if (reviewerIsNotSelectedSupervisor) {
      return { success: false, message: "Hanya dosen pembimbing terpilih yang berhak me-review resume ini!" };
    }

    const mahasiswaName = resume.mahasiswa.user.namaLengkap;

    // Validasi 4 : Sinkronkan status resume, dosen pembimbing mahasiswa, log, dan review
    await prisma.$transaction(async (transaction) => {
      await transaction.resume.update({ where: { id: resume.id }, data: { status: newStatus } });

      // Membuat log aktivitas resume
      const actionWord = newStatus === "Disetujui" ? "menyetujui" : "menolak";
      await transaction.activityLog.create({
        data: {
          userId: dosenId,
          entity: "Resume",
          entityId: resume.id,
          pesan: `${dosenName} ${actionWord} resume ${mahasiswaName}`,
        },
      });

      await transaction.mahasiswa.update({
        where: { id: resume.mahasiswaId },
        data: { dosenId: newStatus === "Disetujui" ? resume.dosenId : null },
      });

      await transaction.resumeReview.create({ data: { resumeId: resume.id, dosenId, catatan, status: newStatus } });
    });

    return { success: true, message: "Resume berhasil direview!" };
  } catch (error) {
    console.log("❌ Review Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function archiveResume(id: string): Promise<ActionResponse> {
  try {
    await userIsValidAndHasRole("Kaprodi");

    // Validasi 1 : Cek apakah data resume ditemukan
    const resume = await prisma.resume.findUnique({ where: { id }, select: { id: true, status: true } });

    if (!resume) {
      return { success: false, message: "Resume tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah resume sudah diarsipkan
    const resumeIsAlreadyArchived = resume.status === "Arsip";

    if (resumeIsAlreadyArchived) {
      return { success: false, message: "Resume sudah diarsipkan!" };
    }

    await prisma.resume.update({ where: { id: resume.id }, data: { status: "Arsip" } });

    return { success: true, message: "Resume berhasil diarsipkan!" };
  } catch (error) {
    console.log("❌ Archive Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function unarchiveResume(id: string): Promise<ActionResponse> {
  try {
    await userIsValidAndHasRole("Kaprodi");

    // Validasi 1 : Cek apakah data resume ditemukan
    const resume = await prisma.resume.findUnique({ where: { id }, select: { id: true, status: true } });

    if (!resume) {
      return { success: false, message: "Resume tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah resume memang berstatus arsip
    const resumeIsNotArchived = resume.status !== "Arsip";

    if (resumeIsNotArchived) {
      return { success: false, message: "Resume belum diarsipkan!" };
    }

    // Status dikembalikan mengikuti review terakhir (tanpa review = Menunggu)
    const lastReview = await prisma.resumeReview.findFirst({
      where: { resumeId: resume.id },
      orderBy: { createdAt: "desc" },
      select: { status: true },
    });

    await prisma.resume.update({ where: { id: resume.id }, data: { status: lastReview?.status ?? "Menunggu" } });

    return { success: true, message: "Resume berhasil dikembalikan ke Aktif!" };
  } catch (error) {
    console.log("❌ Unarchive Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function bulkArchiveResume(ids: string[]): Promise<ActionResponse> {
  const parsed = BulkArchiveResumeSchema.safeParse({ ids });

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { ids: validIds } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    // Resume yang sudah berstatus arsip otomatis dilewati
    const updatedResumes = await prisma.resume.updateMany({
      where: { id: { in: validIds }, status: { not: "Arsip" } },
      data: { status: "Arsip" },
    });

    return { success: true, message: `${updatedResumes.count} resume berhasil diarsipkan!` };
  } catch (error) {
    console.log("❌ Bulk Archive Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function bulkUnarchiveResume(ids: string[]): Promise<ActionResponse> {
  const parsed = BulkUnarchiveResumeSchema.safeParse({ ids });

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { ids: validIds } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    // Resume yang belum berstatus arsip otomatis dilewati
    const resumes = await prisma.resume.findMany({
      where: { id: { in: validIds }, status: "Arsip" },
      select: {
        id: true,
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { status: true },
        },
      },
    });

    // Status dikembalikan mengikuti review terakhir (tanpa review = Menunggu)
    const resumeIdsByStatus = new Map<StatusResume, string[]>();

    for (const resume of resumes) {
      const targetStatus = resume.reviews[0]?.status ?? "Menunggu";
      const resumeIds = resumeIdsByStatus.get(targetStatus) ?? [];

      resumeIdsByStatus.set(targetStatus, [...resumeIds, resume.id]);
    }

    const updateQueries = Array.from(resumeIdsByStatus, ([status, resumeIds]) =>
      prisma.resume.updateMany({ where: { id: { in: resumeIds } }, data: { status } }),
    );

    if (updateQueries.length > 0) {
      await prisma.$transaction(updateQueries);
    }

    return { success: true, message: `${resumes.length} resume berhasil dikembalikan dari arsip!` };
  } catch (error) {
    console.log("❌ Bulk Unarchive Resume Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}
