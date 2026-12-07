import "server-only";

import { prisma } from "@/libs/prisma";
import { userIsValidAndHasRole } from "@/libs/dal";

export async function getAllProdi() {
  await userIsValidAndHasRole("Kaprodi");

  try {
    return await prisma.prodi.findMany({ select: { id: true, nama: true, kode: true } });
  } catch (error) {
    console.log("❌ Get All Prodi Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}
