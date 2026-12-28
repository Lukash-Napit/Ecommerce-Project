
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  deleteMembership,
  getMemberships,
  type Membership,
} from "../data/membershipStorage";

export default function MyMembershipsPage() {
  const [memberships, setMemberships] = useState<Membership[]>(
    () => getMemberships()
  );

  const navigate = useNavigate();

  const handleDelete = (username: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this membership?"
    );

    if (!confirmed) return;

    deleteMembership(username);
    setMemberships(getMemberships());
  };

  return (
    <main className="min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-12">
      <div className="mx-auto max-w-4xl">

        <h1 className="text-3xl font-bold text-stone-900 dark:text-white">
          My Memberships
        </h1>

        <p className="mt-2 text-stone-600 dark:text-stone-300">
          Manage your creator memberships.
        </p>

        {memberships.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white dark:bg-stone-900 p-10 text-center shadow">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white">
              No Memberships Yet
            </h2>

            <p className="mt-2 text-stone-500">
              Join a creator to see your memberships here.
            </p>

            <button
              onClick={() => navigate("/explore")}
              className="mt-6 rounded-lg bg-violet-700 px-6 py-3 text-white hover:bg-violet-800"
            >
              Explore Creators
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {memberships.map((membership) => (
              <div
                key={membership.username}
                className="rounded-2xl bg-white dark:bg-stone-900 p-6 shadow"
              >
                <div className="flex items-center gap-4">
                  {membership.creatorAvatar ? (
                    <img
                      src={membership.creatorAvatar}
                      alt={membership.creatorName}
                      className="h-16 w-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-violet-100 text-violet-700">
                      {membership.creatorName.charAt(0)}
                    </div>
                  )}

                  <div>
                    <h2 className="text-lg font-bold text-stone-900 dark:text-white">
                      {membership.creatorName}
                    </h2>

                    <p className="text-sm text-stone-500">
                      {membership.membershipTitle}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-2xl font-bold text-violet-700">
                  NPR {membership.membershipPrice.toLocaleString()}
                  <span className="text-sm font-normal text-stone-500">
                    /month
                  </span>
                </p>

                <p className="mt-3 text-sm text-stone-500">
                  Joined: {new Date(membership.joinedAt).toLocaleDateString()}
                </p>

                <span
                  className={`mt-4 inline-block rounded-full px-3 py-1 text-sm ${
                    membership.status === "Active"
                      ? "bg-green-100 text-green-700"
                      : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {membership.status}
                </span>

                <button
                  onClick={() => navigate(`/creator/${membership.username}`)}
                  className="mt-5 w-full rounded-lg border border-violet-600 py-2 text-violet-700 hover:bg-violet-50"
                >
                  View Creator Profile
                </button>

                <button
                  onClick={() => handleDelete(membership.username)}
                  className="mt-3 w-full rounded-lg bg-red-600 py-2 text-white hover:bg-red-700"
                >
                  Delete Membership
                </button>
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}
