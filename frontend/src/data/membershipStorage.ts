
export interface Membership {
  username: string;
  creatorName: string;
  creatorAvatar: string;
  membershipTitle: string;
  membershipPrice: number;
  joinedAt: string;
  status: "Active" | "Cancelled";
}

const STORAGE_KEY = "craftfund_memberships";

// Get all memberships
export function getMemberships(): Membership[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

// Save a new membership
export function saveMembership(membership: Membership) {
  const memberships = getMemberships();

  // Prevent duplicate memberships
  const existing = memberships.find(
    (item) => item.username === membership.username
  );

  if (existing) {
    existing.status = "Active";
    existing.membershipTitle = membership.membershipTitle;
    existing.membershipPrice = membership.membershipPrice;
  } else {
    memberships.push(membership);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(memberships));
}
export function cancelMembership(username: string) {
  const memberships = getMemberships();

  const updatedMemberships = memberships.map((membership) =>
    membership.username === username
      ? { ...membership, status: "Cancelled" as const }
      : membership
  );

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedMemberships)
  );
}

export function deleteMembership(username: string) {
  const memberships = getMemberships();

  const updatedMemberships = memberships.filter(
    (membership) => membership.username !== username
  );

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedMemberships)
  );
}
