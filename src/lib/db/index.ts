import { JsonLinnkRepository } from "./json-store";
import type { LinnkRepository } from "./repository";

/**
 * Punto único de acceso al almacenamiento.
 * Cuando conectes Supabase, PostgreSQL o Prisma, solo reemplaza
 * esta instancia por tu nuevo repositorio que implemente `LinnkRepository`.
 */
export const db: LinnkRepository = new JsonLinnkRepository();
