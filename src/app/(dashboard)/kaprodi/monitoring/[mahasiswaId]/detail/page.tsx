import { notFound } from "next/navigation";
import { getMahasiswaById } from "@/features/mahasiswa/queries";
import { MahasiswaActivityLogTimeline } from "@/features/monitoring/components/mahasiswa-activity-log-timeline";
import { MahasiswaCapstoneProjectProgress } from "@/features/monitoring/components/mahasiswa-capstone-project-progress";
import { getMahasiswaActivityLog, getMahasiswaCapstoneProjectProgress } from "@/features/monitoring/queries";

type MonitoringMahasiswaDetailPageProps = {
  params: Promise<{ mahasiswaId: string }>;
};

export default async function MonitoringMahasiswaDetailPage({ params }: MonitoringMahasiswaDetailPageProps) {
  const { mahasiswaId } = await params;

  const [mahasiswa, capstoneProjectProgress, activityLog] = await Promise.all([
    getMahasiswaById(mahasiswaId),
    getMahasiswaCapstoneProjectProgress(mahasiswaId),
    getMahasiswaActivityLog(mahasiswaId),
  ]);

  if (!mahasiswa) notFound();

  return (
    <div className="space-y-6">
      <div className="space-y-0.5">
        <h1 className="font-semibold text-lg">
          {mahasiswa.namaLengkap} - {mahasiswa.nim}
        </h1>
        <p className="text-muted-foreground text-sm">Pantau perkembangan capstone project dan log aktivitas mahasiswa</p>
      </div>
      <MahasiswaCapstoneProjectProgress progress={capstoneProjectProgress} />
      <MahasiswaActivityLogTimeline data={activityLog} />
    </div>
  );
}
