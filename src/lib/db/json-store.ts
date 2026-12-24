import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type {
  AdminUserSummary,
  DeviceCategory,
  LinkRecord,
  ProfileAnalyticsSummary,
  UserRecord,
} from "@/types";
import { computeAnalyticsFromVisits } from "@/lib/analytics";
import {
  ConflictError,
  type CreateLinkInput,
  type CreateUserInput,
  type ImportProfileInput,
  type ImportProfileResult,
  type LinnkRepository,
  type RecordProfileVisitInput,
  type SitemapProfileEntry,
  type UpdateLinkInput,
  type UpdateProfileInput,
} from "./repository";
import { createSeedData, type SeedData } from "./seed";

interface JsonVisitRecord {
  userId: string;
  deviceHash: string;
  netHash: string;
  deviceType: DeviceCategory;
  visitDay: string;
  visitedAtMs: number;
}

type StoreSchema = SeedData & {
  visits?: JsonVisitRecord[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

let writeQueue: Promise<unknown> = Promise.resolve();

async function readStore(): Promise<StoreSchema> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoreSchema;
    if (Array.isArray(parsed.users) && Array.isArray(parsed.links)) {
      return parsed;
    }
    throw new Error("Formato inválido en data/store.json");
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;

    if (code !== "ENOENT") {
      throw err;
    }
  }

  const seed = createSeedData();
  await persistStore(seed);
  return seed;
}

