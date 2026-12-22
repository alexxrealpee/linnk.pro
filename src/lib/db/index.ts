import { JsonLinnkRepository } from "./json-store";
import { MysqlLinnkRepository } from "./mysql-store";
import type { LinnkRepository } from "./repository";

const jsonRepo = new JsonLinnkRepository();
const mysqlRepo = new MysqlLinnkRepository();

function isMysqlConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (url && /^mysql2?:\/\//i.test(url)) {
    return true;
  }
  return Boolean(
    process.env.MYSQL_HOST?.trim() && process.env.MYSQL_DATABASE?.trim()
  );
}

export function getActiveStorageMode(): "mysql" | "json" {
  return isMysqlConfigured() ? "mysql" : "json";
}

function getActiveRepository(): LinnkRepository {
  return isMysqlConfigured() ? mysqlRepo : jsonRepo;
}

/**
 * Punto único de acceso al almacenamiento.
 * Usa MySQL automáticamente cuando `DATABASE_URL` (mysql://) está definida
 * (por ejemplo en Hostinger) y cae al archivo local JSON en desarrollo sin BD.
 */
export const db: LinnkRepository = {
  findUserById: (id) => getActiveRepository().findUserById(id),
  findUserByEmail: (email) => getActiveRepository().findUserByEmail(email),
  findUserByUsername: (username) =>
    getActiveRepository().findUserByUsername(username),
  isUsernameAvailable: (username, excludeUserId) =>
    getActiveRepository().isUsernameAvailable(username, excludeUserId),
  createUser: (input) => getActiveRepository().createUser(input),
  updateUserProfile: (userId, input) =>
    getActiveRepository().updateUserProfile(userId, input),
  deleteUser: (userId) => getActiveRepository().deleteUser(userId),
  incrementProfileViews: (userId) =>
    getActiveRepository().incrementProfileViews(userId),
  recordUniqueProfileVisit: (input) =>
    getActiveRepository().recordUniqueProfileVisit(input),
  getProfileAnalytics: (userId, timeZone) =>
    getActiveRepository().getProfileAnalytics(userId, timeZone),

  listLinksByUser: (userId) => getActiveRepository().listLinksByUser(userId),
  findLinkById: (linkId) => getActiveRepository().findLinkById(linkId),
  createLink: (input) => getActiveRepository().createLink(input),
  updateLink: (linkId, userId, input) =>
    getActiveRepository().updateLink(linkId, userId, input),
  deleteLink: (linkId, userId) =>
    getActiveRepository().deleteLink(linkId, userId),
  reorderLinks: (userId, orderedIds) =>
    getActiveRepository().reorderLinks(userId, orderedIds),
  incrementLinkClicks: (linkId) =>
    getActiveRepository().incrementLinkClicks(linkId),
  importUserProfile: (input) =>
    getActiveRepository().importUserProfile(input),
  listProfilesForSitemap: () =>
    getActiveRepository().listProfilesForSitemap(),
  listAllUsersForAdmin: () =>
    getActiveRepository().listAllUsersForAdmin(),
};
