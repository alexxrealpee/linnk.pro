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
}
