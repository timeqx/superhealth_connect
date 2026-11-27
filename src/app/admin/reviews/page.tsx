import { PatientDetailsDialog } from "@/features/accounts/presentation/patient-details-dialog";
import { requireActor } from "@/server/session";
import { Pagination, pageNumber } from "@/shared/ui/pagination";
import { Card, PageTitle } from "@/shared/ui/components";
import { DetailDialog } from "@/shared/ui/detail-dialog";
import { ReviewPanel } from "@/features/accounts/presentation/review-panel";
import { VerificationPreview } from "@/features/accounts/presentation/verification-preview";
export default async function Reviews({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { client } = await requireActor(true);
  const page = pageNumber((await searchParams).page);
  const { data, error, count } = await client
    .from("profiles")
    .select(
      "id,first_name,middle_name,last_name,barangay_code,other_barangay,current_document_id,submitted_at,review_version",
      { count: "exact" },
    )
    .eq("review_status", "pending")
    .order("submitted_at")
    .order("id")
    .range((page - 1) * 20, page * 20 - 1);
  if (error) throw error;
  return (
    <>
      <PageTitle eyebrow="STAFF WORKSPACE" title="Account reviews">
        Review the submitted version before making a decision. Oldest
        submissions appear first.
      </PageTitle>
      <div className="review-list">
        {data.map((p) => (
          <Card key={p.id}>
            <div className="review-identity">
              <h2>
                {p.first_name} {p.middle_name} {p.last_name}
              </h2>
              <p>
                {p.barangay_code === "Others"
                  ? p.other_barangay
                  : p.barangay_code}
              </p>
            </div>
            <PatientDetailsDialog patientId={p.id} name={`${p.first_name} ${p.last_name}`} />
            <p className="caption">Submission version {p.review_version}</p>
            {p.current_document_id ? (
              <DetailDialog
                key={p.current_document_id}
                label="Review QC ID"
                title={`QC ID for ${p.first_name} ${p.last_name}`}
                description={`Submission version ${p.review_version}`}
              >
                <VerificationPreview documentId={p.current_document_id} />
                <PatientDetailsDialog patientId={p.id} name={`${p.first_name} ${p.last_name}`} />
                <ReviewPanel user={p.id} document={p.current_document_id} />
              </DetailDialog>
            ) : (
              <p className="notice">
                No reviewable document. This account cannot be approved here.
              </p>
            )}
          </Card>
        ))}
      </div>
      <Pagination page={page} count={count ?? 0} />
      {!data.length && (
        <Card>
          <h2>No accounts awaiting review</h2>
          <p>New verification submissions will appear here.</p>
        </Card>
      )}
    </>
  );
}
