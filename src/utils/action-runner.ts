import { ActionResponse } from "@/types";
import { isRedirectError } from "next/dist/client/components/redirect-error";

export async function runAction<TData>(actionFn: () => Promise<ActionResponse<TData>>): Promise<ActionResponse<TData>> {
  try {
    const response = await actionFn();
    if (!response.success) throw response;
    return response;
  } catch (error) {
    if (isRedirectError(error)) {
      throw {
        success: false,
        message: "Sesi anda habis! Silahkan login kembali.",
      } satisfies ActionResponse<TData>;
    }

    throw error;
  }
}
