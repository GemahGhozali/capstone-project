import { KelasTable } from "@/features/kelas/components/kelas-table";
import { getAllKelas } from "@/features/kelas/queries";

export default async function DaftarKelasArsipPage() {
  const kelas = await getAllKelas({ status: ["Arsip"] });

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <h1 className="font-semibold text-lg">Daftar Kelas Arsip</h1>
        <p className="text-muted-foreground text-sm">Semua data kelas yang telah diarsipkan</p>
      </div>
      <KelasTable data={kelas} isArchieveView={true} />
    </div>
  );
}
