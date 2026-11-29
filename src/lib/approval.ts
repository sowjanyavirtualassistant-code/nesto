import { addDoc, collection } from "firebase/firestore";
import { getFirebaseFirestore, getFirebaseUser } from "@/integrations/firebase/client";
import type { Json } from "@/lib/db-types";
import { canWriteLive } from "@/lib/permissions";
import { triggerPush } from "@/lib/push-client";
import { fetchUserRole } from "@/lib/session";
import { submitPayment } from "./payment-submission";

export type ApprovalModule = "flats" | "payments" | "expenses" | "announcements" | "fund_years" | "society_settings" | "user_roles" | "complaints" | "gallery_albums" | "gallery_photos" | "gallery_budget" | "recurring_expenses" | "recurring_entries";
export type ApprovalAction = "create" | "update" | "delete" | "create_login" | "set_role";
const treasurerProposalModules: ApprovalModule[] = ["recurring_expenses", "recurring_entries", "expenses", "announcements", "complaints"];
export async function saveAdministrativeChange(
  change: { module: ApprovalModule; action: ApprovalAction; key?: string | undefined; values: Record<string, Json | undefined> },
  live: () => PromiseLike<{ error: { message: string } | null }>,
) {
  if (change.module === "payments" && change.action === "create") return submitPayment(change.values);
  const user = await getFirebaseUser();
  if (!user) return { error: { message: "Please sign in again." }, pending: false };
  try {
    const { role, societyId } = await fetchUserRole(user.uid);
    if (role === "treasurer" && change.module === "flats") {
      return { error: { message: "Treasurer can only view flat details." }, pending: false };
    }
    const privileged = canWriteLive(role);
    const mustPropose = !privileged && (role === "secretary" || (role === "treasurer" && treasurerProposalModules.includes(change.module)));
    if (mustPropose) {
      const values = { ...change.values };
      delete values['updated_at']; delete values['recorded_by']; delete values['created_by'];
      const db = getFirebaseFirestore();
      const ref = await addDoc(collection(db, "change_proposals"), {
        module: change.module,
        action: change.action,
        target_key: change.key ?? "",
        ...(societyId ? { society_id: societyId } : {}),
        proposed_values: values,
        status: "pending",
        submitted_by: user.uid,
        submitted_at: new Date().toISOString(),
      });
      window.dispatchEvent(new Event("approvals-changed"));
      triggerPush({
        eventType: "approval_needed",
        eventId: ref.id,
        societyId: societyId ?? null,
        module: change.module,
        title: "Waiting for approval",
        body: `${change.action.replace(/_/g, " ")} in ${change.module.replace(/_/g, " ")}`,
      });
      return { error: null, pending: true };
    }
    return { ...(await live()), pending: false };
  } catch (err) {
    return { error: { message: err instanceof Error ? err.message : "Could not save change." }, pending: false };
  }
}