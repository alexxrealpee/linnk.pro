import { db } from "@/lib/db";
import type {
  DashboardProfile,
  LinkRecord,
  ProfileAnalyticsSummary,
  PublicProfile,
  UserRecord,
} from "@/types";

export function toPublicProfile(
  user: UserRecord,
  links: LinkRecord[]
): PublicProfile {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    avatarColor: user.avatarColor,
    backgroundImageUrl: user.backgroundImageUrl ?? "",
    qrImageUrl: user.qrImageUrl ?? "",
    customHtml: user.customHtml ?? "",
    customHtmlPosition: user.customHtmlPosition ?? "top",
    profileLayout: user.profileLayout ?? "minimal",
    themeId: user.themeId,
    buttonStyle: user.buttonStyle,
    verified: user.verified,
    socials: user.socials,
    profileViews: user.profileViews,
    links: links.filter((l) => l.active),
  };
}

export function toDashboardProfile(
  user: UserRecord,
  links: LinkRecord[],
  analytics?: ProfileAnalyticsSummary
): DashboardProfile {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    avatarColor: user.avatarColor,
    backgroundImageUrl: user.backgroundImageUrl ?? "",
    qrImageUrl: user.qrImageUrl ?? "",
    customHtml: user.customHtml ?? "",
    customHtmlPosition: user.customHtmlPosition ?? "top",
    profileLayout: user.profileLayout ?? "minimal",
    themeId: user.themeId,
    buttonStyle: user.buttonStyle,
    verified: user.verified,
    socials: user.socials,
    profileViews: analytics ? analytics.totalUniqueDevices : user.profileViews,
    createdAt: user.createdAt,
    links,
    analytics,
  };
}

export async function getDashboardProfileByUserId(
  userId: string
): Promise<DashboardProfile | null> {
  const user = await db.findUserById(userId);
  if (!user) return null;
  const [links, analytics] = await Promise.all([
    db.listLinksByUser(user.id),
    db.getProfileAnalytics(user.id, "America/Bogota"),
  ]);
  return toDashboardProfile(user, links, analytics);
}

export async function getPublicProfileByUsername(
  username: string
): Promise<PublicProfile | null> {
  const user = await db.findUserByUsername(username);
  if (!user) return null;
  const links = await db.listLinksByUser(user.id);
  return toPublicProfile(user, links);
}
