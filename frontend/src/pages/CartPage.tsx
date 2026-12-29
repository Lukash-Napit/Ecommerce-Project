import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { apiFetch } from "../lib/api";

export default function CartPage() {
  const { items, removeFromCart, total } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCheckout = async () => {
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch<{ paymentUrl: string }>("/payments/initialize", {
        method: "POST",
        body: JSON.stringify({ tierIds: items.map((item) => item.id) }),
      });
      sessionStorage.setItem("craftfund_checkout_tier_ids", JSON.stringify(items.map((item) => item.id)));
      window.location.assign(result.paymentUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">Your Cart</h1>
        {error ? <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div> : null}

        {items.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="text-slate-500">Your cart is empty.</p>
            <button onClick={() => navigate("/explore")} className="mt-4 rounded-xl bg-purple-700 px-6 py-2 text-white hover:bg-purple-800">
              Explore Creators
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {items.map((item) => (
                <div key={item.id} className="rounded-2xl bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="font-semibold text-slate-900">{item.name}</h2>
                      <p className="text-sm text-slate-500">{item.creatorName}</p>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-sm text-red-600 hover:text-red-700">
                      Remove
                    </button>
                  </div>
                  <p className="mt-2 text-xl font-bold text-purple-700">NPR {item.price.toFixed(2)}</p>
                </div>
              ))}
            </div>

            <div className="h-fit rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-900">Order Summary</h2>
              <div className="mb-4 flex justify-between border-t pt-3 text-sm">
                <span className="font-semibold">Membership subtotal</span>
                <span className="font-bold text-purple-700">NPR {total.toFixed(2)}</span>
              </div>
              <p className="mb-4 text-xs leading-5 text-slate-500">All memberships in your cart will be paid in one Khalti transaction. The platform fee is added at checkout. Each membership lasts one month and does not renew automatically.</p>
              <button onClick={() => void handleCheckout()} disabled={loading} className="w-full rounded-xl bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800 disabled:opacity-50">
                {loading ? "Opening Khalti…" : "Continue to Khalti"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
