"use client";

import { IconFolderOpen } from "@tabler/icons-react";
import { DataTableFeatures } from "@/components/data/features";
import { ReactTable, RowData } from "@tanstack/react-table";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

interface KelasTableEmptyStateProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>;
  isArchieveView: boolean;
}

export function KelasTableEmptyState<TData extends RowData>({ table, isArchieveView }: KelasTableEmptyStateProps<TData>) {
  const searchQuery = (table.getColumn("search")?.getFilterValue() as string) ?? "";

  return (
    <Empty>
      <EmptyHeader className="max-w-none!">
        <EmptyMedia variant="icon">
          <IconFolderOpen />
        </EmptyMedia>
        <EmptyTitle>{searchQuery ? "Kelas Tidak Ditemukan" : "Tidak Ada Data Kelas"}</EmptyTitle>
        <EmptyDescription>
          {searchQuery ? (
            <>
              Tidak ada kelas dengan nama <span className="font-medium">"{searchQuery}"</span>
            </>
          ) : isArchieveView ? (
            "Semua data kelas yang diarsipkan akan ditampilkan disini"
          ) : (
            "Semua data kelas akan ditampilkan disini"
          )}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
