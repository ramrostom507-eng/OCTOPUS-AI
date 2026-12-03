import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface ApiKeySummary {
  id: string; label: string; key_prefix: string; scopes: string[];
  last_used_at: string | null; expires_at: string | null; revoked_at: string | null; created_at: string;
}
export interface CreatedApiKey { id: string; label: string; key_prefix: string; secret: string; created_at: string; }
export interface ValidatedApiKey {
  apiKeyId: string; userId: string; tenantId: string; clientAppId: string;
  quotaAccountId: string; scopes: string[];
}
export class IdempotencyKeyConflictError extends Error {
  constructor() { super("IDEMPOTENCY_KEY_REPLAYED"); this.name = "IdempotencyKeyConflictError"; }
}

export interface TranslationJob {
  id: string; userId: string; tenantId: string; clientAppId: string;
  quotaAccountId: string; units: number; idempotencyKey: string;
}
export interface IdentityStore {
  getUserId(accessToken: string): Promise<string | null>;
  createApiKey(userId: string, label: string): Promise<CreatedApiKey>;
  listApiKeys(userId: string): Promise<ApiKeySummary[]>;
  revokeApiKey(userId: string, keyId: string): Promise<boolean>;
  validateApiKey(secret: string): Promise<ValidatedApiKey | null>;
  startTranslationJob(key: ValidatedApiKey, text: string, targetLanguage: string, sourceLanguage?: string, idempotencyKeyHash?: string): Promise<TranslationJob>;
  reserveTranslationQuota(job: TranslationJob): Promise<boolean>;
  releaseTranslationQuota(job: TranslationJob): Promise<void>;
  completeTranslationJob(job: TranslationJob, providerCode: string, outputText: string): Promise<void>;
  failTranslationJob(job: TranslationJob, code: string): Promise<void>;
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
  async validateApiKey(secret: string): Promise<ValidatedApiKey | null> {
    const keyHash = createHash("sha256").update(secret).digest("hex");
    const { data, error } = await this.client.rpc("wateel_validate_api_key", { p_key_hash: keyHash });
    if (error) throw new Error("API_KEY_VALIDATION_FAILED");
    if (!Array.isArray(data) || data.length !== 1) return null;
    const row = data[0] as Record<string, unknown>;
    if (typeof row.api_key_id !== "string" || typeof row.user_id !== "string" ||
        typeof row.tenant_id !== "string" || typeof row.client_app_id !== "string" ||
        typeof row.quota_account_id !== "string" || !Array.isArray(row.scopes) ||
        !row.scopes.every((scope): scope is string => typeof scope === "string")) {
      throw new Error("API_KEY_VALIDATION_RESPONSE_INVALID");
    }
    return {
      apiKeyId: row.api_key_id, userId: row.user_id, tenantId: row.tenant_id,
      clientAppId: row.client_app_id, quotaAccountId: row.quota_account_id, scopes: row.scopes
    };
  }
  async startTranslationJob(key: ValidatedApiKey, text: string, targetLanguage: string, sourceLanguage?: string, idempotencyKeyHash?: string): Promise<TranslationJob> {
    const idempotencyKey = randomUUID();
    const units = Array.from(text).length;
    const { data, error } = await this.client.from("translation_jobs").insert({
      user_id: key.userId, modality: "text", status: "processing",
      source_language: sourceLanguage ?? null, target_language: targetLanguage,
      input_bytes: Buffer.byteLength(text, "utf8"), input_units: units,
      request_metadata: { api_key_id: key.apiKeyId, client_app_id: key.clientAppId },
      ...(idempotencyKeyHash ? { idempotency_key_hash: idempotencyKeyHash } : {})
    }).select("id").single();
    if (error?.code === "23505" && idempotencyKeyHash) throw new IdempotencyKeyConflictError();
    if (error || !data || typeof data.id !== "string") throw new Error("TRANSLATION_JOB_CREATE_FAILED");
    return {
      id: data.id, userId: key.userId, tenantId: key.tenantId, clientAppId: key.clientAppId,
      quotaAccountId: key.quotaAccountId, units, idempotencyKey
    };
  }
  async reserveTranslationQuota(job: TranslationJob): Promise<boolean> {
    const { data, error } = await this.client.rpc("wateel_reserve_quota", {
      p_quota_account_id: job.quotaAccountId, p_units: job.units
    });
    if (error) throw new Error("QUOTA_RESERVATION_FAILED");
    return data === true;
  }
  async releaseTranslationQuota(job: TranslationJob): Promise<void> {
    const { error } = await this.client.rpc("wateel_release_quota", { p_quota_account_id: job.quotaAccountId, p_units: job.units });
    if (error) throw new Error("QUOTA_RELEASE_FAILED");
  }
  async completeTranslationJob(job: TranslationJob, providerCode: string, outputText: string): Promise<void> {
    const { error } = await this.client.rpc("wateel_complete_translation_job", {
      p_quota_account_id: job.quotaAccountId,
      p_tenant_id: job.tenantId,
      p_client_app_id: job.clientAppId,
      p_user_id: job.userId,
      p_job_id: job.id,
      p_units: job.units,
      p_provider_code: providerCode,
      p_idempotency_key: job.idempotencyKey,
      p_output_bytes: Buffer.byteLength(outputText, "utf8"),
      p_output_units: Array.from(outputText).length
    });
    if (error) throw new Error("TRANSLATION_JOB_COMMIT_FAILED");
  }
  async failTranslationJob(job: TranslationJob, code: string): Promise<void> {
    const { error } = await this.client.from("translation_jobs").update({
      status: "failed", error_code: code, error_message_safe: code, completed_at: new Date().toISOString()
    }).eq("id", job.id).eq("user_id", job.userId).eq("status", "processing");
    if (error) throw new Error("TRANSLATION_JOB_FAILURE_UPDATE_FAILED");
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
