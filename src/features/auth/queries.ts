import "server-only";

import crypto from "crypto";
import { prisma } from "@/libs/prisma";
import { userIsValidAndHasRole } from "@/libs/dal";

export async function findUserCredentialByIdentifier(identifier: string) {
  return prisma.user.findUnique({
    where: { identifier },
    select: {
      id: true,
      identifier: true,
      password: true,
      isActive: true,
      isAccountReset: true,
      userRoles: {
        select: {
          role: {
            select: { nama: true },
          },
        },
      },
    },
  });
}

export async function verifyUserFromEmailOrIdentifier(value: string) {
  return prisma.user.findFirst({
    where: {
      OR: [{ alamatEmail: value }, { identifier: value }],
    },
    select: { id: true, alamatEmail: true, isAccountReset: true, isActive: true },
  });
}

export async function findPasswordResetToken(tokenHash: string) {
  return prisma.passwordResetToken.findFirst({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          isAccountReset: true,
          userRoles: {
            select: {
              role: { select: { nama: true } },
            },
          },
        },
      },
    },
  });
}

export async function verifyPasswordResetToken(token: string) {
  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    return prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true },
    });
  } catch {
    return null;
  }
}

export async function isUserHasActiveResetPasswordToken(userId: string) {
  return prisma.passwordResetToken.findFirst({
    where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true },
  });
}

export async function verifyEmailAvailability(alamatEmail: string, userId: string) {
  return prisma.user.findFirst({
    where: { AND: [{ id: { not: userId } }, { alamatEmail }] },
    select: { id: true },
  });
}

export async function getAuthenticatedUserData() {
  const { id } = await userIsValidAndHasRole("Mahasiswa", "Dosen Capstone Project", "Dosen Pembimbing", "Kaprodi");

  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id },
      select: { id: true, identifier: true, namaLengkap: true, alamatEmail: true, fotoProfil: true },
    });

    return user;
  } catch (error) {
    console.log("❌ Get Authenticated User Data Error :", error);
    throw new Error("Terjadi kesalahan pada server!");
  }
}
