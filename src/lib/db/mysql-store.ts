import crypto from "crypto";
import mysql, {
  type Pool,
  type PoolOptions,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";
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
import { createSeedData } from "./seed";

interface UserRow extends RowDataPacket {
  id: string;
  email: string;
  password_hash: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  avatar_color: string;
  background_image_url: string | null;
  qr_image_url: string | null;
  custom_html: string | null;
  custom_html_position: string | null;
  profile_layout: string | null;
  theme_id: ThemeId;
  button_style: ButtonStyle;
  verified: number;
  socials_json: string;
  profile_views: number;
  created_at: string;
  updated_at: string;
}

interface LinkRow extends RowDataPacket {
  id: string;
  user_id: string;
  title: string;
  url: string;
  subtitle: string;
  icon: string;
  featured: number;
  active: number;
  sort_order: number;
  clicks: number;
  created_at: string;
  updated_at: string;
}

interface CountRow extends RowDataPacket {
  count: number;
}

interface MaxOrderRow extends RowDataPacket {
  max_order: number | null;
}

interface ViewsRow extends RowDataPacket {
  profile_views: number;
}

interface ColumnNameRow extends RowDataPacket {
  col_name: string;
}

interface SitemapRow extends RowDataPacket {
  username: string;
  updated_at: string;
}

interface VisitRow extends RowDataPacket {
  device_hash: string;
  device_type: string;
  visited_at_ms: number | string;
}

interface AdminUserRow extends RowDataPacket {
  id: string;
  email: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  avatar_color: string;
  profile_layout: string | null;
  theme_id: ThemeId;
  verified: number;
  profile_views: number;
  created_at: string;
  updated_at: string;
  has_custom_html: number;
  has_bg_image: number;
  links_count: number;
  total_clicks: number;
  unique_devices: number;
}

const globalForMysql = globalThis as typeof globalThis & {
  __linnkMysqlPool?: Pool;
  __linnkMysqlInit?: Promise<void>;
};

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseMysqlConfig(): PoolOptions {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) {
    return {
      host: process.env.MYSQL_HOST || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      charset: "utf8mb4",
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      enableKeepAlive: true,
    };
  }

  // Parseo manual usando el último '@' para soportar contraseñas con '?' o '#' sin codificar
  const withoutScheme = raw.replace(/^mysql2?:\/\//i, "");
  const atIdx = withoutScheme.lastIndexOf("@");
  if (atIdx === -1) {
    throw new Error("DATABASE_URL de MySQL inválida (falta '@').");
  }

  const authPart = withoutScheme.slice(0, atIdx);
  const hostAndPath = withoutScheme.slice(atIdx + 1);

  const colonIdx = authPart.indexOf(":");
  const user =
    colonIdx === -1
      ? safeDecode(authPart)
      : safeDecode(authPart.slice(0, colonIdx));
  const password =
    colonIdx === -1 ? "" : safeDecode(authPart.slice(colonIdx + 1));

  const queryIdx = hostAndPath.indexOf("?");
  const hostPathOnly =
    queryIdx === -1 ? hostAndPath : hostAndPath.slice(0, queryIdx);
  const queryString = queryIdx === -1 ? "" : hostAndPath.slice(queryIdx + 1);

  const slashIdx = hostPathOnly.indexOf("/");
  const hostPort =
    slashIdx === -1 ? hostPathOnly : hostPathOnly.slice(0, slashIdx);
  const database =
    slashIdx === -1 ? "" : safeDecode(hostPathOnly.slice(slashIdx + 1));

  let host = hostPort;
  let port = 3306;
  if (hostPort.startsWith("[")) {
    const closeBracket = hostPort.indexOf("]");
    if (closeBracket !== -1) {
      host = hostPort.slice(1, closeBracket);
      const rest = hostPort.slice(closeBracket + 1);
      if (rest.startsWith(":")) {
        const parsedPort = Number(rest.slice(1));
        if (!Number.isNaN(parsedPort) && parsedPort > 0) port = parsedPort;
      }
    }
  } else {
    const portColon = hostPort.lastIndexOf(":");
    if (portColon !== -1) {
      host = hostPort.slice(0, portColon);
      const parsedPort = Number(hostPort.slice(portColon + 1));
      if (!Number.isNaN(parsedPort) && parsedPort > 0) port = parsedPort;
    }
  }

  const params = new URLSearchParams(queryString);
  const sslParam = (
    params.get("ssl") ||
    params.get("ssl-mode") ||
    params.get("sslmode") ||
    ""
  ).toLowerCase();
  const useSsl =
    sslParam === "true" ||
    sslParam === "1" ||
    sslParam === "required" ||
    sslParam === "require";

  return {
    host,
    port,
    user,
    password,
    database,
    charset: "utf8mb4",
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    enableKeepAlive: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

function getPool(): Pool {
  if (!globalForMysql.__linnkMysqlPool) {
    globalForMysql.__linnkMysqlPool = mysql.createPool(parseMysqlConfig());
  }
  return globalForMysql.__linnkMysqlPool;
}

function parseSocials(raw: string): SocialLink[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SocialLink[]) : [];
  } catch {
    return [];
  }
}

function mapUserRow(row: UserRow): UserRecord {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    username: row.username,
    displayName: row.display_name,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    avatarColor: row.avatar_color,
    backgroundImageUrl: row.background_image_url ?? "",
    qrImageUrl: row.qr_image_url ?? "",
    customHtml: row.custom_html ?? "",
    customHtmlPosition:
      row.custom_html_position === "bottom" ||
      row.custom_html_position === "full"
        ? (row.custom_html_position as CustomHtmlPosition)
        : "top",
    profileLayout:
      row.profile_layout === "showcase"
        ? ("showcase" as ProfileLayout)
        : "minimal",
    themeId: row.theme_id,
    buttonStyle: row.button_style,
    verified: Boolean(row.verified),
    socials: parseSocials(row.socials_json),
    profileViews: Number(row.profile_views) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLinkRow(row: LinkRow): LinkRecord {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    url: row.url,
    subtitle: row.subtitle,
    icon: row.icon,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    order: Number(row.sort_order) || 0,
    clicks: Number(row.clicks) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getDuplicateEntryMessage(err: unknown): string | null {
  if (typeof err === "object" && err !== null) {
    const e = err as {
      code?: string;
      errno?: number;
      sqlMessage?: string;
      message?: string;
    };
    if (e.code === "ER_DUP_ENTRY" || e.errno === 1062) {
      return e.sqlMessage || e.message || "";
    }
  }
  return null;
}

async function initializeSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      email VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      username VARCHAR(64) NOT NULL,
      display_name VARCHAR(120) NOT NULL,
      bio TEXT NOT NULL,
      avatar_url MEDIUMTEXT NOT NULL,
      avatar_color VARCHAR(64) NOT NULL,
      background_image_url MEDIUMTEXT NULL,
      qr_image_url MEDIUMTEXT NULL,
      custom_html MEDIUMTEXT NULL,
      custom_html_position VARCHAR(16) NULL,
      profile_layout VARCHAR(24) NULL,
      theme_id VARCHAR(32) NOT NULL DEFAULT 'minimal',
      button_style VARCHAR(32) NOT NULL DEFAULT 'rounded',
      verified TINYINT(1) NOT NULL DEFAULT 0,
      socials_json TEXT NOT NULL,
      profile_views INT UNSIGNED NOT NULL DEFAULT 0,
      created_at VARCHAR(40) NOT NULL,
      updated_at VARCHAR(40) NOT NULL,
      UNIQUE KEY uq_users_email (email),
      UNIQUE KEY uq_users_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Migración segura de columnas nuevas en instalaciones existentes de MySQL/MariaDB
  const [colRows] = await pool.query<ColumnNameRow[]>(
    `SELECT COLUMN_NAME AS col_name FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'`
  );
  const existingCols = new Set(
    colRows
      .map((c) => String(c.col_name || "").toLowerCase())
      .filter(Boolean)
  );
  const addColumnIfMissing = async (colName: string, definition: string) => {
    if (existingCols.has(colName)) return;
    try {
      await pool.query(`ALTER TABLE users ADD COLUMN ${colName} ${definition}`);
    } catch (err) {
      const e = err as { code?: string; errno?: number };
      if (e.code !== "ER_DUP_FIELDNAME" && e.errno !== 1060) {
        throw err;
      }
    }
  };
  await addColumnIfMissing("background_image_url", "MEDIUMTEXT NULL");
  await addColumnIfMissing("qr_image_url", "MEDIUMTEXT NULL");
  await addColumnIfMissing("custom_html", "MEDIUMTEXT NULL");
  await addColumnIfMissing("custom_html_position", "VARCHAR(16) NULL");
  await addColumnIfMissing("profile_layout", "VARCHAR(24) NULL");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      title VARCHAR(160) NOT NULL,
      url VARCHAR(1024) NOT NULL,
      subtitle VARCHAR(255) NOT NULL DEFAULT '',
      icon VARCHAR(32) NOT NULL DEFAULT '🔗',
      featured TINYINT(1) NOT NULL DEFAULT 0,
      active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      clicks INT UNSIGNED NOT NULL DEFAULT 0,
      created_at VARCHAR(40) NOT NULL,
      updated_at VARCHAR(40) NOT NULL,
      KEY idx_links_user_order (user_id, sort_order),
      CONSTRAINT fk_links_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS profile_visits (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      device_hash VARCHAR(64) NOT NULL,
      net_hash VARCHAR(64) NOT NULL DEFAULT '',
      device_type VARCHAR(16) NOT NULL DEFAULT 'mobile',
      visit_day VARCHAR(10) NOT NULL,
      visited_at_ms BIGINT NOT NULL,
      UNIQUE KEY uq_visit_user_device_day (user_id, device_hash, visit_day),
      KEY idx_visit_user_time (user_id, visited_at_ms),
      KEY idx_visit_user_net_day (user_id, net_hash, visit_day),
      CONSTRAINT fk_visits_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(120) NOT NULL PRIMARY KEY,
      applied_at VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Migración única para liberar el perfil antiguo migrado `alexrealpe` y permitir recrearlo limpio
  const releaseMigrationId = "20261222_release_legacy_alexrealpe";
  const [migRows] = await pool.execute<CountRow[]>(
    "SELECT COUNT(*) AS count FROM schema_migrations WHERE id = ?",
    [releaseMigrationId]
  );
  if (Number(migRows[0]?.count ?? 0) === 0) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [legacyRows] = await conn.execute<RowDataPacket[]>(
        "SELECT id FROM users WHERE username = ?",
        ["alexrealpe"]
      );
      for (const row of legacyRows) {
        await conn.execute("DELETE FROM links WHERE user_id = ?", [row.id]);
        await conn.execute("DELETE FROM users WHERE id = ?", [row.id]);
      }
      await conn.execute(
        "INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)",
        [releaseMigrationId, new Date().toISOString()]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // Migración única para activar el diseño de referencia ('showcase') en todos los perfiles migrados anteriormente
  const showcaseMigrationId = "20261222_migrated_profiles_showcase_layout";
  const [showcaseMigRows] = await pool.execute<CountRow[]>(
    "SELECT COUNT(*) AS count FROM schema_migrations WHERE id = ?",
    [showcaseMigrationId]
  );
  if (Number(showcaseMigRows[0]?.count ?? 0) === 0) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `UPDATE users
         SET profile_layout = 'showcase'
         WHERE id <> 'usr_demo_linnkpro'
           AND (profile_layout IS NULL OR profile_layout = '')`
      );
      await conn.execute(
        "INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)",
        [showcaseMigrationId, new Date().toISOString()]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // Migración única para eliminar únicamente el perfil `ryyco` dejando intactos todos los demás perfiles
  const releaseRyycoMigrationId = "20261222_release_legacy_ryyco";
  const [ryycoMigRows] = await pool.execute<CountRow[]>(
    "SELECT COUNT(*) AS count FROM schema_migrations WHERE id = ?",
    [releaseRyycoMigrationId]
  );
  if (Number(ryycoMigRows[0]?.count ?? 0) === 0) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [ryycoRows] = await conn.execute<RowDataPacket[]>(
        "SELECT id FROM users WHERE LOWER(username) = ?",
        ["ryyco"]
      );
      for (const row of ryycoRows) {
        await conn.execute("DELETE FROM links WHERE user_id = ?", [row.id]);
        await conn.execute("DELETE FROM users WHERE id = ?", [row.id]);
      }
      await conn.execute(
        "INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)",
        [releaseRyycoMigrationId, new Date().toISOString()]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // Migración única para asegurar que alexxrealpee@gmail.com pertenezca a `alexrealpe`
  // en caso de que la primera página migrada de WordPress haya tomado ese correo de autor
  const adminEmailMigrationId = "20261222_assign_admin_email_to_alexrealpe";
  const [adminMigRows] = await pool.execute<CountRow[]>(
    "SELECT COUNT(*) AS count FROM schema_migrations WHERE id = ?",
    [adminEmailMigrationId]
  );
  if (Number(adminMigRows[0]?.count ?? 0) === 0) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [alexProfileRows] = await conn.execute<RowDataPacket[]>(
        "SELECT id, email FROM users WHERE LOWER(username) = 'alexrealpe' LIMIT 1"
      );
      if (alexProfileRows[0]) {
        const alexId = String(alexProfileRows[0].id);
        const currentEmail = String(alexProfileRows[0].email || "").toLowerCase();
        if (currentEmail !== "alexxrealpee@gmail.com") {
          const [holders] = await conn.execute<RowDataPacket[]>(
            "SELECT id, username FROM users WHERE LOWER(email) = 'alexxrealpee@gmail.com' AND id <> ?",
            [alexId]
          );
          for (const holder of holders) {
            const holderSlug = String(holder.username || "wp").toLowerCase();
            const replacementEmail = `${holderSlug}.${crypto.randomBytes(2).toString("hex")}@migrated.linnk.pro`;
            await conn.execute("UPDATE users SET email = ? WHERE id = ?", [
              replacementEmail,
              holder.id,
            ]);
          }
          await conn.execute("UPDATE users SET email = ? WHERE id = ?", [
            "alexxrealpee@gmail.com",
            alexId,
          ]);
        }
      }
      await conn.execute(
        "INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)",
        [adminEmailMigrationId, new Date().toISOString()]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  const [countRows] = await pool.query<CountRow[]>(
    "SELECT COUNT(*) AS count FROM users"
  );
  const existingUsers = Number(countRows[0]?.count ?? 0);

  if (existingUsers === 0) {
    const seed = createSeedData();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      for (const user of seed.users) {
        await conn.execute(
          `INSERT IGNORE INTO users (
            id, email, password_hash, username, display_name, bio,
            avatar_url, avatar_color, theme_id, button_style, verified,
            socials_json, profile_views, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            user.id,
            user.email,
            user.passwordHash,
            user.username,
            user.displayName,
            user.bio,
            user.avatarUrl,
            user.avatarColor,
            user.themeId,
            user.buttonStyle,
            user.verified ? 1 : 0,
            JSON.stringify(user.socials),
            user.profileViews,
            user.createdAt,
            user.updatedAt,
          ]
        );
      }

      for (const link of seed.links) {
        await conn.execute(
          `INSERT IGNORE INTO links (
            id, user_id, title, url, subtitle, icon, featured, active,
            sort_order, clicks, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            link.id,
            link.userId,
            link.title,
            link.url,
            link.subtitle,
            link.icon,
            link.featured ? 1 : 0,
            link.active ? 1 : 0,
            link.order,
            link.clicks,
            link.createdAt,
            link.updatedAt,
          ]
        );
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
}

export async function ensureReady(): Promise<Pool> {
  const pool = getPool();
  if (!globalForMysql.__linnkMysqlInit) {
    globalForMysql.__linnkMysqlInit = initializeSchema(pool).catch((err) => {
      globalForMysql.__linnkMysqlInit = undefined;
      throw err;
    });
  }
  await globalForMysql.__linnkMysqlInit;
  return pool;
}

export class MysqlLinnkRepository implements LinnkRepository {
  async findUserById(id: string): Promise<UserRecord | null> {
    const pool = await ensureReady();
    const [rows] = await pool.execute<UserRow[]>(
      "SELECT * FROM users WHERE id = ? LIMIT 1",
      [id]
    );
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const pool = await ensureReady();
    const target = email.trim().toLowerCase();
    const [rows] = await pool.execute<UserRow[]>(
      "SELECT * FROM users WHERE email = ? LIMIT 1",
      [target]
    );
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async findUserByUsername(username: string): Promise<UserRecord | null> {
    const pool = await ensureReady();
    const target = username.trim().toLowerCase();
    const [rows] = await pool.execute<UserRow[]>(
      "SELECT * FROM users WHERE username = ? LIMIT 1",
      [target]
    );
    return rows[0] ? mapUserRow(rows[0]) : null;
  }

  async isUsernameAvailable(
    username: string,
    excludeUserId?: string
  ): Promise<boolean> {
    const pool = await ensureReady();
    const target = username.trim().toLowerCase();
    if (excludeUserId) {
      const [rows] = await pool.execute<CountRow[]>(
        "SELECT COUNT(*) AS count FROM users WHERE username = ? AND id <> ?",
        [target, excludeUserId]
      );
      return Number(rows[0]?.count ?? 0) === 0;
    }
    const [rows] = await pool.execute<CountRow[]>(
      "SELECT COUNT(*) AS count FROM users WHERE username = ?",
      [target]
    );
    return Number(rows[0]?.count ?? 0) === 0;
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const pool = await ensureReady();
    const now = new Date().toISOString();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanUsername = input.username.trim().toLowerCase();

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

    const welcomeLink: LinkRecord = {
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
    };

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.execute(
        `INSERT INTO users (
          id, email, password_hash, username, display_name, bio,
          avatar_url, avatar_color, theme_id, button_style, verified,
          socials_json, profile_views, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          user.email,
          user.passwordHash,
          user.username,
          user.displayName,
          user.bio,
          user.avatarUrl,
          user.avatarColor,
          user.themeId,
          user.buttonStyle,
          0,
          JSON.stringify(user.socials),
          0,
          user.createdAt,
          user.updatedAt,
        ]
      );

      await conn.execute(
        `INSERT INTO links (
          id, user_id, title, url, subtitle, icon, featured, active,
          sort_order, clicks, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          welcomeLink.id,
          welcomeLink.userId,
          welcomeLink.title,
          welcomeLink.url,
          welcomeLink.subtitle,
          welcomeLink.icon,
          1,
          1,
          welcomeLink.order,
          0,
          welcomeLink.createdAt,
          welcomeLink.updatedAt,
        ]
      );

      await conn.commit();
      return user;
    } catch (err) {
      await conn.rollback();
      const dupMsg = getDuplicateEntryMessage(err);
      if (dupMsg !== null) {
        if (dupMsg.includes("uq_users_email") || dupMsg.includes("email")) {
          throw new ConflictError(
            "Ya existe una cuenta registrada con ese correo."
          );
        }
        throw new ConflictError(
          `El enlace linnk.pro/${cleanUsername} ya está ocupado.`
        );
      }
      throw err;
    } finally {
      conn.release();
    }
  }

  async updateUserProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<UserRecord | null> {
    const pool = await ensureReady();
    const current = await this.findUserById(userId);
    if (!current) return null;

    const nextUsername =
      input.username !== undefined
        ? input.username.trim().toLowerCase()
        : current.username;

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
          : current.backgroundImageUrl,
      qrImageUrl:
        input.qrImageUrl !== undefined ? input.qrImageUrl : current.qrImageUrl,
      customHtml:
        input.customHtml !== undefined ? input.customHtml : current.customHtml,
      customHtmlPosition:
        input.customHtmlPosition !== undefined
          ? input.customHtmlPosition
          : current.customHtmlPosition,
      profileLayout:
        input.profileLayout !== undefined
          ? input.profileLayout
          : current.profileLayout,
      themeId: input.themeId ?? current.themeId,
      buttonStyle: input.buttonStyle ?? current.buttonStyle,
      socials: input.socials !== undefined ? input.socials : current.socials,
      updatedAt: new Date().toISOString(),
    };

    try {
      await pool.execute(
        `UPDATE users SET
          username = ?,
          display_name = ?,
          bio = ?,
          avatar_url = ?,
          avatar_color = ?,
          background_image_url = ?,
          qr_image_url = ?,
          custom_html = ?,
          custom_html_position = ?,
          profile_layout = ?,
          theme_id = ?,
          button_style = ?,
          socials_json = ?,
          updated_at = ?
        WHERE id = ?`,
        [
          updated.username,
          updated.displayName,
          updated.bio,
          updated.avatarUrl,
          updated.avatarColor,
          updated.backgroundImageUrl,
          updated.qrImageUrl,
          updated.customHtml,
          updated.customHtmlPosition,
          updated.profileLayout,
          updated.themeId,
          updated.buttonStyle,
          JSON.stringify(updated.socials),
          updated.updatedAt,
          userId,
        ]
      );
    } catch (err) {
      const dupMsg = getDuplicateEntryMessage(err);
      if (dupMsg !== null) {
        throw new ConflictError(
          `El enlace linnk.pro/${nextUsername} ya está ocupado.`
        );
      }
      throw err;
    }

    return updated;
  }

  async deleteUser(userId: string): Promise<boolean> {
    const pool = await ensureReady();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute("DELETE FROM profile_visits WHERE user_id = ?", [
        userId,
      ]);
      await conn.execute("DELETE FROM links WHERE user_id = ?", [userId]);
      const [result] = await conn.execute<ResultSetHeader>(
        "DELETE FROM users WHERE id = ?",
        [userId]
      );
      await conn.commit();
      return result.affectedRows > 0;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async incrementProfileViews(userId: string): Promise<number> {
    const pool = await ensureReady();
    await pool.execute(
      "UPDATE users SET profile_views = profile_views + 1 WHERE id = ?",
      [userId]
    );
    const [rows] = await pool.execute<ViewsRow[]>(
      "SELECT profile_views FROM users WHERE id = ? LIMIT 1",
      [userId]
    );
    return Number(rows[0]?.profile_views ?? 0);
  }

  async recordUniqueProfileVisit(
    input: RecordProfileVisitInput
  ): Promise<boolean> {
    const pool = await ensureReady();

    // Si el dispositivo abrió en un WebView efímero (Instagram/TikTok) pero ya existe una
    // huella estable de red+dispositivo reciente para este perfil, unificar el device_hash
    let effectiveDeviceHash = input.deviceHash;
    if (input.netHash) {
      const thirtyDaysAgoMs = input.visitedAtMs - 30 * 24 * 60 * 60 * 1000;
      const [existingNetRows] = await pool.execute<VisitRow[]>(
        `SELECT device_hash, device_type, visited_at_ms
         FROM profile_visits
         WHERE user_id = ? AND net_hash = ? AND visited_at_ms >= ?
         ORDER BY visited_at_ms DESC
         LIMIT 1`,
        [input.userId, input.netHash, thirtyDaysAgoMs]
      );
      if (existingNetRows[0]?.device_hash) {
        effectiveDeviceHash = existingNetRows[0].device_hash;
      }
    }

    try {
      const [insertRes] = await pool.execute<ResultSetHeader>(
        `INSERT IGNORE INTO profile_visits (
          user_id, device_hash, net_hash, device_type, visit_day, visited_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          input.userId,
          effectiveDeviceHash,
          input.netHash,
          input.deviceType,
          input.visitDay,
          input.visitedAtMs,
        ]
      );

      if (insertRes.affectedRows > 0) {
        await pool.execute(
          `UPDATE users
           SET profile_views = (
             SELECT COUNT(DISTINCT device_hash) FROM profile_visits WHERE user_id = ?
           )
           WHERE id = ?`,
          [input.userId, input.userId]
        );
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async getProfileAnalytics(
    userId: string,
    timeZone?: string
  ): Promise<ProfileAnalyticsSummary> {
    const pool = await ensureReady();
    const cutoffMs = Date.now() - 370 * 24 * 60 * 60 * 1000;

    const [visitRows] = await pool.execute<VisitRow[]>(
      `SELECT device_hash, device_type, visited_at_ms
       FROM profile_visits
       WHERE user_id = ? AND visited_at_ms >= ?
       ORDER BY visited_at_ms ASC`,
      [userId, cutoffMs]
    );

    const [totalRows] = await pool.execute<CountRow[]>(
      `SELECT COUNT(DISTINCT device_hash) AS count
       FROM profile_visits
       WHERE user_id = ?`,
      [userId]
    );

    const normalized = visitRows.map((r) => ({
      deviceHash: r.device_hash,
      deviceType: (r.device_type === "desktop" || r.device_type === "tablet"
        ? r.device_type
        : "mobile") as DeviceCategory,
      visitedAtMs: Number(r.visited_at_ms) || 0,
    }));

    return computeAnalyticsFromVisits(
      normalized,
      Number(totalRows[0]?.count ?? 0),
      timeZone
    );
  }

  async listLinksByUser(userId: string): Promise<LinkRecord[]> {
    const pool = await ensureReady();
    const [rows] = await pool.execute<LinkRow[]>(
      "SELECT * FROM links WHERE user_id = ? ORDER BY sort_order ASC, created_at ASC",
      [userId]
    );
    return rows.map(mapLinkRow);
  }

  async findLinkById(linkId: string): Promise<LinkRecord | null> {
    const pool = await ensureReady();
    const [rows] = await pool.execute<LinkRow[]>(
      "SELECT * FROM links WHERE id = ? LIMIT 1",
      [linkId]
    );
    return rows[0] ? mapLinkRow(rows[0]) : null;
  }

  async createLink(input: CreateLinkInput): Promise<LinkRecord> {
    const pool = await ensureReady();
    const [maxRows] = await pool.execute<MaxOrderRow[]>(
      "SELECT MAX(sort_order) AS max_order FROM links WHERE user_id = ?",
      [input.userId]
    );
    const maxOrder =
      maxRows[0]?.max_order !== null && maxRows[0]?.max_order !== undefined
        ? Number(maxRows[0].max_order)
        : -1;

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

    await pool.execute(
      `INSERT INTO links (
        id, user_id, title, url, subtitle, icon, featured, active,
        sort_order, clicks, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        link.id,
        link.userId,
        link.title,
        link.url,
        link.subtitle,
        link.icon,
        link.featured ? 1 : 0,
        link.active ? 1 : 0,
        link.order,
        link.clicks,
        link.createdAt,
        link.updatedAt,
      ]
    );

    return link;
  }

  async updateLink(
    linkId: string,
    userId: string,
    input: UpdateLinkInput
  ): Promise<LinkRecord | null> {
    const pool = await ensureReady();
    const [rows] = await pool.execute<LinkRow[]>(
      "SELECT * FROM links WHERE id = ? AND user_id = ? LIMIT 1",
      [linkId, userId]
    );
    if (!rows[0]) return null;

    const current = mapLinkRow(rows[0]);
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

    await pool.execute(
      `UPDATE links SET
        title = ?,
        url = ?,
        subtitle = ?,
        icon = ?,
        featured = ?,
        active = ?,
        updated_at = ?
      WHERE id = ? AND user_id = ?`,
      [
        updated.title,
        updated.url,
        updated.subtitle,
        updated.icon,
        updated.featured ? 1 : 0,
        updated.active ? 1 : 0,
        updated.updatedAt,
        linkId,
        userId,
      ]
    );

    return updated;
  }

  async deleteLink(linkId: string, userId: string): Promise<boolean> {
    const pool = await ensureReady();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [result] = await conn.execute<ResultSetHeader>(
        "DELETE FROM links WHERE id = ? AND user_id = ?",
        [linkId, userId]
      );
      if (result.affectedRows === 0) {
        await conn.rollback();
        return false;
      }

      const [remaining] = await conn.execute<LinkRow[]>(
        "SELECT id FROM links WHERE user_id = ? ORDER BY sort_order ASC, created_at ASC",
        [userId]
      );

      for (let i = 0; i < remaining.length; i++) {
        await conn.execute(
          "UPDATE links SET sort_order = ? WHERE id = ? AND user_id = ?",
          [i, remaining[i].id, userId]
        );
      }

      await conn.commit();
      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async reorderLinks(
    userId: string,
    orderedIds: string[]
  ): Promise<LinkRecord[]> {
    const pool = await ensureReady();
    const conn = await pool.getConnection();
    const now = new Date().toISOString();

    try {
      await conn.beginTransaction();

      const [existingRows] = await conn.execute<LinkRow[]>(
        "SELECT * FROM links WHERE user_id = ? ORDER BY sort_order ASC, created_at ASC",
        [userId]
      );

      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, index) => orderMap.set(id, index));

      let nextOrder = orderedIds.length;
      for (const row of existingRows) {
        const mapped = orderMap.get(row.id);
        const targetOrder = mapped !== undefined ? mapped : nextOrder++;
        await conn.execute(
          "UPDATE links SET sort_order = ?, updated_at = ? WHERE id = ? AND user_id = ?",
          [targetOrder, now, row.id, userId]
        );
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return this.listLinksByUser(userId);
  }

  async incrementLinkClicks(linkId: string): Promise<LinkRecord | null> {
    const pool = await ensureReady();
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE links SET clicks = clicks + 1 WHERE id = ?",
      [linkId]
    );
    if (result.affectedRows === 0) return null;
    return this.findLinkById(linkId);
  }

  async importUserProfile(
    input: ImportProfileInput
  ): Promise<ImportProfileResult> {
    const pool = await ensureReady();
    const cleanUsername = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();
    const now = new Date().toISOString();

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [existingRows] = await conn.execute<UserRow[]>(
        "SELECT * FROM users WHERE username = ? LIMIT 1",
        [cleanUsername]
      );

      if (existingRows[0]) {
        const existing = mapUserRow(existingRows[0]);
        if (input.mode === "skip") {
          const [countRows] = await conn.execute<CountRow[]>(
            "SELECT COUNT(*) AS count FROM links WHERE user_id = ?",
            [existing.id]
          );
          await conn.commit();
          return {
            status: "skipped",
            user: existing,
            linksCount: Number(countRows[0]?.count ?? 0),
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

        await conn.execute(
          `UPDATE users SET
            display_name = ?,
            bio = ?,
            avatar_url = ?,
            avatar_color = ?,
            background_image_url = ?,
            qr_image_url = ?,
            custom_html = ?,
            custom_html_position = ?,
            profile_layout = ?,
            theme_id = ?,
            button_style = ?,
            socials_json = ?,
            updated_at = ?
          WHERE id = ?`,
          [
            updated.displayName,
            updated.bio,
            updated.avatarUrl,
            updated.avatarColor,
            updated.backgroundImageUrl,
            updated.qrImageUrl,
            updated.customHtml,
            updated.customHtmlPosition,
            updated.profileLayout,
            updated.themeId,
            updated.buttonStyle,
            JSON.stringify(updated.socials),
            updated.updatedAt,
            existing.id,
          ]
        );

        await conn.execute("DELETE FROM links WHERE user_id = ?", [existing.id]);

        for (let idx = 0; idx < input.links.length; idx++) {
          const item = input.links[idx];
          await conn.execute(
            `INSERT INTO links (
              id, user_id, title, url, subtitle, icon, featured, active,
              sort_order, clicks, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              `lnk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
              existing.id,
              item.title.trim(),
              item.url.trim(),
              item.subtitle?.trim() ?? "",
              item.icon?.trim() || "🔗",
              item.featured ? 1 : 0,
              item.active ?? true ? 1 : 0,
              idx,
              0,
              now,
              now,
            ]
          );
        }

        await conn.commit();
        return {
          status: "updated",
          user: updated,
          linksCount: input.links.length,
        };
      }

      // Resolver correo único si ya existe otro usuario con el mismo email
      let finalEmail = cleanEmail;
      const [emailCheck] = await conn.execute<CountRow[]>(
        "SELECT COUNT(*) AS count FROM users WHERE email = ?",
        [finalEmail]
      );
      if (Number(emailCheck[0]?.count ?? 0) > 0) {
        finalEmail = `${cleanUsername}@migrated.linnk.pro`;
        const [emailCheck2] = await conn.execute<CountRow[]>(
          "SELECT COUNT(*) AS count FROM users WHERE email = ?",
          [finalEmail]
        );
        if (Number(emailCheck2[0]?.count ?? 0) > 0) {
          finalEmail = `${cleanUsername}.${crypto.randomBytes(2).toString("hex")}@migrated.linnk.pro`;
        }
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

      await conn.execute(
        `INSERT INTO users (
          id, email, password_hash, username, display_name, bio,
          avatar_url, avatar_color, background_image_url, qr_image_url,
          custom_html, custom_html_position, profile_layout,
          theme_id, button_style, verified,
          socials_json, profile_views, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          user.email,
          user.passwordHash,
          user.username,
          user.displayName,
          user.bio,
          user.avatarUrl,
          user.avatarColor,
          user.backgroundImageUrl,
          user.qrImageUrl,
          user.customHtml,
          user.customHtmlPosition,
          user.profileLayout,
          user.themeId,
          user.buttonStyle,
          0,
          JSON.stringify(user.socials),
          0,
          user.createdAt,
          user.updatedAt,
        ]
      );

      for (let idx = 0; idx < input.links.length; idx++) {
        const item = input.links[idx];
        await conn.execute(
          `INSERT INTO links (
            id, user_id, title, url, subtitle, icon, featured, active,
            sort_order, clicks, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `lnk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
            user.id,
            item.title.trim(),
            item.url.trim(),
            item.subtitle?.trim() ?? "",
            item.icon?.trim() || "🔗",
            item.featured ? 1 : 0,
            item.active ?? true ? 1 : 0,
            idx,
            0,
            now,
            now,
          ]
        );
      }

      await conn.commit();
      return {
        status: "created",
        user,
        linksCount: input.links.length,
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async listProfilesForSitemap(): Promise<SitemapProfileEntry[]> {
    const pool = await ensureReady();
    const [rows] = await pool.query<SitemapRow[]>(
      "SELECT username, updated_at FROM users ORDER BY updated_at DESC LIMIT 5000"
    );
    return rows.map((r) => ({
      username: r.username,
      updatedAt: r.updated_at,
    }));
  }

  async listAllUsersForAdmin(): Promise<AdminUserSummary[]> {
    const pool = await ensureReady();
    const [rows] = await pool.query<AdminUserRow[]>(`
      SELECT
        u.id,
        u.email,
        u.username,
        u.display_name,
        u.bio,
        u.avatar_url,
        u.avatar_color,
        u.profile_layout,
        u.theme_id,
        u.verified,
        u.profile_views,
        u.created_at,
        u.updated_at,
        CASE WHEN u.custom_html IS NOT NULL AND TRIM(u.custom_html) <> '' THEN 1 ELSE 0 END AS has_custom_html,
        CASE WHEN u.background_image_url IS NOT NULL AND u.background_image_url <> '' THEN 1 ELSE 0 END AS has_bg_image,
        COALESCE(lk.links_count, 0) AS links_count,
        COALESCE(lk.total_clicks, 0) AS total_clicks,
        COALESCE(pv.unique_devices, 0) AS unique_devices
      FROM users u
      LEFT JOIN (
        SELECT user_id, COUNT(*) AS links_count, COALESCE(SUM(clicks), 0) AS total_clicks
        FROM links
        GROUP BY user_id
      ) lk ON lk.user_id = u.id
      LEFT JOIN (
        SELECT user_id, COUNT(DISTINCT device_hash) AS unique_devices
        FROM profile_visits
        GROUP BY user_id
      ) pv ON pv.user_id = u.id
      ORDER BY u.created_at DESC
    `);

    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      username: r.username,
      displayName: r.display_name,
      bio: r.bio,
      avatarUrl: r.avatar_url,
      avatarColor: r.avatar_color,
      profileLayout:
        r.profile_layout === "showcase"
          ? ("showcase" as ProfileLayout)
          : "minimal",
      themeId: r.theme_id,
      verified: Boolean(r.verified),
      isMigrated: r.email.toLowerCase().endsWith("@migrated.linnk.pro"),
      hasCustomHtml: Boolean(r.has_custom_html),
      hasBackgroundImage: Boolean(r.has_bg_image),
      linksCount: Number(r.links_count) || 0,
      totalClicks: Number(r.total_clicks) || 0,
      uniqueViews: Number(r.unique_devices) || 0,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }
}
