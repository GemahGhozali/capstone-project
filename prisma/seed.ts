import "dotenv/config";
import { prisma } from "@/libs/prisma";
import { hashPassword } from "@/libs/bcrypt";

async function main() {
  await prisma.mahasiswa.deleteMany();
  await prisma.dosen.deleteMany();
  await prisma.role.deleteMany();
  await prisma.prodi.deleteMany();
  await prisma.kelas.deleteMany();

  await prisma.$transaction(async (transaction) => {
    const roles = await transaction.role.createManyAndReturn({
      data: [{ nama: "Mahasiswa" }, { nama: "Dosen Capstone Project" }, { nama: "Dosen Pembimbing" }, { nama: "Kaprodi" }],
    });

    const roleId = (nama: string) => roles.find((role) => role.nama === nama)!.id;

    const prodiList = await transaction.prodi.createManyAndReturn({
      data: [
        { nama: "D3 Teknik Informatika", kode: "TI" },
        { nama: "D3 Teknik Komputer", kode: "TK" },
        { nama: "D4 Teknik Informatika Multimedia", kode: "TIM" },
        { nama: "D4 Teknologi Rekayasa Komputer", kode: "TRK" },
      ],
    });

    const prodiTI = prodiList.find((prodi) => prodi.kode === "TI")!;

    const kelasList = await transaction.kelas.createManyAndReturn({
      data: [
        { nama: "Kelas A", kode: "A24", angkatan: 2024 },
        { nama: "Kelas B", kode: "B24", angkatan: 2024 },
        { nama: "Kelas C", kode: "C24", angkatan: 2024 },
      ],
    });

    const kelasByKode = Object.fromEntries(kelasList.map((kelas) => [kelas.kode, kelas.id]));

    const kaprodi = await transaction.user.create({
      data: {
        identifier: "198204152010121003",
        password: await hashPassword("198204152010121003"),
        namaLengkap: "Kaprodi",
        alamatEmail: "198204152010121003@gmail.com",
        isActive: true,
        isAccountReset: false,
        userRoles: {
          create: [{ roleId: roleId("Kaprodi") }, { roleId: roleId("Dosen Capstone Project") }, { roleId: roleId("Dosen Pembimbing") }],
        },
      },
    });

    await transaction.dosen.create({
      data: {
        id: kaprodi.id,
        nip: "198204152010121003",
        bidangKeahlian: "Sistem Informasi dan Capstone Project",
        status: "Aktif",
        prodiId: prodiTI.id,
        dosenPembimbingDetail: {
          create: { batasBimbingan: 10, status: "Buka" },
        },
      },
    });

    const inactiveDosen = await transaction.user.create({
      data: {
        identifier: "198508222012122001",
        password: await hashPassword("198508222012122001"),
        namaLengkap: "Dosen Capstone Project",
        alamatEmail: "198508222012122001@gmail.com",
        isActive: false,
        isAccountReset: true,
        userRoles: { create: { roleId: roleId("Dosen Capstone Project") } },
      },
    });

    await transaction.dosen.create({
      data: {
        id: inactiveDosen.id,
        nip: "198508222012122001",
        bidangKeahlian: "Sistem Informasi dan Capstone Project",
        status: "Nonaktif",
        prodiId: prodiTI.id,
      },
    });

    const mahasiswaList = [
      { nim: "246151001", nama: "Andi Nugraha", kelas: "A24", reset: true },
      { nim: "246151002", nama: "Budi Santoso", kelas: "A24", reset: true },
      { nim: "246151003", nama: "Candra Wibowo", kelas: "A24", reset: true },
      { nim: "246151004", nama: "Dedi Setiawan", kelas: "A24", reset: true },
      { nim: "246151005", nama: "Eko Prasetyo", kelas: "B24", reset: true },
      { nim: "246151006", nama: "Fajar Maulana", kelas: "B24", reset: true },
      { nim: "246151007", nama: "Galih Permana", kelas: "B24", reset: true },
      { nim: "246151008", nama: "Hanafi Rizki", kelas: "C24", reset: true },
      { nim: "246151009", nama: "Indra Saputra", kelas: "C24", reset: false },
      { nim: "246151010", nama: "Joko Susilo", kelas: "C24", reset: true, nonaktif: true },
    ];

    for (const mahasiswa of mahasiswaList) {
      const user = await transaction.user.create({
        data: {
          identifier: mahasiswa.nim,
          password: await hashPassword(mahasiswa.nim),
          namaLengkap: mahasiswa.nama,
          alamatEmail: `${mahasiswa.nim}@gmail.com`,
          isActive: !mahasiswa.nonaktif,
          isAccountReset: mahasiswa.reset,
          userRoles: { create: { roleId: roleId("Mahasiswa") } },
        },
      });

      await transaction.mahasiswa.create({
        data: {
          id: user.id,
          nim: mahasiswa.nim,
          kelasId: kelasByKode[mahasiswa.kelas],
          tanggalMasuk: new Date("2024-09-02"),
          status: mahasiswa.nonaktif ? "Nonaktif" : "Aktif",
        },
      });
    }
  });

  console.log("✅ Seed Completed!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
