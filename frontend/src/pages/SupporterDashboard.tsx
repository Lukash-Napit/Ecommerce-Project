
import { useState } from "react";
import { getFollowedCreators } from "../data/followStorage";
import { getMemberships } from "../data/membershipStorage";

export default function SupporterDashboard() {
  const [followedCreators] = useState<string[]>(
    () => getFollowedCreators()
  );

  const [memberships] = useState(
    () => getMemberships()
  );

  const activeMemberships = memberships.filter(
    (membership) => membership.status === "Active"
  );

  return (
    <main className="min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-12">
      <div className="mx-auto max-w-4xl">

        <h1 className="text-3xl font-bold text-stone-900 dark:text-white">
          Supporter Dashboard
        </h1>

        <p className="mt-2 text-stone-600 dark:text-stone-300">
          Overview of your activity on CraftFund.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">

          {/* Total Creators Followed */}
          <div className="rounded-2xl bg-white dark:bg-stone-900 p-8 shadow">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-violet-100 p-3 text-violet-700">
                👥
              </div>

              <h2 className="text-lg font-semibold text-stone-700 dark:text-stone-200">
                Total Creators Followed
              </h2>
            </div>

            <p className="mt-5 text-4xl font-bold text-violet-700">
              {followedCreators.length}
            </p>
          </div>

          {/* Active Memberships */}
          <div className="rounded-2xl bg-white dark:bg-stone-900 p-8 shadow">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-green-100 p-3 text-green-700">
                👑
              </div>

              <h2 className="text-lg font-semibold text-stone-700 dark:text-stone-200">
                Active Memberships
              </h2>
            </div>

            <p className="mt-5 text-4xl font-bold text-green-700">
              {activeMemberships.length}
            </p>
          </div>

        </div>
      </div>
    </main>
  );
}
