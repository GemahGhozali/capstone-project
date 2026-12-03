import { MahasiswaTable } from "@/features/mahasiswa/components/mahasiswa-table";
import { getAllMahasiswa } from "@/features/mahasiswa/queries";

export default async function DaftarMahasiswaArsipPage() {
  const mahasiswa = await getAllMahasiswa({ status: ["Arsip"] });

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <h1 className="font-semibold text-lg">Daftar Mahasiswa Arsip</h1>
        <p className="text-muted-foreground text-sm">Semua data mahasiswa yang telah diarsipkan</p>
      </div>
      <MahasiswaTable data={mahasiswa} isArchieveView={true} hideActionButtons={true} />
    </div>
  );
}
