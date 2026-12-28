
import { useNavigate, useParams } from "react-router-dom";
import { allCreators } from "../data/creatorDemo";
import { CreatorButton } from "../components/creator/CreatorButton";
import {
  getMemberships,
  saveMembership,
} from "../data/membershipStorage";
import { savePayment } from "../data/paymentStorage";

export default function MembershipPage() {
  const { username } = useParams();
  const navigate = useNavigate();

  const creator = allCreators.find(
    (item) => item.username === username
  );

  if (!creator) {
    return <h1>Creator not found!</h1>;
  }

  const alreadyMember = getMemberships().some(
    (membership) =>
      membership.username === creator.username &&
      membership.status === "Active"
  );

  const handleConfirm = () => {
    if (alreadyMember) {
      alert("You are already a member of this creator!");
      navigate("/my-memberships");
      return;
    }

    const currentDate = new Date().toISOString();

    // Save membership
    saveMembership({
      username: creator.username,
      creatorName: creator.name,
      creatorAvatar: creator.avatar ?? "",
      membershipTitle: creator.membershipTitle ?? "Basic Membership",
      membershipPrice: creator.membershipPrice,
      joinedAt: currentDate,
      status: "Active",
    });

    // Save payment
    savePayment({
      id: crypto.randomUUID(),
      creatorUsername: creator.username,
      creatorName: creator.name,
      amount: creator.membershipPrice,
      paymentDate: currentDate,
      status: "Successful",
    });

    alert("Membership confirmed!");
    navigate("/my-memberships");
  };

  return (
    <main className="min-h-screen bg-stone-50 dark:bg-stone-950 px-4 py-12">
      <div className="mx-auto max-w-lg rounded-2xl bg-white dark:bg-stone-900 p-8 shadow-md">

        <h1 className="text-2xl font-bold text-stone-900 dark:text-white">
          Join Membership
        </h1>

        <p className="mt-3 text-stone-600 dark:text-stone-300">
          You are about to become a member of {creator.name}.
        </p>

        <div className="mt-6 rounded-xl bg-violet-50 dark:bg-violet-950 p-5">
          <h2 className="text-xl font-semibold">
            {creator.membershipTitle}
          </h2>

          <p className="mt-3 text-3xl font-bold text-violet-800 dark:text-violet-300">
            NPR {creator.membershipPrice.toLocaleString()}
          </p>

          <p className="text-sm text-stone-500 dark:text-stone-400">
            Per month
          </p>
        </div>

        <h3 className="mt-6 font-semibold">
          Membership Benefits
        </h3>

        <ul className="mt-3 space-y-2">
          {creator.membershipBenefits?.map((benefit) => (
            <li
              key={benefit}
              className="text-sm text-stone-600 dark:text-stone-300"
            >
              ✓ {benefit}
            </li>
          ))}
        </ul>

        {alreadyMember && (
          <p className="mt-5 rounded-lg bg-green-100 p-3 text-sm text-green-700">
            You already have an active membership with this creator.
          </p>
        )}

        <CreatorButton
          className="mt-8 w-full"
          onClick={handleConfirm}
        >
          {alreadyMember ? "Already a Member" : "Confirm Membership"}
        </CreatorButton>

        <button
          onClick={() => navigate(`/creator/${creator.username}`)}
          className="mt-4 w-full text-sm text-stone-500 hover:text-violet-700"
        >
          Go Back
        </button>

      </div>
    </main>
  );
}
