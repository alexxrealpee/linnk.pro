import type {
  AdminUserSummary,
  ButtonStyle,
  CustomHtmlPosition,
  DeviceCategory,
  LinkRecord,
  ProfileAnalyticsSummary,
  ProfileLayout,
  SocialLink,
  ThemeId,
  UserRecord,
} from "@/types";

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  username: string;
  displayName: string;
}

export interface UpdateProfileInput {
  username?: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  avatarColor?: string;
  backgroundImageUrl?: string;
  qrImageUrl?: string;
  customHtml?: string;
  customHtmlPosition?: CustomHtmlPosition;
  profileLayout?: ProfileLayout;
  themeId?: ThemeId;
  buttonStyle?: ButtonStyle;
  socials?: SocialLink[];
}

export interface CreateLinkInput {
  userId: string;
  title: string;
  url: string;
  subtitle?: string;
  icon?: string;
  featured?: boolean;
  active?: boolean;
}

export interface UpdateLinkInput {
  title?: string;
  url?: string;
  subtitle?: string;
  icon?: string;
  featured?: boolean;
  active?: boolean;
}

export interface ImportProfileLinkInput {
  title: string;
  url: string;
  subtitle?: string;
  icon?: string;
  featured?: boolean;
  active?: boolean;
}

export interface ImportProfileInput {
  email: string;
  passwordHash: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarColor: string;
  backgroundImageUrl: string;
  qrImageUrl: string;
  customHtml?: string;
  customHtmlPosition?: CustomHtmlPosition;
  profileLayout?: ProfileLayout;
  themeId: ThemeId;
  buttonStyle: ButtonStyle;
  socials: SocialLink[];
  links: ImportProfileLinkInput[];
  mode: "skip" | "upsert" | "create";
}

export interface SitemapProfileEntry {
  username: string;
  updatedAt: string;
}

export interface RecordProfileVisitInput {
  userId: string;
  deviceHash: string;
  netHash: string;
  deviceType: DeviceCategory;
  visitDay: string;
  visitedAtMs: number;
}

export interface ImportProfileResult {
  status: "created" | "updated" | "skipped";
  user: UserRecord;
  linksCount: number;
}

/**
 * Interfaz desacoplada del repositorio de datos.
 * Actualmente implementada con almacenamiento local JSON (json-store.ts).
 * Cuando conectemos PostgreSQL / Supabase / Prisma, solo implementamos esta interfaz
 * y cambiamos el export en `src/lib/db/index.ts`.
 */
export interface LinnkRepository {
  findUserById(id: string): Promise<UserRecord | null>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserByUsername(username: string): Promise<UserRecord | null>;
  isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean>;
  createUser(input: CreateUserInput): Promise<UserRecord>;
  updateUserProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<UserRecord | null>;
  deleteUser(userId: string): Promise<boolean>;
  incrementProfileViews(userId: string): Promise<number>;
  recordUniqueProfileVisit(input: RecordProfileVisitInput): Promise<boolean>;
  getProfileAnalytics(
    userId: string,
    timeZone?: string
  ): Promise<ProfileAnalyticsSummary>;

  listLinksByUser(userId: string): Promise<LinkRecord[]>;
  findLinkById(linkId: string): Promise<LinkRecord | null>;
  createLink(input: CreateLinkInput): Promise<LinkRecord>;
  updateLink(
    linkId: string,
    userId: string,
    input: UpdateLinkInput
  ): Promise<LinkRecord | null>;
  deleteLink(linkId: string, userId: string): Promise<boolean>;
  reorderLinks(userId: string, orderedIds: string[]): Promise<LinkRecord[]>;
  incrementLinkClicks(linkId: string): Promise<LinkRecord | null>;
  importUserProfile(input: ImportProfileInput): Promise<ImportProfileResult>;
  listProfilesForSitemap(): Promise<SitemapProfileEntry[]>;
  listAllUsersForAdmin(): Promise<AdminUserSummary[]>;
}
