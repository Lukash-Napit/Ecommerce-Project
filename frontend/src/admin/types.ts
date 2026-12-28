export type UserRole = "SUPPORTER" | "CREATOR" | "ADMIN";
export type UserStatus = "Active" | "Suspended";

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  joinedAt: string;
}

export type CreatorVerificationStatus = "Pending" | "Verified" | "Rejected";

export interface AdminCreator {
  id: string;
  name: string;
  username: string;
  email: string;
  category: string;
  followers: number;
  status: CreatorVerificationStatus;
  joinedAt: string;
}

export type PostAccess = "Everyone" | "Basic" | "Pro" | "Premium";
export type PostModerationStatus = "Published" | "Flagged" | "Removed";

export interface AdminPost {
  id: string;
  title: string;
  creatorName: string;
  creatorUsername: string;
  category: string;
  access: PostAccess;
  status: PostModerationStatus;
  reportCount: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  creatorsCount: number;
  active: boolean;
}

export type ReportTargetType = "Post" | "User" | "Creator";
export type ReportStatus = "Open" | "Resolved" | "Dismissed";

export interface Report {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  reportedBy: string;
  status: ReportStatus;
  createdAt: string;
}

export interface PlatformSettings {
  platformFeePercent: number;
  currency: "NPR" | "USD" | "INR";
  payoutSchedule: "Weekly" | "Monthly";
  supportEmail: string;
  maintenanceMode: boolean;
}

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  audience: "All" | "Supporters" | "Creators";
  sentAt: string;
  sentBy: string;
}

export interface AdminTransaction {
  id: string;
  creatorName: string;
  creatorUsername: string;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  status: "Successful" | "Pending" | "Failed";
  date: string;
}

export interface AdminOverview {
  totalUsers: number;
  verifiedCreators: number;
  pendingCreators: number;
  activeMemberships: number;
  totalRevenue: number;
  platformRevenue: number;
  openReports: number;
  flaggedPosts: number;
  platformFeePercent: number;
  currency: string;
  monthlyRevenue: { label: string; amount: number }[];
  recentTransactions: AdminTransaction[];
  pendingCreatorList: AdminCreator[];
  openReportList: Report[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN";
}

export interface AdminLoginResponse {
  token: string;
  admin: AdminUser;
}