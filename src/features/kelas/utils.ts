import { StatusKelas } from "@/generated/prisma/enums";

export function generateClassCode(nama: string, angkatan: number): string {
  const classAlphabet = nama.trim().split(" ").at(-1)?.toUpperCase() ?? "";
  const twoDigitYear = String(angkatan).slice(-2);
  return `${classAlphabet}${twoDigitYear}`;
}

export const kelasStatusStyles: Record<StatusKelas, string> = {
  Aktif: "bg-green-500/15 text-green-500",
  Arsip: "bg-neutral-500/15 text-neutral-500",
};
