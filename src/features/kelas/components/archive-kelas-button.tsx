"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { StatusKelas } from "@/generated/prisma/enums";
import { useToggleArchiveKelas } from "../hooks";
import { IconArchive, IconRefresh } from "@tabler/icons-react";

interface ArchiveKelasButtonProps {
  id: string;
  status: StatusKelas;
}

export function ArchiveKelasButton({ id, status }: ArchiveKelasButtonProps) {
  const kelasIsArchived = status === "Arsip";
  const { mutate: toggleArchiveKelas, isPending } = useToggleArchiveKelas();

  return (
    <Button variant="outline" size="icon-sm" disabled={isPending} onClick={() => toggleArchiveKelas({ id, status })}>
      {isPending ? <Spinner /> : kelasIsArchived ? <IconRefresh /> : <IconArchive />}
    </Button>
  );
}
