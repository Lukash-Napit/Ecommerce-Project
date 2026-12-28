
export interface Payment {
  id: string;
  creatorUsername: string;
  creatorName: string;
  amount: number;
  paymentDate: string;
  status: "Successful" | "Pending" | "Failed";
}

const STORAGE_KEY = "craftfund_payments";

// Get all payment records
export function getPayments(): Payment[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

// Save a new payment record
export function savePayment(payment: Payment) {
  const payments = getPayments();

  payments.push(payment);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
}
