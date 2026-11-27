import { NextResponse } from "next/server";
import { getActor } from "@/server/session";
import { z } from "zod";
import { supabaseConfig } from "@/shared/supabase/config";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  };
  if (!supabaseConfig())
    return new NextResponse("Document access is unavailable", {
      status: 503,
      headers,
    });
  const actor = await getActor();
  if (!actor || actor.role !== "admin")
    return new NextResponse("Access denied", { status: 403, headers });
  const parsed = z.uuid().safeParse((await params).id);
  if (!parsed.success)
    return new NextResponse("Not found", { status: 404, headers });
  const { data, error } = await actor.client
    .from("verification_documents")
    .select("storage_path,mime_type")
    .eq("id", parsed.data)
    .is("deleted_at", null)
    .maybeSingle();
  if (error || !data)
    return new NextResponse("Document unavailable", { status: 404, headers });
  if (!["image/jpeg", "image/png", "application/pdf"].includes(data.mime_type))
    return new NextResponse("Unsupported document type", { status: 415, headers });
  const { data: file, error: storageError } = await actor.client.storage
    .from("verification")
    .download(data.storage_path);
  if (storageError || !file)
    return new NextResponse(
      "Document unavailable. Return to reviews and try again.",
      { status: 503, headers },
    );
  return new NextResponse(file, {
    headers: {
      ...headers,
      "Content-Type": data.mime_type,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
}
