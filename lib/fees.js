// This is how the site earns money. Change the numbers here and everything updates.
export const WORKER_FEE_RATE = 0.1; // 10% taken from the worker's payout
export const BOOKING_FEE_RATE = 0.05; // 5% added on top for the person posting
export const LISTING_FEE_CENTS = 4900; // $49 to publish a full-time job

export function taskBreakdown(amountCents) {
  const bookingFee = Math.round(amountCents * BOOKING_FEE_RATE);
  const workerFee = Math.round(amountCents * WORKER_FEE_RATE);
  return {
    offer: amountCents,
    bookingFee,
    workerFee,
    posterPays: amountCents + bookingFee,
    workerGets: amountCents - workerFee,
    platformEarns: bookingFee + workerFee,
  };
}
