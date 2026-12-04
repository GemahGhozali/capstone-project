"use client";

import { DataTable } from "@/components/data/data-table";
import { usePathname } from "next/navigation";
import { KelasOverview } from "../types";
import { KelasFormDialog } from "./kelas-form-dialog";
import { useMemo, useState } from "react";
import { kelasTableColumns } from "./kelas-table-columns";
import { KelasTableToolbar } from "./kelas-table-toolbar";
import { KelasTableEmptyState } from "./kelas-table-empty-state";

interface KelasTableProps {
  data: KelasOverview[];
  isArchieveView?: boolean;
}

export function KelasTable({ data, isArchieveView = false }: KelasTableProps) {
  const basePath = usePathname();

  const [kelasToEdit, setKelasToEdit] = useState<KelasOverview | undefined>(undefined);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const columns = useMemo(
    () =>
      kelasTableColumns({
        basePath,
        isArchieveView,
        onEdit: (kelas) => {
          setKelasToEdit(kelas);
          setIsDialogOpen(true);
        },
      }),
    [],
  );

  const handleTambah = () => {
    setKelasToEdit(undefined);
    setIsDialogOpen(true);
  };

  return (
    <>
      <DataTable
        data={data}
        columns={columns}
        initialState={{ columnVisibility: { search: false } }}
        renderToolbar={(table) => <KelasTableToolbar table={table} onTambah={handleTambah} isArchieveView={isArchieveView} />}
        renderEmptyState={(table) => <KelasTableEmptyState table={table} isArchieveView={isArchieveView} />}
      />
      <KelasFormDialog kelas={kelasToEdit} open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
