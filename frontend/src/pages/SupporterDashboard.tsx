import { useState } from "react";
import { getFollowedCreators } from "../data/followStorage";
import { getMemberships } from "../data/membershipStorage";

export default function SupporterDashboard() {
  const [followedCreators] = useState<string[]>(() => getFollowedCreators());
  const [memberships] = useState(() => getMemberships());
  const activeMemberships = memberships.filter((membership) => membership.status === "Active");

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-stone-900">Supporter Dashboard</h1>
        <p className="mt-2 text-stone-600">Overview of your activity on CraftFund.</p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-8 shadow"><h2 className="text-lg font-semibold text-stone-700">Total Creators Followed</h2><p className="mt-5 text-4xl font-bold text-violet-700">{followedCreators.length}</p></div>
          <div className="rounded-2xl bg-white p-8 shadow"><h2 className="text-lg font-semibold text-stone-700">Active Memberships</h2><p className="mt-5 text-4xl font-bold text-green-700">{activeMemberships.length}</p></div>
        </div>
      </div>
    </main>
  );
}
