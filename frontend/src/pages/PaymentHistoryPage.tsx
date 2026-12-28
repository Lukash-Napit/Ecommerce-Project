
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getPayments,
  type Payment,
} from "../data/paymentStorage";

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState<Payment[]>(() => getPayments());
  const navigate = useNavigate();

  const refreshPayments = () => {
    setPayments(getPayments());
  };

  // Show newest payments first
  const sortedPayments = [...payments].sort(
    (a, b) =>
      new Date(b.paymentDate).getTime() -
      new Date(a.paymentDate).getTime()
  );

  return (
    <main className="min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-12">
      <div className="mx-auto max-w-4xl">

        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-stone-900 dark:text-white">
              Payment History
            </h1>

            <p className="mt-2 text-stone-600 dark:text-stone-300">
              View your previous membership payments.
            </p>
          </div>

          <button
            onClick={refreshPayments}
            className="rounded-lg border border-violet-600 px-4 py-2 text-sm text-violet-700 hover:bg-violet-50"
          >
            Refresh
          </button>
        </div>

        {sortedPayments.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white dark:bg-stone-900 p-10 text-center shadow">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
              No Payment History
            </h2>

            <p className="mt-2 text-stone-500">
              Your payment records will appear here.
            </p>

            <button
              onClick={() => navigate("/explore")}
              className="mt-6 rounded-lg bg-violet-700 px-6 py-3 text-white hover:bg-violet-800"
            >
              Explore Creators
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {sortedPayments.map((payment) => (
              <div
                key={payment.id}
                className="rounded-xl bg-white dark:bg-stone-900 p-6 shadow"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                  <div>
                    <h2 className="text-lg font-bold text-stone-900 dark:text-white">
                      {payment.creatorName}
                    </h2>

                    <p className="mt-1 text-sm text-stone-500">
                      Payment Date:{" "}
                      {new Date(payment.paymentDate).toLocaleDateString()}
                    </p>

                    <p className="mt-1 text-sm text-stone-500">
                      Payment ID: {payment.id}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-2xl font-bold text-violet-700">
                      NPR {payment.amount.toLocaleString()}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-sm ${
                        payment.status === "Successful"
                          ? "bg-green-100 text-green-700"
                          : payment.status === "Pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {payment.status}
                    </span>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}
