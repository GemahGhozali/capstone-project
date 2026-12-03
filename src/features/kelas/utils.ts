export function generateClassCode(nama: string, angkatan: number): string {
  const classAlphabet = nama.trim().split(" ").at(-1)?.toUpperCase() ?? "";
  const twoDigitYear = String(angkatan).slice(-2);
  return `${classAlphabet}${twoDigitYear}`;
}
