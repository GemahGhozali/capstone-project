"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconEdit } from "@tabler/icons-react";
import { StatusKelas } from "@/generated/prisma/enums";
import { KelasOverview } from "../types";
import { kelasStatusStyles } from "../utils";
import { DataTableFeatures } from "@/components/data/features";
import { ArchiveKelasButton } from "./archive-kelas-button";
import { createColumnHelper } from "@tanstack/react-table";

const columnHelper = createColumnHelper<DataTableFeatures, KelasOverview>();

export interface KelasTableActions {
  onEdit: (kelas: KelasOverview) => void;
}

export function kelasTableColumns({ onEdit }: KelasTableActions) {
  return columnHelper.columns([
    columnHelper.accessor("kode", {
      header: "Kode Kelas",
    }),

    columnHelper.accessor("nama", {
      id: "nama",
      header: "Nama Kelas",
    }),

    columnHelper.accessor("angkatan", {
      header: "Tahun Angkatan",
    }),

    columnHelper.accessor("totalMahasiswa", {
      header: "Total Mahasiswa",
      cell: ({ getValue }) => <span>{getValue()} Mahasiswa</span>,
    }),

    columnHelper.accessor("status", {
      header: "Status",
      cell: ({ getValue }) => {
        const status = getValue() as StatusKelas;
        return <Badge className={kelasStatusStyles[status]}>{status}</Badge>;
      },
    }),

    columnHelper.display({
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const kelas = row.original;

        return (
          <div className="space-x-3">
            <Button variant="outline" size="icon-sm" onClick={() => onEdit(kelas)}>
              <IconEdit />
            </Button>
            <ArchiveKelasButton id={kelas.id} status={kelas.status} />
          </div>
        );
      },
    }),
  ]);
}