async function persistStore(data: StoreSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await fs.rename(tmpPath, STORE_PATH);
      return;
    } catch (err) {
      lastError = err;
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? (err as { code?: string }).code
          : undefined;
      if (code === "EPERM" || code === "EBUSY") {
        await new Promise((resolve) => setTimeout(resolve, 30 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  await fs.unlink(tmpPath).catch(() => {});
  throw lastError;
}

function withWriteLock<T>(fn: (store: StoreSchema) => Promise<T> | T): Promise<T> {
  const run = writeQueue.then(async () => {
    const store = await readStore();
    const result = await fn(store);
    await persistStore(store);
    return result;
  });
  writeQueue = run.catch(() => {});
  return run;
}

export class JsonLinnkRepository implements LinnkRepository {
  async findUserById(id: string): Promise<UserRecord | null> {
    const store = await readStore();
    return store.users.find((u) => u.id === id) ?? null;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const store = await readStore();
    const target = email.trim().toLowerCase();
    return store.users.find((u) => u.email.toLowerCase() === target) ?? null;
  }

  async findUserByUsername(username: string): Promise<UserRecord | null> {
    const store = await readStore();
    const target = username.trim().toLowerCase();
    return store.users.find((u) => u.username.toLowerCase() === target) ?? null;
  }

  async isUsernameAvailable(
    username: string,
    excludeUserId?: string
  ): Promise<boolean> {
    const store = await readStore();
    const target = username.trim().toLowerCase();
    return !store.users.some(
      (u) => u.username.toLowerCase() === target && u.id !== excludeUserId
    );
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    return withWriteLock((store) => {
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanUsername = input.username.trim().toLowerCase();

      if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw new ConflictError("Ya existe una cuenta registrada con ese correo.");
      }
      if (store.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
        throw new ConflictError(
          `El enlace linnk.pro/${cleanUsername} ya está ocupado.`
        );
      }

      const now = new Date().toISOString();
      const user: UserRecord = {
        id: `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        email: cleanEmail,
        passwordHash: input.passwordHash,
        username: cleanUsername,
        displayName: input.displayName.trim(),
        bio: "¡Hola! Aquí encuentras todos mis enlaces importantes.",
        avatarUrl: "",
        avatarColor: "bg-zinc-950",
        backgroundImageUrl: "",
        qrImageUrl: "",
        customHtml: "",
        customHtmlPosition: "top",
        profileLayout: "minimal",
        themeId: "minimal",
        buttonStyle: "rounded",
        verified: false,
        socials: [],
        profileViews: 0,
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(user);

      // Enlace de bienvenida inicial para que su perfil no aparezca vacío
      store.links.push({
        id: `lnk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        userId: user.id,
        title: "Mi primer enlace",
        subtitle: "Edítalo o agrega nuevos desde tu panel",
        url: "https://linnk.pro",
        icon: "✨",
        featured: true,
        active: true,
        order: 0,
        clicks: 0,
        createdAt: now,
        updatedAt: now,
      });

      return user;
    });
  }

  async updateUserProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<UserRecord | null> {
    return withWriteLock((store) => {
      const idx = store.users.findIndex((u) => u.id === userId);
      if (idx === -1) return null;

      const current = store.users[idx];
      const nextUsername =
        input.username !== undefined
          ? input.username.trim().toLowerCase()
          : current.username;

      if (
        input.username !== undefined &&
        store.users.some(
          (u) => u.id !== userId && u.username.toLowerCase() === nextUsername
        )
      ) {
        throw new ConflictError(
          `El enlace linnk.pro/${nextUsername} ya está ocupado.`
        );
      }

      const updated: UserRecord = {
        ...current,
        username: nextUsername,
        displayName:
          input.displayName !== undefined
            ? input.displayName.trim()
            : current.displayName,
        bio: input.bio !== undefined ? input.bio : current.bio,
        avatarUrl:
          input.avatarUrl !== undefined ? input.avatarUrl : current.avatarUrl,
        avatarColor:
          input.avatarColor !== undefined
            ? input.avatarColor
            : current.avatarColor,
        backgroundImageUrl:
          input.backgroundImageUrl !== undefined
            ? input.backgroundImageUrl
            : (current.backgroundImageUrl ?? ""),
        qrImageUrl:
          input.qrImageUrl !== undefined
            ? input.qrImageUrl
            : (current.qrImageUrl ?? ""),
        customHtml:
          input.customHtml !== undefined
            ? input.customHtml
            : (current.customHtml ?? ""),
        customHtmlPosition:
          input.customHtmlPosition !== undefined
            ? input.customHtmlPosition
            : (current.customHtmlPosition ?? "top"),
        profileLayout:
          input.profileLayout !== undefined
            ? input.profileLayout
            : (current.profileLayout ?? "minimal"),
        themeId: input.themeId ?? current.themeId,
        buttonStyle: input.buttonStyle ?? current.buttonStyle,
        socials: input.socials !== undefined ? input.socials : current.socials,
        updatedAt: new Date().toISOString(),
      };

      store.users[idx] = updated;
      return updated;
    });
  }

  async deleteUser(userId: string): Promise<boolean> {
    return withWriteLock((store) => {
      const prevLen = store.users.length;
      store.users = store.users.filter((u) => u.id !== userId);
      if (store.users.length === prevLen) return false;
      store.links = store.links.filter((l) => l.userId !== userId);
      if (Array.isArray(store.visits)) {
        store.visits = store.visits.filter((v) => v.userId !== userId);
      }
      return true;
    });
  }

  async incrementProfileViews(userId: string): Promise<number> {
    return withWriteLock((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return 0;
      user.profileViews += 1;
      return user.profileViews;
    });
  }

  async recordUniqueProfileVisit(
    input: RecordProfileVisitInput
  ): Promise<boolean> {
    return withWriteLock((store) => {
      const user = store.users.find((u) => u.id === input.userId);
      if (!user) return false;
      if (!Array.isArray(store.visits)) {
        store.visits = [];
      }

      let effectiveDeviceHash = input.deviceHash;
      if (input.netHash) {
        const thirtyDaysAgoMs = input.visitedAtMs - 30 * 24 * 60 * 60 * 1000;
        const match = [...store.visits]
          .reverse()
          .find(
            (v) =>
              v.userId === input.userId &&
              v.netHash === input.netHash &&
              v.visitedAtMs >= thirtyDaysAgoMs
          );
        if (match) {
          effectiveDeviceHash = match.deviceHash;
        }
      }

      const alreadyToday = store.visits.some(
        (v) =>
          v.userId === input.userId &&
          v.deviceHash === effectiveDeviceHash &&
          v.visitDay === input.visitDay
      );
      if (alreadyToday) return false;

      store.visits.push({
        userId: input.userId,
        deviceHash: effectiveDeviceHash,
        netHash: input.netHash,
        deviceType: input.deviceType,
        visitDay: input.visitDay,
        visitedAtMs: input.visitedAtMs,
      });

      const uniqueDevices = new Set(
        store.visits
          .filter((v) => v.userId === input.userId)
          .map((v) => v.deviceHash)
      );
      user.profileViews = uniqueDevices.size;
      return true;
    });
  }

  async getProfileAnalytics(
    userId: string,
    timeZone?: string
  ): Promise<ProfileAnalyticsSummary> {
    const store = await readStore();
    const userVisits = (store.visits || []).filter((v) => v.userId === userId);
    const totalUnique = new Set(userVisits.map((v) => v.deviceHash)).size;
    return computeAnalyticsFromVisits(userVisits, totalUnique, timeZone);
  }

  async listLinksByUser(userId: string): Promise<LinkRecord[]> {
    const store = await readStore();
    return store.links
      .filter((l) => l.userId === userId)
      .sort((a, b) => a.order - b.order);
  }

  async findLinkById(linkId: string): Promise<LinkRecord | null> {
    const store = await readStore();
    return store.links.find((l) => l.id === linkId) ?? null;
  }

  async createLink(input: CreateLinkInput): Promise<LinkRecord> {
    return withWriteLock((store) => {
      const userLinks = store.links.filter((l) => l.userId === input.userId);
      const maxOrder = userLinks.reduce(
        (max, item) => (item.order > max ? item.order : max),
        -1
      );
      const now = new Date().toISOString();
      const link: LinkRecord = {
        id: `lnk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        userId: input.userId,
        title: input.title.trim(),
        url: input.url.trim(),
        subtitle: input.subtitle?.trim() ?? "",
        icon: input.icon?.trim() || "🔗",
        featured: Boolean(input.featured),
        active: input.active ?? true,
        order: maxOrder + 1,
        clicks: 0,
        createdAt: now,
        updatedAt: now,
      };
      store.links.push(link);
      return link;
    });
  }

  async updateLink(
    linkId: string,
    userId: string,
    input: UpdateLinkInput
  ): Promise<LinkRecord | null> {
    return withWriteLock((store) => {
      const idx = store.links.findIndex(
        (l) => l.id === linkId && l.userId === userId
      );
      if (idx === -1) return null;
      const current = store.links[idx];
      const updated: LinkRecord = {
        ...current,
        title: input.title !== undefined ? input.title.trim() : current.title,
        url: input.url !== undefined ? input.url.trim() : current.url,
        subtitle:
          input.subtitle !== undefined
            ? input.subtitle.trim()
            : current.subtitle,
        icon: input.icon !== undefined ? input.icon.trim() : current.icon,
        featured:
          input.featured !== undefined ? input.featured : current.featured,
        active: input.active !== undefined ? input.active : current.active,
        updatedAt: new Date().toISOString(),
      };
      store.links[idx] = updated;
      return updated;
    });
  }

  async deleteLink(linkId: string, userId: string): Promise<boolean> {
    return withWriteLock((store) => {
      const initialLength = store.links.length;
      store.links = store.links.filter(
        (l) => !(l.id === linkId && l.userId === userId)
      );
      if (store.links.length === initialLength) return false;

      // Re-normalizar orden de los enlaces restantes del usuario
      const remaining = store.links
        .filter((l) => l.userId === userId)
        .sort((a, b) => a.order - b.order);
      remaining.forEach((item, index) => {
        item.order = index;
      });
      return true;
    });
  }

  async reorderLinks(
    userId: string,
    orderedIds: string[]
  ): Promise<LinkRecord[]> {
    return withWriteLock((store) => {
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, index) => orderMap.set(id, index));

      const userLinks = store.links.filter((l) => l.userId === userId);
      let nextOrder = orderedIds.length;
      for (const link of userLinks) {
        const mapped = orderMap.get(link.id);
        if (mapped !== undefined) {
          link.order = mapped;
        } else {
          link.order = nextOrder++;
        }
        link.updatedAt = new Date().toISOString();
      }
      return userLinks.sort((a, b) => a.order - b.order);
    });
  }

  async incrementLinkClicks(linkId: string): Promise<LinkRecord | null> {
    return withWriteLock((store) => {
      const link = store.links.find((l) => l.id === linkId);
      if (!link) return null;
      link.clicks += 1;
      return link;
    });
  }

  async importUserProfile(
    input: ImportProfileInput
  ): Promise<ImportProfileResult> {
    return withWriteLock((store) => {
      const cleanUsername = input.username.trim().toLowerCase();
      const cleanEmail = input.email.trim().toLowerCase();
      const now = new Date().toISOString();

      const existingIdx = store.users.findIndex(
        (u) => u.username.toLowerCase() === cleanUsername
      );

      if (existingIdx !== -1) {
        const existing = store.users[existingIdx];
        if (input.mode === "create") throw new ConflictError("El enlace ya está registrado.");
        if (input.mode === "skip") {
          const existingLinks = store.links.filter(
            (l) => l.userId === existing.id
          );
          return {
            status: "skipped",
            user: existing,
            linksCount: existingLinks.length,
          };
        }

        const updated: UserRecord = {
          ...existing,
          displayName: input.displayName.trim(),
          bio: input.bio,
          avatarUrl: input.avatarUrl || existing.avatarUrl,
          avatarColor: input.avatarColor || existing.avatarColor,
          backgroundImageUrl:
            input.backgroundImageUrl || existing.backgroundImageUrl || "",
          qrImageUrl: input.qrImageUrl || existing.qrImageUrl || "",
          customHtml:
            input.customHtml !== undefined
              ? input.customHtml
              : (existing.customHtml ?? ""),
          customHtmlPosition:
            input.customHtmlPosition ?? existing.customHtmlPosition ?? "top",
          profileLayout:
            input.profileLayout ?? existing.profileLayout ?? "showcase",
          themeId: input.themeId,
          buttonStyle: input.buttonStyle,
          socials: input.socials,
          updatedAt: now,
        };
        store.users[existingIdx] = updated;

        // Reemplazar enlaces importados del usuario
        store.links = store.links.filter((l) => l.userId !== existing.id);
        const importedLinks: LinkRecord[] = input.links.map((item, idx) => ({
          id: `lnk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
          userId: existing.id,
          title: item.title.trim(),
          url: item.url.trim(),
          subtitle: item.subtitle?.trim() ?? "",
          icon: item.icon?.trim() || "🔗",
          featured: Boolean(item.featured),
          active: item.active ?? true,
          order: idx,
          clicks: 0,
          createdAt: now,
          updatedAt: now,
        }));
        store.links.push(...importedLinks);

        return {
          status: "updated",
          user: updated,
          linksCount: importedLinks.length,
        };
      }

      // Evitar colisión de correo al importar múltiples páginas del mismo autor WP
      let finalEmail = cleanEmail;
      if (store.users.some((u) => u.email.toLowerCase() === finalEmail)) {
        if (input.mode === "create") throw new ConflictError("El correo ya tiene una cuenta.");
        finalEmail = `${cleanUsername}@migrated.linnk.pro`;
      }
      if (store.users.some((u) => u.email.toLowerCase() === finalEmail)) {
        finalEmail = `${cleanUsername}.${crypto.randomBytes(2).toString("hex")}@migrated.linnk.pro`;
      }

      const user: UserRecord = {
        id: `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        email: finalEmail,
        passwordHash: input.passwordHash,
        username: cleanUsername,
        displayName: input.displayName.trim(),
        bio: input.bio,
        avatarUrl: input.avatarUrl,
        avatarColor: input.avatarColor,
        backgroundImageUrl: input.backgroundImageUrl,
        qrImageUrl: input.qrImageUrl,
        customHtml: input.customHtml ?? "",
        customHtmlPosition: input.customHtmlPosition ?? "top",
        profileLayout: input.profileLayout ?? "showcase",
        themeId: input.themeId,
        buttonStyle: input.buttonStyle,
        verified: false,
        socials: input.socials,
        profileViews: 0,
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(user);

      const importedLinks: LinkRecord[] = input.links.map((item, idx) => ({
        id: `lnk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        userId: user.id,
        title: item.title.trim(),
        url: item.url.trim(),
        subtitle: item.subtitle?.trim() ?? "",
        icon: item.icon?.trim() || "🔗",
        featured: Boolean(item.featured),
        active: item.active ?? true,
        order: idx,
        clicks: 0,
        createdAt: now,
        updatedAt: now,
      }));
      store.links.push(...importedLinks);

      return {
        status: "created",
        user,
        linksCount: importedLinks.length,
      };
    });
  }

  async listProfilesForSitemap(): Promise<SitemapProfileEntry[]> {
    const store = await readStore();
    return store.users.map((u) => ({
      username: u.username,
      updatedAt: u.updatedAt || u.createdAt,
    }));
  }

  async listAllUsersForAdmin(): Promise<AdminUserSummary[]> {
    const store = await readStore();
    const visits = store.visits || [];

    return [...store.users]
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      .map((u) => {
        const userLinks = store.links.filter((l) => l.userId === u.id);
        const totalClicks = userLinks.reduce((sum, l) => sum + l.clicks, 0);
        const uniqueDevices = new Set(
          visits.filter((v) => v.userId === u.id).map((v) => v.deviceHash)
        ).size;

        return {
          id: u.id,
          email: u.email,
          username: u.username,
          displayName: u.displayName,
          bio: u.bio,
          avatarUrl: u.avatarUrl,
          avatarColor: u.avatarColor,
          profileLayout: u.profileLayout ?? "minimal",
          themeId: u.themeId,
          verified: u.verified,
          isMigrated: u.email.toLowerCase().endsWith("@migrated.linnk.pro"),
          hasCustomHtml: Boolean((u.customHtml || "").trim()),
          hasBackgroundImage: Boolean(u.backgroundImageUrl),
          linksCount: userLinks.length,
          totalClicks,
          uniqueViews: uniqueDevices,
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        };
      });
  }
}
