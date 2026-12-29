import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { KycWorkspace, type KycSubmissionRow } from "@/components/KycWorkspace";

export default async function AdminKycPage() {
  await connection();
  const admin = createAdminClient();

  const { data: kycRows } = await admin
    .from("kyc_verifications")
    .select(
      `
      *,
      profiles!kyc_verifications_user_id_fkey (
        full_name, email, phone, city, occupation, student_id_number, national_id_number
      )
    `
    )
    .order("submitted_at", { ascending: false })
    .limit(100);

  const submissions: KycSubmissionRow[] = (kycRows ?? []).map((k) => {
    const prof = k.profiles as unknown as {
      full_name: string | null;
      email: string | null;
      phone: string | null;
      city: string | null;
      occupation: string | null;
      student_id_number: string | null;
      national_id_number: string | null;
    } | null;

    return {
      id: k.id,
      user_id: k.user_id,
      document_type: k.document_type,
      document_number: k.document_number,
      front_asset_id: k.front_asset_id,
      selfie_asset_id: k.selfie_asset_id,
      institution_name: k.institution_name,
      requested_loan_days: k.requested_loan_days,
      status: k.status,
      rejection_reason: k.rejection_reason,
      submitted_at: k.submitted_at,
      reviewed_at: k.reviewed_at,
      applicant_name: prof?.full_name ?? null,
      applicant_email: prof?.email ?? null,
      applicant_phone: prof?.phone ?? null,
      applicant_city: prof?.city ?? null,
      applicant_occupation: prof?.occupation ?? null,
      applicant_student_id: prof?.student_id_number ?? null,
      applicant_national_id: prof?.national_id_number ?? null,
    };
  });

  return <KycWorkspace submissions={submissions} />;
}
