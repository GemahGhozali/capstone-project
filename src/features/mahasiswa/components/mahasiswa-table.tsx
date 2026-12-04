"use client";

import { DataTable } from "@/components/data/data-table";
import { usePathname } from "next/navigation";
import { MahasiswaOverview } from "../types";
import { useMemo, useState } from "react";
import { mahasiswaTableColumns } from "./mahasiswa-table-columns";
import { MahasiswaTableToolbar } from "./mahasiswa-table-toolbar";
import { MahasiswaTableEmptyState } from "./mahasiswa-table-empty-state";
import { DeleteMahasiswaAlertDialog } from "./delete-mahasiswa-alert-dialog";

interface MahasiswaTableProps {
  data: MahasiswaOverview[];
  isArchieveView?: boolean;
  hideActionButtons?: boolean;
}

export function MahasiswaTable({ data, isArchieveView = false, hideActionButtons = false }: MahasiswaTableProps) {
  const basePath = usePathname();

  const [mahasiswaToDelete, setMahasiswaToDelete] = useState<MahasiswaOverview | undefined>(undefined);

  const columns = useMemo(() => mahasiswaTableColumns({ onDelete: setMahasiswaToDelete, data, basePath }), [setMahasiswaToDelete, data]);

  return (
    <>
      <DataTable
        data={data}
        columns={columns}
        enableRowSelection
        getRowId={(mahasiswa) => mahasiswa.id}
        initialState={{ columnVisibility: { search: false } }}
        renderToolbar={(table) => <MahasiswaTableToolbar table={table} isArchieveView={isArchieveView} hideActionButtons={hideActionButtons} />}
        renderEmptyState={(table) => <MahasiswaTableEmptyState table={table} isArchieveView={isArchieveView} />}
      />
      <DeleteMahasiswaAlertDialog mahasiswaToDelete={mahasiswaToDelete} setMahasiswaToDelete={setMahasiswaToDelete} />
    </>
  );
}
