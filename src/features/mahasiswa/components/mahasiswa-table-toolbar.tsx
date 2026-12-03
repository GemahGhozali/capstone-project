"use client";

import Link from "next/link";

import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { ReactTable } from "@tanstack/react-table";
import { DataSearchBar } from "@/components/data/data-search-bar";
import { DataTableFeatures } from "@/components/data/features";
import { MahasiswaOverview } from "../types";
import { DataFilterDropdown } from "@/components/data/data-filter-dropdown";
import { MahasiswaTableSelectionBar } from "./mahasiswa-table-selection-bar";
import { IconDownload, IconNut, IconPlus } from "@tabler/icons-react";

interface MahasiswaTableToolbarProps {
  table: ReactTable<DataTableFeatures, MahasiswaOverview>;
  isArchieveView: boolean;
  hideActionButtons: boolean;
}

export function MahasiswaTableToolbar({ table, isArchieveView, hideActionButtons }: MahasiswaTableToolbarProps) {
  const isSelectionActive = table.getSelectedRowModel().rows.length > 0;

  const showFilterDropdownAndActionButtons = !isArchieveView || !hideActionButtons;

  return (
    <div className="space-y-6">
      <div className={cn("flex max-xl:flex-col", showFilterDropdownAndActionButtons && "gap-3")}>
        <DataSearchBar table={table} placeholder="Cari NIM atau nama mahasiswa disini..." className="xl:max-w-86 xl:mr-auto" />
        <div className="flex flex-1 gap-3 max-xl:*:flex-1 max-lg:*:flex-auto max-lg:flex-col ">
          {!isArchieveView && (
            <DataFilterDropdown
              table={table}
              columnId="status"
              label="Status Mahasiswa"
              icon={<IconNut data-icon="inline-start" />}
              options={["Aktif", "Nonaktif", "Tuntas"]}
            />
          )}
          {!hideActionButtons && (
            <>
              <Link href="/kaprodi/daftar-mahasiswa/import" className="xl:ml-auto">
                <Button variant="outline" className="max-xl:w-full">
                  Import Mahasiswa
                  <IconDownload data-icon="inline-end" />
                </Button>
              </Link>
              <Link href="/kaprodi/daftar-mahasiswa/tambah">
                <Button className="max-xl:w-full">
                  Tambah Mahasiswa <IconPlus data-icon="inline-end" />
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
      {isSelectionActive && <MahasiswaTableSelectionBar table={table} />}
    </div>
  );
}
