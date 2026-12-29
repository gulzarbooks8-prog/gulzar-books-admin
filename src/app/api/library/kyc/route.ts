import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireApiStaff } from "@/lib/api-auth";
import { createPresignedDownloadUrl } from "@/lib/r2";
import { sendTransactionalEmail } from "@/lib/email";

export async function GET(req: NextRequest) {
  const { error } = await requireApiStaff("library.manage");
  if (error) return error;

  const assetId = req.nextUrl.searchParams.get("assetId") ?? "";
  if (!assetId) return NextResponse.json({ error: "Missing assetId" }, { status: 400 });

  const admin = createAdminClient();
  const { data: asset } = await admin.from("media_assets").select("*").eq("id", assetId).single();
  if (!asset) return NextResponse.json({ error: "Asset not found" }, { status: 404 });

  const signedUrl = await createPresignedDownloadUrl({
    bucket: asset.bucket,
    key: asset.object_key,
    filename: asset.original_filename,
    expiresInSeconds: 90,
  });

  return NextResponse.redirect(signedUrl);
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireApiStaff("library.manage");
  if (error || !session) return error!;

  const body = await req.json().catch(() => null);
  const kycId = String(body?.kycId ?? "");
  const decision = body?.decision === "approved" ? "approved" : "rejected";
  const reason = body?.reason ? String(body.reason).trim() : null;

  if (!kycId) return NextResponse.json({ error: "kycId required" }, { status: 400 });

  const admin = createAdminClient();
  const { data: kyc, error: upErr } = await admin
    .from("kyc_verifications")
    .update({
      status: decision,
      rejection_reason: decision === "rejected" ? reason || "Documents unclear" : null,
      reviewed_by: session.userId,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", kycId)
    .select("*")
    .single();

  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  await admin.from("notifications").insert({
    user_id: kyc.user_id,
    type: "kyc_review",
    title: decision === "approved" ? "Book borrowing activated!" : "KYC verification needs attention",
    body:
      decision === "approved"
        ? `Your student/reader KYC is approved. You can now activate your 3-Month Library Card (Rs. 500) and borrow books for ${kyc.requested_loan_days} days.`
        : `Your KYC submission was rejected: ${kyc.rejection_reason}`,
  });

  const { data: prof } = await admin
    .from("profiles")
    .select("email, full_name")
    .eq("id", kyc.user_id)
    .single();

  await sendTransactionalEmail({
    to: prof?.email,
    subject:
      decision === "approved"
        ? "Gulzar Books — Your KYC Is Approved!"
        : "Gulzar Books — KYC Verification Update",
    heading:
      decision === "approved"
        ? `Congratulations ${prof?.full_name || "Reader"}! Your KYC is Approved`
        : "Your KYC Verification Needs Attention",
    bodyHtml:
      decision === "approved"
        ? `<p>Your Student/Reader KYC documents have been verified and approved.</p>
           <p>You can now order &amp; activate your <strong>3-Month Library Card (Rs. 500)</strong> for free home book borrowing in Quetta!</p>`
        : `<p>Unfortunately, your KYC submission could not be approved at this time.</p>
           <p><strong>Reason:</strong> ${kyc.rejection_reason || "Documents unclear"}</p>
           <p>Please upload clearer photos in your profile and resubmit.</p>`,
    ctaLabel: decision === "approved" ? "Open My Library Card" : "Update KYC Documents",
    ctaUrl: decision === "approved" ? "/account/card" : "/account/profile",
  });

  return NextResponse.json({ kyc });
}

