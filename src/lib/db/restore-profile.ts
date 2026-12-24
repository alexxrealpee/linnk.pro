import type { Pool, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { randomUUID } from "node:crypto";
import data from "./profile-recovery.json";

const migration = "20261224_recover_alexrealpe_v1";
const titles = [
  "RYYCO",
  "Linnk.Pro",
  "Instagram",
  "TikTok",
  "Facebook",
  "Kick",
  "WhatsApp",
  "Solicitar mi Linnk.pro",
];

export async function restoreProfile(pool: Pool) {
  const [done] = await pool.execute<RowDataPacket[]>(
    "SELECT id FROM schema_migrations WHERE id=?",
    [migration],
  );
  if (done.length) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS profile_recovery_snapshots (
    migration_id VARCHAR(120) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    saved_at VARCHAR(40) NOT NULL,
    snapshot LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT id, username, display_name, bio,
      avatar_url, avatar_color, background_image_url, qr_image_url, custom_html, custom_html_position,
      profile_layout, theme_id, button_style, socials_json, updated_at FROM users
      WHERE email=? AND username=? FOR UPDATE`,
      ["alexxrealpee@gmail.com", "alex-realpe"],
    );
    const user = rows[0];
    if (
      rows.length !== 1 ||
      user.display_name !== "Alex el mejor" ||
      user.custom_html?.trim()
    ) {
      await conn.rollback();
      return;
    }
    const [taken] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM users WHERE username=? FOR UPDATE",
      ["alexrealpe"],
    );
    if (taken.length) {
      await conn.rollback();
      return;
    }
    const [links] = await conn.execute<RowDataPacket[]>(
      "SELECT * FROM links WHERE user_id=? FOR UPDATE",
      [user.id],
    );
    const now = new Date().toISOString();
    await conn.execute(
      "INSERT INTO profile_recovery_snapshots (migration_id,user_id,saved_at,snapshot) VALUES (?,?,?,?)",
      [migration, user.id, now, JSON.stringify({ user, links })],
    );
    const [updated] = await conn.execute<ResultSetHeader>(
      `UPDATE users SET username=?, display_name=?, bio=?, avatar_url=?, background_image_url='',
       qr_image_url=?, custom_html=?, custom_html_position='full', profile_layout='minimal',
       socials_json='[]', updated_at=? WHERE id=? AND username=? AND email=?`,
      [
        "alexrealpe",
        "Alex Realpe",
        "Empresario y fundador de RYYCO y Linnk.pro. Tecnología, gastronomía e innovación digital.",
        data.avatar,
        data.qr,
        data.html,
        now,
        user.id,
        "alex-realpe",
        "alexxrealpee@gmail.com",
      ],
    );
    if (updated.affectedRows !== 1 || data.links.length !== titles.length)
      throw new Error("Restore cancelled");
    await conn.execute(
      "UPDATE links SET active=0, sort_order=sort_order+8 WHERE user_id=?",
      [user.id],
    );
    for (const [index, url] of data.links.entries()) {
      await conn.execute(
        `INSERT INTO links
        (id,user_id,title,url,subtitle,icon,featured,active,sort_order,clicks,created_at,updated_at)
        VALUES (?,?,?,?,'','↗',0,1,?,0,?,?)`,
        [
          "lnk_" + randomUUID().replace(/-/g, "").slice(0, 16),
          user.id,
          titles[index],
          url,
          index,
          now,
          now,
        ],
      );
    }
    await conn.execute(
      "INSERT INTO schema_migrations (id,applied_at) VALUES (?,?)",
      [migration, now],
    );
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
