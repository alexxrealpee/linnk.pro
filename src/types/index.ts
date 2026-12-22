export type ThemeId =
  | "minimal"
  | "obsidian"
  | "aurora"
  | "sunset"
  | "forest"
  | "midnight"
  | "paper"
  | "ocean";

export type ButtonStyle = "pill" | "rounded" | "sharp" | "outline" | "shadow";

export type CustomHtmlPosition = "top" | "bottom" | "full";

export type ProfileLayout = "minimal" | "showcase";

export type SocialPlatform =
  | "instagram"
  | "twitter"
  | "tiktok"
  | "youtube"
  | "linkedin"
  | "github"
  | "whatsapp"
  | "email"
  | "website";

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface LinkRecord {
  id: string;
  userId: string;
  title: string;
  url: string;
  subtitle: string;
  icon: string;
  featured: boolean;
  active: boolean;
  order: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarColor: string;
  backgroundImageUrl: string;
  qrImageUrl: string;
  customHtml: string;
  customHtmlPosition: CustomHtmlPosition;
  profileLayout: ProfileLayout;
  themeId: ThemeId;
  buttonStyle: ButtonStyle;
  verified: boolean;
  socials: SocialLink[];
  profileViews: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarColor: string;
  backgroundImageUrl: string;
  qrImageUrl: string;
  customHtml: string;
  customHtmlPosition: CustomHtmlPosition;
  profileLayout: ProfileLayout;
  themeId: ThemeId;
  buttonStyle: ButtonStyle;
  verified: boolean;
  socials: SocialLink[];
  profileViews: number;
  links: LinkRecord[];
}

export interface DashboardProfile extends PublicProfile {
  email: string;
  createdAt: string;
  analytics?: ProfileAnalyticsSummary;
}

export type DeviceCategory = "mobile" | "tablet" | "desktop";

export type AnalyticsPeriod = "today" | "7d" | "30d" | "1y";

export interface AnalyticsBucket {
  label: string;
  views: number;
}

export interface DeviceBreakdown {
  mobile: number;
  desktop: number;
  tablet: number;
}

export interface PeriodAnalytics {
  uniqueViews: number;
  devices: DeviceBreakdown;
  buckets: AnalyticsBucket[];
}

export interface ProfileAnalyticsSummary {
  totalUniqueDevices: number;
  periods: Record<AnalyticsPeriod, PeriodAnalytics>;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarColor: string;
  profileLayout: ProfileLayout;
  themeId: ThemeId;
  verified: boolean;
  isMigrated: boolean;
  hasCustomHtml: boolean;
  hasBackgroundImage: boolean;
  linksCount: number;
  totalClicks: number;
  uniqueViews: number;
  createdAt: string;
  updatedAt: string;
}
