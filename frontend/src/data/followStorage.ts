
const STORAGE_KEY = "craftfund_followed_creators";

// Get all followed creator IDs
export function getFollowedCreators(): string[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

// Save followed creator IDs
export function saveFollowedCreators(ids: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}
