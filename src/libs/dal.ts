import "server-only";

import { Role } from "@/types";
import { cache } from "react";
import { prisma } from "./prisma";
import { redirect } from "next/navigation";
import { getSession, SessionPayload } from "@/libs/session";

export const requireSession = cache(async (): Promise<SessionPayload> => {
  const session = await getSession();
  if (!session) redirect("/");
  return session;
});

export const requireRole = cache(async (...allowedRoles: Role[]): Promise<SessionPayload> => {
  const session = await requireSession();
  const isRoleInvalid = !allowedRoles.includes(session.currentRole);
  if (isRoleInvalid) redirect("/");
  return session;
});

const requireActiveUser = cache(async (userId: string) => {
  try {
    return await prisma.user.findUnique({
      where: { id: userId, isActive: true },
      select: { id: true, namaLengkap: true },
    });
  } catch (error) {
    throw new Error("Terjadi kesalahan pada server!");
  }
});

export async function userIsValidAndHasRole(...allowedRoles: Role[]) {
  const session = await requireRole(...allowedRoles);
  const user = await requireActiveUser(session.userId);

  if (!user) redirect("/api/auth/force-logout");

  return { ...user, currentRole: session.currentRole };
}
