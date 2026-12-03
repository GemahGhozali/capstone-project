"use server";

import { prisma } from "@/libs/prisma";
import { formatZodError } from "@/utils/format-zod-error";
import { ActionResponse } from "@/types";
import { generateClassCode } from "./utils";
import { userIsValidAndHasRole } from "@/libs/dal";
import { KelasInput, KelasSchema, BulkArchiveKelasSchema, BulkUnarchiveKelasSchema } from "./schemas";

export async function createKelas(data: KelasInput): Promise<ActionResponse> {
  const parsed = KelasSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { nama, angkatan } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    const classAlreadyExist = await prisma.kelas.findUnique({ where: { nama_angkatan: { nama, angkatan } } });

    if (classAlreadyExist) {
      return {
        success: false,
        message: "Gagal menambah kelas!",
        errors: { nama: `Kelas dengan nama '${nama}' di angkatan ${angkatan} sudah terdaftar!` },
      };
    }

    const kode = generateClassCode(nama, angkatan);

    await prisma.kelas.create({ data: { nama, kode, angkatan } });

    return { success: true, message: "Kelas berhasil ditambahkan!" };
  } catch (error) {
    console.log("❌ Create Kelas Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function updateKelas(id: string, data: KelasInput): Promise<ActionResponse> {
  const parsed = KelasSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { nama, angkatan } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    const isClassFound = await prisma.kelas.findUnique({ where: { id } });

    if (!isClassFound) {
      return { success: false, message: "Data kelas tidak ditemukan!" };
    }

    const classAlreadyExist = await prisma.kelas.findUnique({ where: { nama_angkatan: { nama, angkatan }, NOT: { id } } });

    if (classAlreadyExist) {
      return {
        success: false,
        message: "Gagal memperbaharui kelas!",
        errors: { nama: `Kelas dengan nama '${nama}' di angkatan ${angkatan} sudah terdaftar!` },
      };
    }

    const kode = generateClassCode(nama, angkatan);

    await prisma.kelas.update({ where: { id }, data: { nama, kode, angkatan } });

    return { success: true, message: "Kelas berhasil diperbaharui!" };
  } catch (error) {
    console.log("❌ Create Kelas Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function archiveKelas(id: string): Promise<ActionResponse> {
  try {
    await userIsValidAndHasRole("Kaprodi");

    // Validasi 1 : Cek apakah data kelas ditemukan
    const kelas = await prisma.kelas.findUnique({ where: { id }, select: { id: true, status: true } });

    if (!kelas) {
      return { success: false, message: "Kelas tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah kelas sudah diarsipkan
    const kelasIsAlreadyArchived = kelas.status === "Arsip";

    if (kelasIsAlreadyArchived) {
      return { success: false, message: "Kelas sudah diarsipkan!" };
    }

    await prisma.kelas.update({ where: { id: kelas.id }, data: { status: "Arsip" } });

    return { success: true, message: "Kelas berhasil diarsipkan!" };
  } catch (error) {
    console.log("❌ Archive Kelas Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function unarchiveKelas(id: string): Promise<ActionResponse> {
  try {
    await userIsValidAndHasRole("Kaprodi");

    // Validasi 1 : Cek apakah data kelas ditemukan
    const kelas = await prisma.kelas.findUnique({ where: { id }, select: { id: true, status: true } });

    if (!kelas) {
      return { success: false, message: "Kelas tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah kelas memang berstatus arsip
    const kelasIsNotArchived = kelas.status !== "Arsip";

    if (kelasIsNotArchived) {
      return { success: false, message: "Kelas belum diarsipkan!" };
    }

    await prisma.kelas.update({ where: { id: kelas.id }, data: { status: "Aktif" } });

    return { success: true, message: "Kelas berhasil dikembalikan ke Aktif!" };
  } catch (error) {
    console.log("❌ Unarchive Kelas Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function bulkArchiveKelas(ids: string[]): Promise<ActionResponse> {
  const parsed = BulkArchiveKelasSchema.safeParse({ ids });

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { ids: validIds } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    // Kelas yang sudah berstatus arsip otomatis dilewati
    const updatedKelas = await prisma.kelas.updateMany({
      where: { id: { in: validIds }, status: { not: "Arsip" } },
      data: { status: "Arsip" },
    });

    return { success: true, message: `${updatedKelas.count} kelas berhasil diarsipkan!` };
  } catch (error) {
    console.log("❌ Bulk Archive Kelas Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function bulkUnarchiveKelas(ids: string[]): Promise<ActionResponse> {
  const parsed = BulkUnarchiveKelasSchema.safeParse({ ids });

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { ids: validIds } = parsed.data;

  try {
    await userIsValidAndHasRole("Kaprodi");

    // Kelas yang belum berstatus arsip otomatis dilewati
    const updatedKelas = await prisma.kelas.updateMany({
      where: { id: { in: validIds }, status: "Arsip" },
      data: { status: "Aktif" },
    });

    return { success: true, message: `${updatedKelas.count} kelas berhasil dikembalikan dari arsip!` };
  } catch (error) {
    console.log("❌ Bulk Unarchive Kelas Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}
