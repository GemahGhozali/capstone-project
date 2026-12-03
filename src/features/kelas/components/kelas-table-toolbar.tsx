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
  isArchieveView: boolean;
  onTambah: () => void;
}

export function KelasTableToolbar({ table, isArchieveView, onTambah }: KelasTableToolbarProps) {
  const isSelectionActive = table.getSelectedRowModel().rows.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex gap-3 max-sm:flex-col">
        <DataSearchBar table={table} columnId="search" placeholder="Cari nama atau kode kelas disini..." className="sm:max-w-86 xl:shrink-0" />
        {!isArchieveView && (
          <Button className="sm:ml-auto max-sm:w-full" onClick={onTambah}>
            Tambah Kelas <IconPlus data-icon="inline-end" />
          </Button>
        )}
      </div>
      {isSelectionActive && <KelasTableSelectionBar table={table} isArchieveView={isArchieveView} />}
    </div>
  );
}
