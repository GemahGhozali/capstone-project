"use server";

import { prisma } from "@/libs/prisma";
import { ActionResponse } from "@/types";
import { formatZodError } from "@/utils/format-zod-error";
import { unstable_rethrow } from "next/navigation";
import { userIsValidAndHasRole } from "@/libs/dal";
import { PeranAnggotaTim, StatusPersetujuan } from "@/generated/prisma/enums";
import { BulkArchiveTimSchema, BulkUnarchiveTimSchema, TeamInput, TeamSchema } from "./schemas";
import { ensureAllTeamMembersIsValid, validateTeamLeaderDuplication, validateTeamMembersDuplication } from "./services";

export async function createTeam(data: TeamInput): Promise<ActionResponse> {
  const parsed = TeamSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { namaTim, anggota } = parsed.data;

  try {
    const { id: leaderId, namaLengkap: leaderName } = await userIsValidAndHasRole("Mahasiswa");

    // Validasi 1 : Cek apakah ketua sudah memiliki tim
    const leaderAlreadyHasTeam = await prisma.anggotaTim.findUnique({
      where: { mahasiswaId: leaderId },
      select: { id: true },
    });

    if (leaderAlreadyHasTeam) {
      return { success: false, message: "Anda sudah tergabung didalam tim lain dan tidak dapat membuat tim baru!" };
    }

    // Validasi 2 : Cek apakah terdapat duplikasi data ketua di dalam tim
    const teamHasMultipleLeaders = validateTeamLeaderDuplication(leaderId, anggota);

    if (teamHasMultipleLeaders) {
      return {
        success: false,
        message: "Gagal membuat tim!",
        errors: { anggota: "Peran ketua hanya diperbolehkan untuk satu anggota saja!" },
      };
    }

    // Validasi 3 : Cek apakah terdapat duplikasi data anggota tim
    const teamHasDuplicateMembers = validateTeamMembersDuplication(anggota);

    if (teamHasDuplicateMembers) {
      return {
        success: false,
        message: "Gagal membuat tim!",
        errors: { anggota: "Terdapat duplikasi pada data anggota tim!" },
      };
    }

    // Validasi 4 : Cek apakah data mahasiswa yang diundang memang valid
    const teamMemberValidation = await ensureAllTeamMembersIsValid(anggota);

    if (!teamMemberValidation.isValid) {
      return {
        success: false,
        message: "Gagal membuat tim!",
        errors: { anggota: teamMemberValidation.message },
      };
    }

    const invitedMembers = anggota.filter((member) => member.id !== leaderId);
    const totalInvitation = invitedMembers.length;

    await prisma.$transaction(async (transaction) => {
      const newTeam = await transaction.tim.create({ data: { nama: namaTim } });

      await transaction.anggotaTim.createMany({
        data: anggota.map((member) => {
          const isLeader = member.id === leaderId;
          const peran = isLeader ? PeranAnggotaTim.Ketua : PeranAnggotaTim.Anggota;
          const statusPersetujuan = isLeader ? StatusPersetujuan.Disetujui : StatusPersetujuan.Menunggu;

          return {
            peran,
            statusPersetujuan,
            timId: newTeam.id,
            mahasiswaId: member.id,
            kategoriCapstone: member.kategoriCapstone,
          };
        }),
      });

      await transaction.activityLog.create({
        data: {
          userId: leaderId,
          entity: "Tim",
          entityId: newTeam.id,
          pesan: `${leaderName} membentuk tim "${namaTim}"`,
        },
      });

      const singleInvitationMessage = `${leaderName} mengundang ${invitedMembers[0].namaLengkap} ke dalam tim`;
      const multipleInvitationMessage = `${leaderName} mengundang ${totalInvitation} anggota ke dalam tim`;
      const pesan = totalInvitation === 1 ? singleInvitationMessage : multipleInvitationMessage;

      await transaction.activityLog.create({
        data: {
          userId: leaderId,
          entity: "Tim",
          entityId: newTeam.id,
          pesan,
        },
      });
    });

    return { success: true, message: "Pembuatan tim berhasil! Undangan telah dikirim ke anggota." };
  } catch (error) {
    console.log("❌ Create Team Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function updateTeam(id: string, data: TeamInput): Promise<ActionResponse> {
  const parsed = TeamSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { namaTim, anggota } = parsed.data;

  try {
    const { id: leaderId, namaLengkap: leaderName } = await userIsValidAndHasRole("Mahasiswa");

    const team = await prisma.tim.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        proposal: { select: { status: true } },
        anggotaTim: {
          select: {
            mahasiswaId: true,
            peran: true,
            kategoriCapstone: true,
            mahasiswa: {
              select: {
                user: {
                  select: { namaLengkap: true },
                },
              },
            },
          },
        },
      },
    });

    // Validasi 1 : Cek keberadaan tim mahasiswa
    if (!team) {
      return { success: false, message: "Data tim tidak ditemukan!" };
    }

    // Validasi 2 : Cek keanggotaan dan peran mahasiswa di dalam tim
    const mahasiswaMembership = team.anggotaTim.find((member) => member.mahasiswaId === leaderId);

    if (!mahasiswaMembership) {
      return { success: false, message: "Anda bukan anggota tim ini!" };
    }

    if (mahasiswaMembership.peran !== "Ketua") {
      return { success: false, message: "Hanya ketua tim yang boleh mengubah tim!" };
    }

    // Validasi 3 : Cek apakah proposal sedang direview atau telah disetujui
    const teamProposalApproved = team.proposal?.status === "Disetujui";
    const teamProposalUnderReview = team.proposal?.status === "Menunggu";

    if (teamProposalApproved) {
      return { success: false, message: "Tim tidak bisa diubah karena proposal tim anda telah disetujui!" };
    }

    if (teamProposalUnderReview) {
      return { success: false, message: "Tim tidak bisa diubah karena proposal tim anda sedang direview!" };
    }

    // Validasi 4 : Cek apakah terdapat duplikasi data ketua di dalam tim
    const teamHasMultipleLeaders = validateTeamLeaderDuplication(leaderId, anggota);

    if (teamHasMultipleLeaders) {
      return {
        success: false,
        message: "Gagal memperbaharui tim!",
        errors: { anggota: "Peran ketua hanya diperbolehkan untuk satu anggota saja!" },
      };
    }

    // Validasi 5 : Cek apakah terdapat duplikasi data anggota tim
    const teamHasDuplicateMembers = validateTeamMembersDuplication(anggota);

    if (teamHasDuplicateMembers) {
      return {
        success: false,
        message: "Gagal membuat tim!",
        errors: { anggota: "Terdapat duplikasi pada data anggota tim!" },
      };
    }

    // Validasi 6 : Cek keberadaan anggota tim baru, dan validasi semua anggota baru (jika ada)
    const existingTeamMembers = team.anggotaTim.filter((member) => member.mahasiswaId !== leaderId);

    const newInvitedTeamMembers = anggota.filter((member) => {
      const memberIsNotLeader = member.id !== leaderId;
      const memberIsNotInExistingTeamMember = !existingTeamMembers.some((existingMember) => existingMember.mahasiswaId === member.id);
      return memberIsNotLeader && memberIsNotInExistingTeamMember;
    });

    const hasNewInvitedTeamMember = newInvitedTeamMembers.length > 0;

    if (hasNewInvitedTeamMember) {
      const validation = await ensureAllTeamMembersIsValid(newInvitedTeamMembers);

      if (!validation.isValid) {
        return {
          success: false,
          message: "Gagal memperbarui tim!",
          errors: { anggota: validation.message },
        };
      }
    }

    // Validasi 7 : Cek mana anggota yang perlu dihapus dan dipertahankan
    const currentTeamMembers = anggota.filter((member) => member.id !== leaderId);

    const deletedTeamMembers = existingTeamMembers.filter((existingMember) => {
      const existingMemberNotInCurrentTeamMembers = !currentTeamMembers.some((currentMember) => currentMember.id === existingMember.mahasiswaId);
      return existingMemberNotInCurrentTeamMembers;
    });

    const keptMembers = anggota.filter((member) => {
      const memberIsInExisitingTeamMembers = team.anggotaTim.some((a) => a.mahasiswaId === member.id);
      return memberIsInExisitingTeamMembers;
    });

    const teamNameChanged = team.nama !== namaTim;
    const deletedTeamMemberIds = deletedTeamMembers.map((member) => member.mahasiswaId);
    const hasDeletedTeamMembers = deletedTeamMemberIds.length > 0;

    const totalInvitedMembers = newInvitedTeamMembers.length;
    const totalKickedMembers = deletedTeamMembers.length;

    const singleInvitationMessage = `${leaderName} mengundang ${newInvitedTeamMembers[0]?.namaLengkap} ke dalam tim`;
    const multipleInvitationMessage = `${leaderName} mengundang ${totalInvitedMembers} anggota ke dalam tim`;
    const invitationMessage = totalInvitedMembers === 1 ? singleInvitationMessage : multipleInvitationMessage;

    const singleKickedMessage = `${leaderName} mengeluarkan ${deletedTeamMembers[0]?.mahasiswa?.user?.namaLengkap} dari tim`;
    const multipleKickedMessage = `${leaderName} mengeluarkan ${totalKickedMembers} anggota dari tim`;
    const kickedMessage = totalKickedMembers === 1 ? singleKickedMessage : multipleKickedMessage;

    await prisma.$transaction(async (transaction) => {
      if (teamNameChanged) {
        await transaction.tim.update({ where: { id: team.id }, data: { nama: namaTim } });
      }

      if (hasDeletedTeamMembers) {
        await transaction.anggotaTim.deleteMany({
          where: { timId: team.id, mahasiswaId: { in: deletedTeamMemberIds } },
        });

        await transaction.activityLog.create({
          data: {
            userId: leaderId,
            entity: "Tim",
            entityId: team.id,
            pesan: kickedMessage,
          },
        });
      }

      if (hasNewInvitedTeamMember) {
        await transaction.anggotaTim.createMany({
          data: newInvitedTeamMembers.map((mahasiswa) => ({
            timId: team.id,
            mahasiswaId: mahasiswa.id,
            peran: PeranAnggotaTim.Anggota,
            statusPersetujuan: StatusPersetujuan.Menunggu,
            kategoriCapstone: mahasiswa.kategoriCapstone,
          })),
        });

        await transaction.activityLog.create({
          data: {
            userId: leaderId,
            entity: "Tim",
            entityId: team.id,
            pesan: invitationMessage,
          },
        });
      }

      for (const member of keptMembers) {
        await transaction.anggotaTim.update({
          where: { mahasiswaId: member.id },
          data: { kategoriCapstone: member.kategoriCapstone },
        });
      }
    });

    return { success: true, message: "Tim berhasil diperbaharui!" };
  } catch (error) {
    console.log("❌ Update Team Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function acceptTeamInvitation(): Promise<ActionResponse> {
  try {
    const { id: mahasiswaId, namaLengkap: mahasiswaName } = await userIsValidAndHasRole("Mahasiswa");

    const { count } = await prisma.$transaction(async (transaction) => {
      const pendingMember = await transaction.anggotaTim.findFirst({
        where: { mahasiswaId, peran: "Anggota", statusPersetujuan: "Menunggu" },
        select: { timId: true },
      });

      const { count } = await transaction.anggotaTim.updateMany({
        where: { mahasiswaId, peran: "Anggota", statusPersetujuan: "Menunggu" },
        data: { statusPersetujuan: "Disetujui" },
      });

      const acceptInvitationSuccess = count > 0;
      const mahasiswaIsPendingMember = pendingMember !== null;
      const shouldCreateActivityLog = acceptInvitationSuccess && mahasiswaIsPendingMember;

      if (shouldCreateActivityLog) {
        await transaction.activityLog.create({
          data: {
            userId: mahasiswaId,
            entity: "Tim",
            entityId: pendingMember.timId,
            pesan: `${mahasiswaName} setuju untuk bergabung ke dalam tim`,
          },
        });
      }

      return { count };
    });

    const mahasiswaHasNoPendingTeamInvitation = count === 0;

    if (mahasiswaHasNoPendingTeamInvitation) {
      return { success: false, message: "Undangan tim sudah tidak berlaku!" };
    }

    return { success: true, message: "Undangan tim berhasil diterima!" };
  } catch (error) {
    console.log("❌ Accept Team Invitation Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function rejectTeamInvitation(): Promise<ActionResponse> {
  try {
    const { id: mahasiswaId, namaLengkap: mahasiswaName } = await userIsValidAndHasRole("Mahasiswa");

    const { count } = await prisma.$transaction(async (transaction) => {
      const pendingMember = await transaction.anggotaTim.findFirst({
        where: { mahasiswaId, peran: "Anggota", statusPersetujuan: "Menunggu" },
        select: { timId: true },
      });

      const { count } = await transaction.anggotaTim.deleteMany({
        where: { mahasiswaId, peran: "Anggota", statusPersetujuan: "Menunggu" },
      });

      const acceptInvitationSuccess = count > 0;
      const mahasiswaIsPendingMember = pendingMember !== null;
      const shouldCreateActivityLog = acceptInvitationSuccess && mahasiswaIsPendingMember;

      if (shouldCreateActivityLog) {
        await transaction.activityLog.create({
          data: {
            userId: mahasiswaId,
            entity: "Tim",
            entityId: pendingMember.timId,
            pesan: `${mahasiswaName} menolak untuk bergabung ke dalam tim`,
          },
        });
      }

      return { count };
    });

    const mahasiswaHasNoPendingTeamInvitation = count === 0;

    if (mahasiswaHasNoPendingTeamInvitation) {
      return { success: false, message: "Undangan tim sudah tidak berlaku!" };
    }

    return { success: true, message: "Undangan tim berhasil ditolak!" };
  } catch (error) {
    console.log("❌ Reject Team Invitation Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function archiveTim(id: string): Promise<ActionResponse> {
  try {
    await userIsValidAndHasRole("Kaprodi");

    // Validasi 1 : Cek apakah data tim ditemukan
    const team = await prisma.tim.findUnique({ where: { id }, select: { id: true, status: true } });

    if (!team) {
      return { success: false, message: "Tim tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah tim sudah diarsipkan
    const timIsAlreadyArchived = team.status === "Arsip";

    if (timIsAlreadyArchived) {
      return { success: false, message: "Tim sudah diarsipkan!" };
    }

    await prisma.tim.update({ where: { id: team.id }, data: { status: "Arsip" } });

    return { success: true, message: "Tim berhasil diarsipkan!" };
  } catch (error) {
    console.log("❌ Archive Team Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function unarchiveTim(id: string): Promise<ActionResponse> {
  try {
    await userIsValidAndHasRole("Kaprodi");

    // Validasi 1 : Cek apakah data tim ditemukan
    const team = await prisma.tim.findUnique({ where: { id }, select: { id: true, status: true } });

    if (!team) {
      return { success: false, message: "Tim tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah tim memang berstatus arsip
    const timIsNotArchived = team.status !== "Arsip";

    if (timIsNotArchived) {
      return { success: false, message: "Tim belum diarsipkan!" };
    }

    await prisma.tim.update({ where: { id: team.id }, data: { status: "Aktif" } });

    return { success: true, message: "Tim berhasil dikembalikan ke Aktif!" };
  } catch (error) {
    console.log("❌ Unarchive Team Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function bulkArchiveTim(ids: string[]): Promise<ActionResponse> {
  const parsed = BulkArchiveTimSchema.safeParse({ ids });

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { ids: validIds } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    // Tim yang sudah berstatus arsip otomatis dilewati
    const updatedTim = await prisma.tim.updateMany({
      where: { id: { in: validIds }, status: { not: "Arsip" } },
      data: { status: "Arsip" },
    });

    return { success: true, message: `${updatedTim.count} tim berhasil diarsipkan!` };
  } catch (error) {
    console.log("❌ Bulk Archive Team Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function bulkUnarchiveTim(ids: string[]): Promise<ActionResponse> {
  const parsed = BulkUnarchiveTimSchema.safeParse({ ids });

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { ids: validIds } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    // Tim yang belum berstatus arsip otomatis dilewati
    const updatedTim = await prisma.tim.updateMany({
      where: { id: { in: validIds }, status: "Arsip" },
      data: { status: "Aktif" },
    });

    return { success: true, message: `${updatedTim.count} tim berhasil dikembalikan dari arsip!` };
  } catch (error) {
    console.log("❌ Bulk Unarchive Team Error :", error);
    unstable_rethrow(error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}
