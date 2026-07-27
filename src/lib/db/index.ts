import "server-only";
import { MemoryRepository } from "./memory";
import { SupabaseRepository } from "./supabase";
import type { Repository } from "./repository";

let repository: Repository | null = null;

/**
 * SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY が設定されていれば Supabase を、
 * 未設定であれば `npm run dev` だけで動かせるインメモリストアを使う。
 */
export function getRepository(): Repository {
  if (repository) return repository;

  repository =
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
      ? new SupabaseRepository()
      : new MemoryRepository();
  return repository;
}

export type { Repository, CheckItemFilter } from "./repository";
