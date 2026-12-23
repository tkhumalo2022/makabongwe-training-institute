import "server-only";

// An authorised, explicitly configured inbox only. Disabled by default in preview.
export function registrationStaffRecipient() {
  if (process.env.MAKABONGWE_STAFF_EMAIL_ALERTS !== "enabled") return null;
  const email = process.env.MAKABONGWE_ADMISSIONS_EMAIL?.trim();
  return email && email.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? email : null;
}
export const staffRegistrationSubject = "Makabongwe: learner registered";
export const staffRegistrationBody =
  "A learner was registered by an authorised staff member. Open the private learner register to review their enrolment.\n\nMakabongwe Training Institute";
