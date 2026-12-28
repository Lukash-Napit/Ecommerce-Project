import type {
  AdminCreator,
  AdminLoginResponse,
  AdminNotification,
  AdminOverview,
  AdminPost,
  AdminTransaction,
  Category,
  PlatformSettings,
  PlatformUser,
  PostModerationStatus,
  Report,
  ReportStatus,
  UserStatus,
  CreatorVerificationStatus,
} from "./types";

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";

const TOKEN_KEY = "craftfund_admin_token";
const EMAIL_KEY = "craftfund_admin_email";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getAdminEmail(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(EMAIL_KEY);
}

export function setAdminSession(token: string, email: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(EMAIL_KEY, email);
}

export function clearAdminSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(EMAIL_KEY);
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAdminToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && path !== "/admin/login") {
    clearAdminSession();
    window.location.assign("/admin/login");
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const data = (await response.json()) as {
        message?: string;
        error?: string;
      };
      message = data.message ?? data.error ?? message;
    } catch {
      // ignore non-json error body
    }

    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const adminApi = {
  login: (email: string, password: string) =>
    request<AdminLoginResponse>("/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getOverview: () => request<AdminOverview>("/admin/overview"),

  getUsers: () => request<PlatformUser[]>("/admin/users"),

  updateUserStatus: (userId: string, status: UserStatus) =>
    request<PlatformUser>(`/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getCreators: () => request<AdminCreator[]>("/admin/creators"),

  updateCreatorStatus: (
    creatorId: string,
    status: CreatorVerificationStatus
  ) =>
    request<AdminCreator>(`/admin/creators/${creatorId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getPosts: () => request<AdminPost[]>("/admin/posts"),

  updatePostStatus: (postId: string, status: PostModerationStatus) =>
    request<AdminPost>(`/admin/posts/${postId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getCategories: () => request<Category[]>("/admin/categories"),

  createCategory: (payload: { name: string; description: string }) =>
    request<Category>("/admin/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  setCategoryActive: (categoryId: string, active: boolean) =>
    request<Category>(`/admin/categories/${categoryId}`, {
      method: "PATCH",
      body: JSON.stringify({ active }),
    }),

  deleteCategory: (categoryId: string) =>
    request<void>(`/admin/categories/${categoryId}`, {
      method: "DELETE",
    }),

  getTransactions: () =>
    request<AdminTransaction[]>("/admin/transactions"),

  getReports: () => request<Report[]>("/admin/reports"),

  updateReportStatus: (reportId: string, status: ReportStatus) =>
    request<Report>(`/admin/reports/${reportId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getNotifications: () =>
    request<AdminNotification[]>("/admin/notifications"),

  sendNotification: (payload: {
    title: string;
    message: string;
    audience: AdminNotification["audience"];
  }) =>
    request<AdminNotification>("/admin/notifications", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getSettings: () => request<PlatformSettings>("/admin/settings"),

  saveSettings: (settings: PlatformSettings) =>
    request<PlatformSettings>("/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),
};