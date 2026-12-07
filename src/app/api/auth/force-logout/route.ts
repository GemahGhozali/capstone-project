import { NextResponse } from "next/server";
import { deleteSession } from "@/libs/session";

export async function GET(request: Request) {
  await deleteSession();
  return NextResponse.redirect(new URL("/", request.url));
}
