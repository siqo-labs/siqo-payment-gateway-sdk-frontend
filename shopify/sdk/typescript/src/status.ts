export const PaymentStatus = {
  Pending: 0,
  Completed: 1,
  Expired: 2,
  Failed: 3,
  Underpaid: 4,
  Cancelled: 5,
  Overpaid: 6,
  Processing: 7,
  VerificationFailed: 8,
  Rejected: 9,
  UnderpaidExpired: 10,
} as const;

const OPEN: number[] = [PaymentStatus.Pending, PaymentStatus.Underpaid, PaymentStatus.Processing];

export function isPaid(status: number): boolean {
  return status === PaymentStatus.Completed || status === PaymentStatus.Overpaid;
}

export function isTerminal(status: number): boolean {
  return !OPEN.includes(status);
}
