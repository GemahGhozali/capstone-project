"use client";

import { Button } from "@/components/ui/button";
import { IconPlus } from "@tabler/icons-react";
import { ReactTable } from "@tanstack/react-table";
import { DataSearchBar } from "@/components/data/data-search-bar";
import { KelasOverview } from "../types";
import { DataTableFeatures } from "@/components/data/features";
import { KelasTableSelectionBar } from "./kelas-table-selection-bar";

interface KelasTableToolbarProps {
  table: ReactTable<DataTableFeatures, KelasOverview>;
  onTambah: () => void;
}

export function KelasTableToolbar({ table, onTambah }: KelasTableToolbarProps) {
  const isSelectionActive = table.getSelectedRowModel().rows.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex gap-3 max-sm:flex-col">
        <DataSearchBar table={table} columnId="nama" placeholder="Cari nama kelas disini..." className="sm:max-w-80 xl:shrink-0" />
        <Button className="sm:ml-auto max-sm:w-full" onClick={onTambah}>
          Tambah Kelas <IconPlus data-icon="inline-end" />
        </Button>
      </div>
      {isSelectionActive && <KelasTableSelectionBar table={table} />}
    </div>
  );
}
