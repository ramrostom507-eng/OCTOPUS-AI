export interface AuthResult {
  accessToken?: string;
  expiresIn?: number;
  userEmail?: string;
  needsEmailConfirmation: boolean;
}

export interface AuthGateway {
  signUp(email: string, password: string): Promise<AuthResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
}

class SupabaseAuthGateway implements AuthGateway {
  constructor(private readonly url: string, private readonly anonKey: string) {}

  private async request(path: string, body: Record<string, string>): Promise<Record<string, unknown>> {
    const response = await fetch(`${this.url}/auth/v1/${path}`, {
      method: "POST",
      headers: { apikey: this.anonKey, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12_000)
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok || !payload || typeof payload !== "object") {
      throw new Error("AUTH_REQUEST_FAILED");
    }
    return payload as Record<string, unknown>;
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    const payload = await this.request("signup", { email, password });
    const accessToken = typeof payload.access_token === "string" ? payload.access_token : undefined;
    const user = payload.user && typeof payload.user === "object" ? payload.user as Record<string, unknown> : {};
    return {
      ...(accessToken ? { accessToken } : {}),
      ...(typeof payload.expires_in === "number" ? { expiresIn: payload.expires_in } : {}),
      ...(typeof user.email === "string" ? { userEmail: user.email } : {}),
      needsEmailConfirmation: !accessToken
    };
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const payload = await this.request("token?grant_type=password", { email, password });
    if (typeof payload.access_token !== "string") throw new Error("AUTH_RESPONSE_INVALID");
    const user = payload.user && typeof payload.user === "object" ? payload.user as Record<string, unknown> : {};
    return {
      accessToken: payload.access_token,
      ...(typeof payload.expires_in === "number" ? { expiresIn: payload.expires_in } : {}),
      ...(typeof user.email === "string" ? { userEmail: user.email } : {}),
      needsEmailConfirmation: false
    };
  }
}

export function createAuthGatewayFromEnv(env: NodeJS.ProcessEnv = process.env): AuthGateway | undefined {
  const rawUrl = env.SUPABASE_URL?.trim();
  const anonKey = env.SUPABASE_ANON_KEY?.trim();
  if (!rawUrl || !anonKey) return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") return undefined;
    return new SupabaseAuthGateway(parsed.toString().replace(/\/$/, ""), anonKey);
  } catch {
    return undefined;
  }
}
