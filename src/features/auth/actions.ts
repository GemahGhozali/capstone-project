"use server";

import {
  findPasswordResetToken,
  verifyEmailAvailability,
  findUserCredentialByIdentifier,
  verifyUserFromEmailOrIdentifier,
  isUserHasActiveResetPasswordToken,
} from "./queries";

import crypto from "crypto";
import { getEnv } from "@/utils/env";
import { prisma } from "@/libs/prisma";
import { maskEmail } from "@/utils/mask-email";
import { sendEmail } from "@/libs/nodemailer";
import { formatZodError } from "@/utils/format-zod-error";
import { ActionResponse, Role } from "@/types";
import { deleteSession, createSession } from "@/libs/session";
import { comparePassword, hashPassword } from "@/libs/bcrypt";
import { deleteFile, uploadFileOptional } from "@/utils/file";
import { requireSession, userIsValidAndHasRole } from "@/libs/dal";
import { LoginInput, ResetAccountInput, ForgotPasswordInput, ResetPasswordInput, UpdateUserAccountInput } from "./schemas";
import { LoginSchema, ResetAccountSchema, ForgotPasswordSchema, ResetPasswordSchema, UpdateUserAccountSchema } from "./schemas";

export async function login(data: LoginInput): Promise<ActionResponse> {
  const parsed = LoginSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { identifier, password } = parsed.data;

  try {
    const user = await findUserCredentialByIdentifier(identifier);

    if (!user) {
      return { success: false, message: "NIM/NIP atau password anda salah! Silahkan coba lagi." };
    }

    if (!user.isActive) {
      return { success: false, message: "Anda tidak bisa mengakses akun karena akun anda telah dinonaktifkan." };
    }

    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      return { success: false, message: "NIM/NIP atau password anda salah! Silahkan coba lagi." };
    }

    const roles = user.userRoles.map(({ role }) => role.nama) as Role[];

    await createSession({ userId: user.id, roles, isAccountReset: user.isAccountReset, currentRole: roles[0] });

    return { success: true, message: "Login berhasil!" };
  } catch (error) {
    console.log("❌ Login Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function logout(): Promise<ActionResponse> {
  await deleteSession();
  return { success: true, message: "Logout berhasil!" };
}

export async function resetAccount(data: ResetAccountInput): Promise<ActionResponse> {
  const session = await requireSession();

  if (session.isAccountReset) {
    return { success: false, message: "Akun sudah diaktivasi/direset! Reset akun hanya bisa dilakukan saat pertama kali login." };
  }

  const parsed = ResetAccountSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { alamatEmail, password } = parsed.data;

  try {
    const emailInUsed = await verifyEmailAvailability(alamatEmail, session.userId);

    if (emailInUsed) {
      return {
        success: false,
        message: "Alamat email sudah digunakan! Silahkan coba menggunakan alamat email lain.",
        errors: { alamatEmail: "Email sudah digunakan! Silahkan gunakan email lain." },
      };
    }

    const hashedPassword = await hashPassword(password);

    await prisma.user.update({
      data: { alamatEmail, password: hashedPassword, isAccountReset: true },
      where: { id: session.userId },
    });

    await createSession({ userId: session.userId, roles: session.roles, isAccountReset: true, currentRole: session.roles[0] });

    return { success: true, message: "Reset akun berhasil!" };
  } catch (error) {
    console.log("❌ Reset Akun Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function forgotPassword(data: ForgotPasswordInput, option: "identifier" | "email"): Promise<ActionResponse> {
  const parsed = ForgotPasswordSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { credential: emailOrIdentifier } = parsed.data;

  try {
    const user = await verifyUserFromEmailOrIdentifier(emailOrIdentifier);

    if (!user) {
      return { success: false, message: `Akun tidak ditemukan! ${option === "identifier" ? "NIM/NIP" : "Email"} anda tidak valid.` };
    }

    if (!user.isActive) {
      return { success: false, message: "Anda tidak bisa reset password karena akun anda telah dinonaktifkan." };
    }

    if (!user.isAccountReset) {
      return {
        success: false,
        message:
          "Akun anda belum diaktivasi/direset! Silakan login terlebih dahulu menggunakan NIM/NIP dan password default yang diberikan, kemudian reset akun anda.",
      };
    }

    const censoredEmail = maskEmail(user.alamatEmail);

    const userStillHasActiveToken = await isUserHasActiveResetPasswordToken(user.id);

    if (userStillHasActiveToken) {
      return { success: true, message: `Link reset password sebelumnya telah dikirim ke alamat email ${censoredEmail}` };
    }

    const token = crypto.randomUUID();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.passwordResetToken.upsert({
      where: { userId: user.id },
      update: { tokenHash, expiresAt, usedAt: null },
      create: { userId: user.id, tokenHash, expiresAt },
    });

    const resetLink = `${getEnv("APP_URL")}/reset-password?token=${token}`;

    const sent = await sendEmail({
      to: user.alamatEmail,
      subject: "Reset Password - Capstone Project",
      html: `<p>Klik link di bawah untuk mereset password:</p><a href="${resetLink}">Reset Password</a>`,
    });

    if (!sent) {
      return { success: false, message: "Terjadi kesalahan saat mengirim link reset! Silakan dicoba lagi." };
    }

    return { success: true, message: `Link reset password berhasil dikirim ke alamat email ${censoredEmail}` };
  } catch (error) {
    console.log("❌ Forgot Password Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function resetPassword(data: ResetPasswordInput, token: string): Promise<ActionResponse> {
  const parsed = ResetPasswordSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { password } = parsed.data;

  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const resetToken = await findPasswordResetToken(tokenHash);

    if (!resetToken) {
      return { success: false, message: "Link reset password tidak valid!" };
    }

    if (resetToken.usedAt) {
      return { success: false, message: "Link reset password sudah digunakan!" };
    }

    if (resetToken.expiresAt < new Date()) {
      return { success: false, message: "Link reset password sudah kadaluarsa!" };
    }

    const hashedPassword = await hashPassword(password);

    await prisma.$transaction(async (transaction) => {
      await transaction.user.update({
        data: { password: hashedPassword },
        where: { id: resetToken.userId },
      });
      await transaction.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      });
    });

    const roles = resetToken.user.userRoles.map(({ role }) => role.nama) as Role[];

    await createSession({ userId: resetToken.user.id, roles, isAccountReset: resetToken.user.isAccountReset, currentRole: roles[0] });

    return { success: true, message: "Password berhasil diperbarui!" };
  } catch (error) {
    console.log("❌ Reset Password Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function switchRole(role: Role): Promise<ActionResponse> {
  const session = await requireSession();

  if (!session.roles.includes(role)) {
    return { success: false, message: "Anda tidak memiliki role tersebut!" };
  }

  await createSession({ userId: session.userId, roles: session.roles, isAccountReset: session.isAccountReset, currentRole: role });

  return { success: true, message: `Beralih ke role ${role}!` };
}

export async function updateUserAccount(data: UpdateUserAccountInput): Promise<ActionResponse> {
  const parsed = UpdateUserAccountSchema.safeParse(data);

  if (!parsed.success) {
    return { success: false, message: "Data tidak valid!", errors: formatZodError(parsed.error) };
  }

  const { fotoProfil, namaLengkap, alamatEmail, password } = parsed.data;

  try {
    const { id: userId } = await userIsValidAndHasRole("Mahasiswa", "Dosen Capstone Project", "Dosen Pembimbing", "Kaprodi");

    // Validasi 1 : Cek apakah akun user ditemukan
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        password: true,
        fotoProfil: true,
        mahasiswa: { select: { id: true } },
        dosen: { select: { id: true } },
      },
    });

    if (!existingUser) {
      return { success: false, message: "Akun tidak ditemukan!" };
    }

    // Validasi 2 : Cek apakah alamat email sudah dipakai user lain
    const emailInUsed = await verifyEmailAvailability(alamatEmail, userId);

    if (emailInUsed) {
      return {
        success: false,
        message: "Gagal memperbaharui akun!",
        errors: { alamatEmail: "Alamat email sudah digunakan! Silahkan gunakan email lain." },
      };
    }

    // Validasi 3 : Tentukan folder upload foto profil berdasarkan profil user (mahasiswa/dosen)
    const uploadPath = existingUser.mahasiswa ? "/images/profile/mahasiswa/" : "/images/profile/dosen/";

    let newUploadedPhotoPath = null;
    let finalProfilePhotoPath = existingUser.fotoProfil;

    const userHasProfilePhoto = typeof existingUser.fotoProfil === "string";
    const isProfilePhotoExplicitlyRemoved = !fotoProfil;
    const isNewProfilePhotoUploaded = fotoProfil instanceof File;

    if (isProfilePhotoExplicitlyRemoved) {
      finalProfilePhotoPath = null;
    }

    if (isNewProfilePhotoUploaded) {
      newUploadedPhotoPath = await uploadFileOptional({ file: fotoProfil, uploadPath });
      finalProfilePhotoPath = newUploadedPhotoPath;
    }

    await prisma
      .$transaction(async (transaction) => {
        // Update akun user (password hanya diganti jika diisi)
        const finalPassword = password ? await hashPassword(password) : existingUser.password;

        await transaction.user.update({
          where: { id: userId },
          data: { namaLengkap, alamatEmail, password: finalPassword, fotoProfil: finalProfilePhotoPath },
        });
      })
      // Rollback : Hapus file baru yang telah diupload jika transaction gagal
      .catch(async (error) => {
        if (newUploadedPhotoPath) await deleteFile(newUploadedPhotoPath);
        throw error;
      });

    // Validasi 4 : Hapus file foto profil lama jika diganti atau dihapus
    const shouldDeleteOldProfilePhoto = userHasProfilePhoto && (isNewProfilePhotoUploaded || isProfilePhotoExplicitlyRemoved);

    if (shouldDeleteOldProfilePhoto) {
      await deleteFile(existingUser.fotoProfil as string);
    }

    return { success: true, message: "Akun berhasil diperbaharui!" };
  } catch (error) {
    console.log("❌ Update User Account Error :", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}
