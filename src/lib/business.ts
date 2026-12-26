/**
 * Who runs Krudex. The privacy policy and terms print these, and both pages stay marked as drafts, out of search
 * results, until every value is filled in. Have a lawyer read both pages before that.
 */
export const BUSINESS: Record<"legalName" | "address" | "governingLaw" | "grievanceOfficer" | "policiesDate", string | null> = {
  /** Registered name of the company or person, e.g. as on the GST certificate. */
  legalName: null,
  address: null,
  /** e.g. "India, with the courts of Hyderabad". */
  governingLaw: null,
  /** Name of the person who answers complaints. Indian e-commerce rules ask for one. */
  grievanceOfficer: null,
  /** ISO date the approved policies took effect, e.g. "2027-01-15". */
  policiesDate: null,
};

export const policiesReady = Object.values(BUSINESS).every(Boolean);
