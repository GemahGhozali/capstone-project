"use client";

import { Button } from "@/components/ui/button";
import { IconAlertCircle, IconRefresh } from "@tabler/icons-react";

interface ErrorPageProps {
  error: Error & { digest?: string };
}

export default function ErrorPage({ error }: ErrorPageProps) {
  return (
    <div className="size-full flex justify-center items-center flex-col text-center">
      <div className="flex size-10 items-center justify-center rounded-md bg-destructive/15 mb-4">
        <IconAlertCircle className="text-destructive" />
      </div>
      <h1 className="text-xl font-semibold">{error.message || "Gagal memuat halaman saat ini!"}</h1>
      <p className="text-muted-foreground mb-4 text-sm sm:max-w-xl">Klik tombol di bawah untuk memuat ulang halaman.</p>
      <Button variant="outline" onClick={() => window.location.reload()}>
        Muat Ulang Halaman
        <IconRefresh data-icon="inline-end" />
      </Button>
    </div>
  );
}
