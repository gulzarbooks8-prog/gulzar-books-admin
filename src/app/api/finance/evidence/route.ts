import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { createPresignedDownloadUrl } from "@/lib/r2";

export async function GET(req: NextRequest) {
  const { error } = await requireApiStaff("finance.manage");
  if (error) return error;

  const assetId = req.nextUrl.searchParams.get("assetId") ?? "";
  if (!assetId) return NextResponse.json({ error: "Missing assetId" }, { status: 400 });

  const admin = createAdminClient();
  const { data: asset } = await admin.from("media_assets").select("*").eq("id", assetId).single();
  if (!asset) return NextResponse.json({ error: "Receipt not found" }, { status: 404 });

  const signedUrl = await createPresignedDownloadUrl({
    bucket: asset.bucket,
    key: asset.object_key,
    filename: asset.original_filename,
    expiresInSeconds: 120,
  });

  return NextResponse.redirect(signedUrl);
}
