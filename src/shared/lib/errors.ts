const messages: Record<string, string> = {
  UNAUTHENTICATED: "Your session has ended. Sign in and try again.",
  FORBIDDEN:
    "Your account cannot perform this action. Check your account review status or contact staff.",
  VALIDATION_ERROR:
    "Check the details and try again. A reason is required for staff arrival overrides.",
  SLOT_FULL:
    "This session is full. Choose another session; your existing appointment has not changed.",
  SLOT_CLOSED:
    "This session is closed or outside the permitted date. Refresh availability.",
  SESSION_HAS_APPOINTMENTS:
    "This session already has appointment records. Keep its hours and use the appointment rescheduling workflow to move visits.",
  INVALID_TRANSITION:
    "This record has already moved to another state. Refresh to see its current status.",
  child_birth_date_valid: "Enter a valid birth date on or before today.",
  child_sex_at_birth_valid: "Choose a listed sex at birth or leave it blank.",
  child_details_require_name: "Enter the child’s name to add child details.",
  INVALID_CHILD_NAME: "Enter the child’s full name (up to 160 characters).",
  DUPLICATE_REQUEST:
    "This patient already has a request for this session. Check your appointments.",
  CONFLICT:
    "This record changed or the desk is busy. Refresh before making another change.",
  NOT_CONFIGURED:
    "Online accounts are temporarily unavailable. Please try again later.",
};
export function safeError(error: unknown) {
  const message =
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : "";
  for (const [code, text] of Object.entries(messages))
    if (message.includes(code)) return text;
  return "We couldn’t save this change. Your entries are still here. Try again, or refresh to check whether it was saved.";
}
export type ActionResult = {
  ok: boolean;
  message: string;
  redirectTo?: string;
};
