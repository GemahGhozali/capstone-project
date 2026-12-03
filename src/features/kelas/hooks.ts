"use client";

import { toast } from "@/components/ui/toast";
import { useForm } from "react-hook-form";
import { runAction } from "@/utils/action-runner";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { StatusKelas } from "@/generated/prisma/enums";
import { KelasOverview } from "./types";
import { ActionResponse } from "@/types";
import { KelasInput, KelasSchema } from "./schemas";
import { createKelas, updateKelas, archiveKelas, unarchiveKelas, bulkArchiveKelas, bulkUnarchiveKelas } from "./actions";

interface UseKelasForm {
  kelas?: KelasOverview;
}

export function useKelasForm({ kelas }: UseKelasForm) {
  const router = useRouter();

  const form = useForm<KelasInput>({
    resolver: zodResolver(KelasSchema),
    defaultValues: {
      nama: kelas?.nama ?? "Kelas ",
      angkatan: kelas?.angkatan ?? new Date().getFullYear(),
    },
  });

  const mutation = useMutation({
    mutationFn: (data: KelasInput) => {
      const actionFn = kelas ? updateKelas(kelas.id, data) : createKelas(data);
      return runAction(() => actionFn);
    },

    onSuccess: (response: ActionResponse) => {
      toast.add({ type: "success", description: response.message });
      router.refresh();
    },

    onError: (response: ActionResponse) => {
      if (response.errors) {
        Object.entries(response.errors).forEach(([field, message]) => {
          form.setError(field as keyof KelasInput, { type: "server", message });
        });
      }
    },
  });

  return { form, mutation };
}

export function useToggleArchiveKelas() {
  const router = useRouter();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: StatusKelas }) => {
      const actionFn = status === "Arsip" ? unarchiveKelas(id) : archiveKelas(id);
      return runAction(() => actionFn);
    },

    onSuccess: (response: ActionResponse) => {
      toast.add({ type: "success", description: response.message });
      router.refresh();
    },

    onError: (response: ActionResponse) => {
      toast.add({ type: "error", description: response.message });
    },
  });
}

export function useBulkArchiveKelas() {
  const router = useRouter();

  return useMutation({
    mutationFn: (ids: string[]) => runAction(() => bulkArchiveKelas(ids)),

    onSuccess: (response: ActionResponse) => {
      toast.add({ type: "success", description: response.message });
      router.refresh();
    },

    onError: (response: ActionResponse) => {
      toast.add({ type: "error", description: response.message });
    },
  });
}

export function useBulkUnarchiveKelas() {
  const router = useRouter();

  return useMutation({
    mutationFn: (ids: string[]) => runAction(() => bulkUnarchiveKelas(ids)),

    onSuccess: (response: ActionResponse) => {
      toast.add({ type: "success", description: response.message });
      router.refresh();
    },

    onError: (response: ActionResponse) => {
      toast.add({ type: "error", description: response.message });
    },
  });
}
