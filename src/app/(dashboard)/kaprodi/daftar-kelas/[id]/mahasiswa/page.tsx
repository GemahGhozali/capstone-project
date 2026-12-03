import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { notFound } from "next/navigation";
import { getKelasById } from "@/features/kelas/queries";
import { MahasiswaTable } from "@/features/mahasiswa/components/mahasiswa-table";
import { getAllMahasiswa } from "@/features/mahasiswa/queries";
import { StatusMahasiswa } from "@/generated/prisma/enums";
import { kelasStatusStyles } from "@/features/kelas/utils";

type DaftarMahasiswaKelasPageProps = {
  params: Promise<{ id: string }>;
};

export default async function DaftarMahasiswaKelasPage({ params }: DaftarMahasiswaKelasPageProps) {
  const { id } = await params;

  const kelas = await getKelasById(id);

  if (!kelas) notFound();

  const statusMahasiswa: StatusMahasiswa[] = kelas.status === "Aktif" ? ["Aktif", "Tuntas", "Nonaktif"] : ["Arsip"];

  const mahasiswa = await getAllMahasiswa({ kelasId: id, status: statusMahasiswa });

  const isArchieveView = kelas.status === "Arsip";

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <Badge className={cn("mb-2.5", kelasStatusStyles[kelas.status])}>Status Kelas - {kelas.status}</Badge>
        <h1 className="font-semibold text-lg">Daftar Mahasiswa Kelas</h1>
        <p className="text-muted-foreground text-sm">
          {kelas.nama} - Angkatan Tahun {kelas.angkatan}
        </p>
      </div>
      <MahasiswaTable data={mahasiswa} isArchieveView={isArchieveView} hideActionButtons={true} />
    </div>
  );
}
