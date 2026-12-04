import type { Reservation, ReservationStage } from '../../lib/api/reservations';

/** Buying a home, in the order it happens. */
export const STEPS: { stage: ReservationStage; label: string; next: string }[] = [
  { stage: 'RESERVED', label: 'Home reserved', next: '' },
  { stage: 'AGREEMENT_SIGNED', label: 'Agreement signed', next: 'Sign the sale agreement' },
  { stage: 'DEPOSIT_PAID', label: 'Deposit paid', next: 'Pay the deposit' },
  { stage: 'FINAL_PAYMENT', label: 'Paid in full', next: 'Make the final payment' },
  { stage: 'TITLE_TRANSFERRED', label: 'Title in your name', next: 'Transfer the title to your name' },
];

export const stepOf = (stage: ReservationStage) => STEPS.findIndex((s) => s.stage === stage);

/** Papers waiting for this person's signature. */
export const toSign = (r: Reservation) => (r.documents ?? []).filter((d) => d.requiresSignature && !d.signedVersions?.length).length;
