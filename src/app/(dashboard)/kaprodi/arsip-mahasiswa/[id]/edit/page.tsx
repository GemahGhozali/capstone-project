import { notFound } from "next/navigation";
import { getAllKelas } from "@/features/kelas/queries";
import { MahasiswaForm } from "@/features/mahasiswa/components/mahasiswa-form";
import { getMahasiswaById } from "@/features/mahasiswa/queries";

type EditArchieveMahasiswaPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditArchieveMahasiswaPage({ params }: EditArchieveMahasiswaPageProps) {
  const { id } = await params;

  const [kelas, mahasiswa] = await Promise.all([getAllKelas(), getMahasiswaById(id)]);

  if (!mahasiswa) notFound();

  return <MahasiswaForm kelas={kelas} mahasiswa={mahasiswa} />;
}
