import Link from "next/link";
import { Button } from "@/components/ui/button";
import { IconArrowLeft, IconError404 } from "@tabler/icons-react";

export default function NotFoundPage() {
  return (
    <div className="size-full flex justify-center items-center flex-col text-center">
      <div className="flex size-10 items-center justify-center rounded-md bg-sidebar-primary/10 mb-4">
        <IconError404 className="text-sidebar-primary" />
      </div>
      <h1 className="text-xl font-semibold">Halaman Tidak Ditemukan!</h1>
      <p className="text-muted-foreground mb-4 text-sm sm:max-w-xl">Klik tombol di bawah untuk kembali ke halaman utama.</p>
      <Link href="/">
        <Button>
          <IconArrowLeft data-icon="inline-start" />
          Kembali Ke Dashboard
        </Button>
      </Link>
    </div>
  );
}
