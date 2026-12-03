"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconEdit, IconEye } from "@tabler/icons-react";
import { StatusKelas } from "@/generated/prisma/enums";
import { KelasOverview } from "../types";
import { kelasStatusStyles } from "../utils";
import { DataTableFeatures } from "@/components/data/features";
import { ArchiveKelasButton } from "./archive-kelas-button";
import { createColumnHelper } from "@tanstack/react-table";

const columnHelper = createColumnHelper<DataTableFeatures, KelasOverview>();

export interface KelasTableActions {
  onEdit: (kelas: KelasOverview) => void;
  isArchieveView: boolean;
}

export function kelasTableColumns({ onEdit, isArchieveView }: KelasTableActions) {
  return columnHelper.columns([
    columnHelper.accessor((row) => `${row.nama} ${row.kode}`, {
      id: "search",
      enableHiding: false,
      filterFn: "includesString",
    }),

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
      header: isArchieveView ? "Total Mahasiswa Arsip" : "Total Mahasiswa Aktif",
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
            <Link href={`/kaprodi/daftar-kelas/${row.original.id}/mahasiswa`}>
              <Button variant="outline" size="icon-sm">
                <IconEye />
              </Button>
            </Link>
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
