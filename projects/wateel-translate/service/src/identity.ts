import { createHash, randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface ApiKeySummary {
  id: string; label: string; key_prefix: string; scopes: string[];
  last_used_at: string | null; expires_at: string | null; revoked_at: string | null; created_at: string;
}
export interface CreatedApiKey { id: string; label: string; key_prefix: string; secret: string; created_at: string; }
export interface IdentityStore {
  getUserId(accessToken: string): Promise<string | null>;
  createApiKey(userId: string, label: string): Promise<CreatedApiKey>;
  listApiKeys(userId: string): Promise<ApiKeySummary[]>;
  revokeApiKey(userId: string, keyId: string): Promise<boolean>;
}
export class SupabaseIdentityStore implements IdentityStore {
  constructor(private readonly client: SupabaseClient) {}
  async getUserId(accessToken: string): Promise<string | null> {
    const { data, error } = await this.client.auth.getUser(accessToken);
    return error || !data.user ? null : data.user.id;
  }
  async createApiKey(userId: string, label: string): Promise<CreatedApiKey> {
    const secret = `wtl_${randomBytes(32).toString("base64url")}`;
    const keyPrefix = secret.slice(0, 12);
    const keyHash = createHash("sha256").update(secret).digest("hex");
    const { data, error } = await this.client.rpc("wateel_create_api_key", {
      p_user_id: userId, p_label: label, p_key_prefix: keyPrefix, p_key_hash: keyHash
    });
    if (error || !data || typeof data !== "object" || !("id" in data) ||
        typeof data.id !== "string" || !("created_at" in data) || typeof data.created_at !== "string") {
      throw new Error("API_KEY_CREATE_FAILED");
    }
    return { id: data.id, label, key_prefix: keyPrefix, secret, created_at: data.created_at };
  }
  async listApiKeys(userId: string): Promise<ApiKeySummary[]> {
    const { data, error } = await this.client.rpc("wateel_list_api_keys", { p_user_id: userId });
    if (error || !Array.isArray(data)) throw new Error("API_KEY_LIST_FAILED");
    return data as ApiKeySummary[];
  }
  async revokeApiKey(userId: string, keyId: string): Promise<boolean> {
    const { data, error } = await this.client.rpc("wateel_revoke_api_key", { p_user_id: userId, p_key_id: keyId });
    if (error || typeof data !== "boolean") throw new Error("API_KEY_REVOKE_FAILED");
    return data;
  }
}
export function createIdentityStoreFromEnv(env: NodeJS.ProcessEnv = process.env): IdentityStore | undefined {
  const url = env.SUPABASE_URL?.trim(), serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") return undefined;
  } catch { return undefined; }
  const client = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
  });
  return new SupabaseIdentityStore(client);
}
