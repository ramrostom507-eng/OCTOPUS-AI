import { dashboardHtml } from "../src/dashboard";
import { createArmId } from "../src/arm-id";
import { integrationBlueprints, armAdapterContract } from "../src/integrations";

interface D1Result<T = unknown> { results?: T[]; }
interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database { prepare(query: string): D1Statement; batch(statements: D1Statement[]): Promise<unknown[]>; }

interface Env {
  DB: D1Database;
  OCTOPUS_API_TOKEN: string;
  CHATMALIK_BRAIN_TOKEN?: string;
  AI: { run(model: string, input: Record<string, unknown>): Promise<any> };
}

type Arm = {
  id: string;
  name: string;
  baseUrl: string;
  capabilities: string[];
  status: string;
  createdAt: string;
};

const CHATMALIK_FUNCTION_URL = "https://qitjxsofexftxrrkdvom.supabase.co/functions/v1/chatmalik-chat";
// This is the project's public Supabase publishable key, not a service-role secret.
const CHATMALIK_PUBLISHABLE_KEY = "sb_publishable_QP4lSFt3-eSpMTTcOhReMw_2AMZn8U8";
const CHATMALIK_ALLOWED_ORIGINS = new Set([
  "https://ramrostom507-eng.github.io",
  "https://chatmalik.pages.dev",
  "capacitor://localhost",
  "https://localhost",
  "http://localhost",
]);
const CHATMALIK_EXECUTE_PATH = "/v1/integrations/chatmalik/execute";
const OMNIVEX_FUNCTION_URL = "https://zhtzzhjiochbfopxcuqj.supabase.co/functions/v1/omnivex-ai";
// Public Supabase publishable key; user authorization is still validated by the Edge Function.
const OMNIVEX_PUBLISHABLE_KEY = "sb_publishable_YE7YY3zHSsYiqiuAt3v2wQ_kPYCOgB3";
const OMNIVEX_ALLOWED_ORIGINS = new Set([
  "https://ramrostom507-eng.github.io",
  "capacitor://localhost",
  "http://localhost",
]);
const OMNIVEX_EXECUTE_PATH = "/v1/integrations/omnivex/execute";
const MAKSA_FUNCTION_URL = "https://nvpcensxvgmxdpqnenrw.supabase.co/functions/v1/maksa-ai";
const MAKSA_PUBLISHABLE_KEY = "sb_publishable_Iwd05yggg2IZUPJrnY3L6w_WoIJgERM";
const MAKSA_ALLOWED_ORIGINS = new Set([
  "https://ramrostom507-eng.github.io",
  "capacitor://localhost",
  "http://localhost",
]);
const MAKSA_EXECUTE_PATH = "/v1/integrations/maksa-arab/execute";
const WOW_MARKET_REST_URL = "https://nxjrfphelxtwxembxuel.supabase.co/rest/v1/products";
const WOW_MARKET_PUBLISHABLE_KEY = "sb_publishable_U1aejuWQ9ekHWxax0LRp8g_93U6nMxw";
const WOW_MARKET_ALLOWED_ORIGINS = new Set([
  "https://ramrostom507-eng.github.io",
  "capacitor://localhost",
  "http://localhost",
]);
const WOW_MARKET_CATALOG_PATH = "/v1/integrations/wow-market/catalog";
const SYRIA_REAL_ESTATE_REST_URL = "https://pqacxzqgwlejpaaavhme.supabase.co/rest/v1/listings";
const SYRIA_REAL_ESTATE_PUBLISHABLE_KEY = "sb_publishable_f0mnZcJCJFGQaASQx-Q4yw_5z-hSVWL";
const SYRIA_REAL_ESTATE_ALLOWED_ORIGINS = new Set([
  "https://ramrostom507-eng.github.io",
  "capacitor://localhost",
  "http://localhost",
]);
const SYRIA_REAL_ESTATE_LISTINGS_PATH = "/v1/integrations/syria-real-estate/listings";

function syriaRealEstateCors(origin: string | null): Record<string, string> {
  if (!origin) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}


function wowMarketCors(origin: string | null): Record<string, string> {
  if (!origin) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}


function maksaCors(origin: string | null): Record<string, string> {
  if (!origin) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}


function omnivexCors(origin: string | null): Record<string, string> {
  if (!origin) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}


function chatmalikCors(origin: string | null): Record<string, string> {
  if (!origin) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "600",
    "vary": "Origin",
  };
}

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 60;
// Best-effort per-isolate guard. Use a Cloudflare Rate Limiting binding for
// globally consistent limits across all Worker isolates.
const requestBuckets = new Map<string, { startedAt: number; count: number }>();

function rateLimited(request: Request): boolean {
  const now = Date.now();
  const key = request.headers.get("cf-connecting-ip") ?? "unknown";
  let bucket = requestBuckets.get(key);
  if (!bucket || now - bucket.startedAt >= RATE_WINDOW_MS) {
    bucket = { startedAt: now, count: 0 };
    requestBuckets.set(key, bucket);
  }
  bucket.count += 1;
  if (requestBuckets.size > 1000) {
    for (const [ip, value] of requestBuckets) {
      if (now - value.startedAt >= RATE_WINDOW_MS) requestBuckets.delete(ip);
    }
  }
  return bucket.count > RATE_LIMIT;
}

function detectMediaRequest(message: string): { type: "image" | "video"; prompt: string } | null {
  const text = message.trim();
  const videoIntent = /(?:أنشئ|انشئ|اصنع|اعمل|ولد|ولّد|سو[ّي]|صمم|صمّم|تصميم|توليد|generate|create|make)\s*(?:لي\s*)?(?:فيديو|مقطع|video)|(?:فيديو|مقطع|video)\s*(?:من|عن|لـ|عن فكرة)/i.test(text);
  const imageIntent = /(?:أنشئ|انشئ|اصنع|اعمل|ارسم|ولد|ولّد|سو[ّي]|صمم|صمّم|تصميم|توليد|generate|create|make|draw)\s*(?:لي\s*)?(?:صورة|رسمة|تصميم|image|picture|illustration)|(?:صورة|رسمة|تصميم|image|picture)\s*(?:لـ|عن|تُظهر|تظهر|of|about)/i.test(text);
  if (!videoIntent && !imageIntent) return null;
  const prompt = text
    .replace(/^(?:من فضلك\s*)?(?:يا أخطبوط[،, ]*)?(?:أنشئ|انشئ|اصنع|اعمل|ولد|ولّد|سو[ّي]|صمم|صمّم|ارسم|توليد|تصميم|generate|create|make|draw)\s*(?:لي\s*)?/i, "")
    .replace(/^(?:صورة|رسمة|تصميم|فيديو|مقطع|image|picture|video)\s*(?:لـ|عن|تُظهر|تظهر|of|about)?\s*/i, "")
    .trim();
  return { type: videoIntent ? "video" : "image", prompt: prompt || text };
}

const json = (data: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });

async function authorized(request: Request, env: Env): Promise<boolean> {
  const supplied = request.headers.get("authorization") ?? "";
  const expected = "Bearer " + (env.OCTOPUS_API_TOKEN ?? "");
  if (!env.OCTOPUS_API_TOKEN || supplied.length !== expected.length) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(supplied)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}


const ADMIN_COOKIE = "octopus_admin_session";
const SESSION_TTL_SECONDS = 2592000;
function cookieValue(request: Request, name: string): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}
async function sessionSignature(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function validAdminSession(request: Request, env: Env): Promise<boolean> {
  if (!env.OCTOPUS_API_TOKEN) return false;
  const value = cookieValue(request, ADMIN_COOKIE);
  if (!value) return false;
  const [expiresText, signature, extra] = value.split(".");
  if (!expiresText || !signature || extra !== undefined) return false;
  const now = Math.floor(Date.now() / 1000), expires = Number(expiresText);
  if (!Number.isSafeInteger(expires) || expires <= now || expires > now + SESSION_TTL_SECONDS + 60) return false;
  const expected = await sessionSignature(expiresText, env.OCTOPUS_API_TOKEN);
  if (signature.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < signature.length; i++) diff |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/") {
    return new Response(dashboardHtml, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }
  if (request.method === "GET" && url.pathname === "/health") {
    return json({ ok: true, service: "octopus-core", runtime: "cloudflare-workers", version: "0.3.0" });
  }


  if (request.method === "POST" && url.pathname === "/auth/session") {
    if (!(await authorized(request, env))) return json({ error: "Invalid administrator token" }, 401);
    const expires = String(Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS);
    const signature = await sessionSignature(expires, env.OCTOPUS_API_TOKEN);
    return json({ ok: true, expiresAt: Number(expires) }, 200, {
      "set-cookie": ADMIN_COOKIE + "=" + expires + "." + signature + "; Path=/; Max-Age=" +
        SESSION_TTL_SECONDS + "; HttpOnly; Secure; SameSite=Lax",
    });
  }
  if (request.method === "POST" && url.pathname === "/auth/logout") {
    return json({ ok: true }, 200, {
      "set-cookie": ADMIN_COOKIE + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
    });
  }

  if (!url.pathname.startsWith("/v1/")) return json({ error: "Not found" }, 404);
  if (rateLimited(request)) {
    return json({ error: "Too many requests. Try again in one minute." }, 429, { "retry-after": "60" });
  }
  if (url.pathname === "/v1/integrations/chatmalik/health") {
    const origin = request.headers.get("origin");
    if (origin && !CHATMALIK_ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed", stage: "cors" }, 403);
    const cors = chatmalikCors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
    const delegatedAuthorization = request.headers.get("authorization") ?? "";
    if (!delegatedAuthorization.startsWith("Bearer ") || delegatedAuthorization.length <= 20 || delegatedAuthorization.length > 8192) {
      return json({ ok: false, connected: false, stage: "session", error: "A valid ChatMALIK user session is required" }, 401, cors);
    }
    try {
      const upstream = await fetch(CHATMALIK_FUNCTION_URL, {
        method: "POST",
        headers: {
          authorization: delegatedAuthorization,
          apikey: CHATMALIK_PUBLISHABLE_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({ health_check: true }),
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      const responseBody = await upstream.text();
      let payload: any = {};
      try { payload = JSON.parse(responseBody); } catch { /* status-only diagnostic */ }
      const connected = upstream.ok && payload?.ok === true && payload?.service === "chatmalik-chat";
      return json({
        ok: connected,
        connected,
        service: "ChatMALIK",
        gateway: "OCTOPUS",
        stage: connected ? "complete" : (payload?.stage || "upstream"),
        upstreamStatus: upstream.status,
        details: connected ? "Authenticated ChatMALIK Edge Function responded to a health check." : (payload?.error || "Upstream health check did not confirm readiness."),
      }, connected ? 200 : (upstream.status >= 400 ? upstream.status : 502), {
        ...cors,
        "x-octopus-arm": "chatmalik",
        "cache-control": "no-store",
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error("ChatMALIK health check failed", { stage: "upstream_fetch", error: detail });
      return json({ ok: false, connected: false, service: "ChatMALIK", gateway: "OCTOPUS", stage: "upstream_fetch", error: detail }, 502, cors);
    }
  }

  if (url.pathname === CHATMALIK_EXECUTE_PATH) {
    const origin = request.headers.get("origin");
    if (origin && !CHATMALIK_ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403);
    }
    const cors = chatmalikCors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

    const delegatedAuthorization = request.headers.get("authorization") ?? "";
    if (!delegatedAuthorization.startsWith("Bearer ") ||
        delegatedAuthorization.length <= 20 || delegatedAuthorization.length > 8192) {
      return json({ error: "A valid ChatMALIK user session is required" }, 401, cors);
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (declaredLength > 1_000_000) return json({ error: "Request body is too large" }, 413, cors);

    let rawBody = "";
    let body: any;
    try {
      rawBody = await request.text();
      if (rawBody.length > 1_000_000) return json({ error: "Request body is too large" }, 413, cors);
      body = JSON.parse(rawBody);
    } catch {
      return json({ error: "Invalid JSON body" }, 400, cors);
    }

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        typeof body.conversation_id !== "string" || !uuidPattern.test(body.conversation_id) ||
        (body.reply_language !== undefined &&
          (typeof body.reply_language !== "string" || body.reply_language.length > 8)) ||
        (body.attachments !== undefined &&
          (!Array.isArray(body.attachments) || body.attachments.length > 8)) ||
        (body.preferences !== undefined &&
          (!body.preferences || typeof body.preferences !== "object" || Array.isArray(body.preferences)))) {
      return json({ error: "Invalid ChatMALIK request payload" }, 400, cors);
    }

    const requestId = crypto.randomUUID();
    let upstreamStage = "fetch";
    try {
      console.info("ChatMALIK upstream request started", { requestId });
      const upstream = await fetch(CHATMALIK_FUNCTION_URL, {
        method: "POST",
        headers: {
          "authorization": delegatedAuthorization,
          "apikey": CHATMALIK_PUBLISHABLE_KEY,
          "content-type": "application/json",
        },
        body: rawBody,
        redirect: "manual",
        signal: AbortSignal.timeout(60_000),
      });
      upstreamStage = "read_response";
      const responseBody = await upstream.text();
      console.info("ChatMALIK upstream response received", {
        requestId,
        status: upstream.status,
        bodyBytes: responseBody.length,
      });
      try {
        await env.DB.prepare(
          "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
        ).bind(crypto.randomUUID(), "chatmalik.request_forwarded", "http:" + upstream.status, new Date().toISOString()).run();
      } catch (auditError) {
        console.warn("ChatMALIK request audit write failed", auditError);
      }
      return new Response(responseBody, {
        status: upstream.status,
        headers: {
          ...cors,
          "content-type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-octopus-arm": "chatmalik",
          "x-octopus-request-id": requestId,
        },
      });
    } catch (error) {
      const detail = error instanceof Error
        ? { name: error.name, message: error.message }
        : { name: "UnknownError", message: String(error) };
      console.error("ChatMALIK upstream request failed", {
        requestId,
        stage: upstreamStage,
        ...detail,
      });
      return json({
        error: "ChatMALIK is temporarily unavailable through OCTOPUS",
        code: "CHATMALIK_UPSTREAM_FAILED",
        requestId,
      }, 502, { ...cors, "x-octopus-request-id": requestId });
    }
  }


  if (url.pathname === OMNIVEX_EXECUTE_PATH) {
    const origin = request.headers.get("origin");
    if (origin && !OMNIVEX_ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403);
    }
    const cors = omnivexCors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

    const delegatedAuthorization = request.headers.get("authorization") ?? "";
    if (!delegatedAuthorization.startsWith("Bearer ") ||
        delegatedAuthorization.length <= 20 || delegatedAuthorization.length > 8192) {
      return json({ error: "A valid OMNIVEX user session is required" }, 401, cors);
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (declaredLength > 20_000) return json({ error: "Request body is too large" }, 413, cors);
    let rawBody = "";
    let body: any;
    try {
      rawBody = await request.text();
      if (rawBody.length > 20_000) return json({ error: "Request body is too large" }, 413, cors);
      body = JSON.parse(rawBody);
    } catch {
      return json({ error: "Invalid JSON body" }, 400, cors);
    }
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        typeof body.prompt !== "string" || !body.prompt.trim() || body.prompt.length > 12_000 ||
        (body.mode !== undefined && (typeof body.mode !== "string" || body.mode.length > 80))) {
      return json({ error: "Invalid OMNIVEX request payload" }, 400, cors);
    }

    try {
      const upstream = await fetch(OMNIVEX_FUNCTION_URL, {
        method: "POST",
        headers: {
          authorization: delegatedAuthorization,
          apikey: OMNIVEX_PUBLISHABLE_KEY,
          "content-type": "application/json",
        },
        body: rawBody,
        redirect: "manual",
        signal: AbortSignal.timeout(60_000),
      });
      const responseBody = await upstream.text();
      try {
        await env.DB.prepare(
          "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
        ).bind(crypto.randomUUID(), "omnivex.ai_forwarded", "http:" + upstream.status, new Date().toISOString()).run();
      } catch (auditError) {
        console.warn("OMNIVEX request audit write failed", auditError);
      }
      return new Response(responseBody, {
        status: upstream.status,
        headers: {
          ...cors,
          "content-type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-octopus-arm": "omnivex",
        },
      });
    } catch (error) {
      console.error("OMNIVEX upstream request failed", error);
      return json({ error: "OMNIVEX is temporarily unavailable through OCTOPUS" }, 502, cors);
    }
  }


  if (url.pathname === MAKSA_EXECUTE_PATH) {
    const origin = request.headers.get("origin");
    if (origin && !MAKSA_ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403);
    }
    const cors = maksaCors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
    const delegatedAuthorization = request.headers.get("authorization") ?? "";
    if (!delegatedAuthorization.startsWith("Bearer ") ||
        delegatedAuthorization.length <= 20 || delegatedAuthorization.length > 8192) {
      return json({ error: "A valid MAKSA ARAB user session is required" }, 401, cors);
    }
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (declaredLength > 20_000) return json({ error: "Request body is too large" }, 413, cors);
    let rawBody = "";
    let body: any;
    try {
      rawBody = await request.text();
      if (rawBody.length > 20_000) return json({ error: "Request body is too large" }, 413, cors);
      body = JSON.parse(rawBody);
    } catch {
      return json({ error: "Invalid JSON body" }, 400, cors);
    }
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        typeof body.question !== "string" || !body.question.trim() || body.question.length > 12_000 ||
        (body.language !== undefined && (typeof body.language !== "string" || body.language.length > 8)) ||
        (body.platform !== undefined && (typeof body.platform !== "string" || body.platform.length > 80))) {
      return json({ error: "Invalid MAKSA ARAB request payload" }, 400, cors);
    }
    try {
      const upstream = await fetch(MAKSA_FUNCTION_URL, {
        method: "POST",
        headers: {
          authorization: delegatedAuthorization,
          apikey: MAKSA_PUBLISHABLE_KEY,
          "content-type": "application/json",
        },
        body: rawBody,
        redirect: "manual",
        signal: AbortSignal.timeout(60_000),
      });
      const responseBody = await upstream.text();
      try {
        await env.DB.prepare(
          "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
        ).bind(crypto.randomUUID(), "maksa.ai_forwarded", "http:" + upstream.status, new Date().toISOString()).run();
      } catch (auditError) {
        console.warn("MAKSA ARAB request audit write failed", auditError);
      }
      return new Response(responseBody, {
        status: upstream.status,
        headers: {
          ...cors,
          "content-type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-octopus-arm": "maksa-arab",
        },
      });
    } catch (error) {
      console.error("MAKSA ARAB upstream request failed", error);
      return json({ error: "MAKSA ARAB is temporarily unavailable through OCTOPUS" }, 502, cors);
    }
  }


  if (url.pathname === WOW_MARKET_CATALOG_PATH) {
    const origin = request.headers.get("origin");
    if (origin && !WOW_MARKET_ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403);
    }
    const cors = wowMarketCors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, cors);
    try {
      const catalogUrl = new URL(WOW_MARKET_REST_URL);
      catalogUrl.searchParams.set("select", "id,title,category,description,price,image_url,created_at");
      catalogUrl.searchParams.set("status", "eq.approved");
      catalogUrl.searchParams.set("order", "created_at.desc");
      catalogUrl.searchParams.set("limit", "100");
      const upstream = await fetch(catalogUrl, {
        method: "GET",
        headers: {
          apikey: WOW_MARKET_PUBLISHABLE_KEY,
          authorization: "Bearer " + WOW_MARKET_PUBLISHABLE_KEY,
          accept: "application/json",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(20_000),
      });
      const responseBody = await upstream.text();
      try {
        await env.DB.prepare(
          "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
        ).bind(crypto.randomUUID(), "wow_market.catalog_read", "http:" + upstream.status, new Date().toISOString()).run();
      } catch (auditError) {
        console.warn("WOW MARKET catalog audit write failed", auditError);
      }
      return new Response(responseBody, {
        status: upstream.status,
        headers: {
          ...cors,
          "content-type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-octopus-arm": "wow-market",
        },
      });
    } catch (error) {
      console.error("WOW MARKET catalog request failed", error);
      return json({ error: "WOW MARKET catalog is temporarily unavailable through OCTOPUS" }, 502, cors);
    }
  }


  if (url.pathname === SYRIA_REAL_ESTATE_LISTINGS_PATH) {
    const origin = request.headers.get("origin");
    if (origin && !SYRIA_REAL_ESTATE_ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403);
    }
    const cors = syriaRealEstateCors(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, cors);
    try {
      const listingsUrl = new URL(SYRIA_REAL_ESTATE_REST_URL);
      listingsUrl.searchParams.set("select", "*,listing_media(id,media_type,storage_path,alt_text,sort_order)");
      listingsUrl.searchParams.set("status", "eq.approved");
      listingsUrl.searchParams.set("order", "created_at.desc");
      listingsUrl.searchParams.set("limit", "200");
      const upstream = await fetch(listingsUrl, {
        method: "GET",
        headers: {
          apikey: SYRIA_REAL_ESTATE_PUBLISHABLE_KEY,
          authorization: "Bearer " + SYRIA_REAL_ESTATE_PUBLISHABLE_KEY,
          accept: "application/json",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(20_000),
      });
      const responseBody = await upstream.text();
      try {
        await env.DB.prepare(
          "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
        ).bind(crypto.randomUUID(), "syria_real_estate.approved_listings_read", "http:" + upstream.status, new Date().toISOString()).run();
      } catch (auditError) {
        console.warn("SYRIA REAL ESTATE listings audit write failed", auditError);
      }
      return new Response(responseBody, {
        status: upstream.status,
        headers: {
          ...cors,
          "content-type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-octopus-arm": "syria-real-estate",
        },
      });
    } catch (error) {
      console.error("SYRIA REAL ESTATE listings request failed", error);
      return json({ error: "SYRIA REAL ESTATE listings are temporarily unavailable through OCTOPUS" }, 502, cors);
    }
  }

  if (!(await authorized(request, env)) && !(await validAdminSession(request, env))) {
    return json(
      { error: env.OCTOPUS_API_TOKEN ? "Unauthorized" : "Server token is not configured" },
      env.OCTOPUS_API_TOKEN ? 401 : 503,
    );
  }


  if (request.method === "POST" && url.pathname === "/v1/media/image") {
    let body: any;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 2048) return json({ error: "اكتب وصف صورة لا يتجاوز 2048 حرفاً." }, 400);
    try {
      const result: any = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt, steps: 4 });
      if (typeof result?.image !== "string" || !result.image.length) return json({ error: "لم يُرجع مولّد الصور ملفاً صالحاً." }, 502);
      try { await env.DB.prepare("INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), "media.image_generated", "cloudflare-flux-1-schnell", new Date().toISOString()).run(); }
      catch (auditError) { console.warn("Image generation audit failed", auditError); }
      return json({ ok: true, type: "image", mimeType: "image/jpeg", dataUri: "data:image/jpeg;base64," + result.image, provider: "cloudflare-flux" });
    } catch (error) {
      console.error("OCTOPUS image generation failed", error);
      return json({ error: "تعذر توليد الصورة. قد تكون حصة Workers AI اليومية قد انتهت." }, 503);
    }
  }

  if (request.method === "POST" && url.pathname === "/v1/media/video") {
    let body: any;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 4000) return json({ error: "اكتب وصف فيديو لا يتجاوز 4000 حرف." }, 400);
    if (body?.confirm_paid !== true) return json({ error: "يلزم تأكيد تكلفة الفيديو قبل التنفيذ." }, 402);
    try {
      const result: any = await env.AI.run("pruna/p-video", { prompt, duration: 5, resolution: "720p", aspect_ratio: "16:9", draft: true });
      const videoUrl = result?.result?.video || result?.video;
      if (typeof videoUrl !== "string" || !videoUrl.startsWith("https://")) return json({ error: "لم يُرجع مولّد الفيديو رابطاً صالحاً." }, 502);
      try { await env.DB.prepare("INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), "media.video_generated", "pruna-p-video-5s-draft", new Date().toISOString()).run(); }
      catch (auditError) { console.warn("Video generation audit failed", auditError); }
      return json({ ok: true, type: "video", videoUrl, provider: "cloudflare-pruna", durationSeconds: 5, estimatedCostUsd: 0.025 });
    } catch (error) {
      console.error("OCTOPUS video generation failed", error);
      return json({ error: "تعذر توليد الفيديو عبر Cloudflare. تحقق من إتاحة النموذج وحصة الحساب." }, 503);
    }
  }

  if (request.method === "POST" && url.pathname === "/v1/integrations/chatmalik/brain-health") {
    if (!(await authorized(request, env)) && !(await validAdminSession(request, env))) return json({ ok: false, connected: false, stage: "octopus_auth" }, 401);
    if (!env.CHATMALIK_BRAIN_TOKEN) return json({ ok: false, connected: false, stage: "secret_missing", error: "ChatMALIK brain token is not configured in OCTOPUS." }, 503);
    try {
      const upstream = await fetch("https://qitjxsofexftxrrkdvom.supabase.co/functions/v1/octopus-brain", {
        method: "POST",
        headers: { authorization: "Bearer " + env.CHATMALIK_BRAIN_TOKEN, "content-type": "application/json" },
        body: JSON.stringify({ health_check: true }),
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      });
      const payload = await upstream.json().catch(() => ({}));
      const connected = upstream.ok && payload?.ok === true && payload?.service === "ChatMALIK";
      return json({ ok: connected, connected, service: "ChatMALIK", stage: connected ? "ready" : "upstream", upstreamStatus: upstream.status, capabilities: payload?.capabilities ?? [] }, connected ? 200 : 502);
    } catch (error) {
      console.error("ChatMALIK brain health check failed", error);
      return json({ ok: false, connected: false, stage: "upstream_fetch" }, 502);
    }
  }

  if (request.method === "POST" && url.pathname === "/v1/chat") {
    let body: any;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 4000) return json({ error: "اكتب رسالة لا تتجاوز 4000 حرف." }, 400);
    const mediaRequest = detectMediaRequest(message);
    if (mediaRequest) {
      return json({
        ok: true,
        answer: mediaRequest.type === "image"
          ? "فهمت طلبك. سأرسل وصف الصورة إلى مولّد OCTOPUS الآن."
          : "فهمت طلب الفيديو. هذا الطلب قد يترتب عليه رسم؛ سأطلب موافقتك قبل التنفيذ.",
        toolRequest: { type: mediaRequest.type, prompt: mediaRequest.prompt, requiresConfirmation: mediaRequest.type === "video" },
        brain: "chatmalik+octopus-tools",
      });
    }
    const history = Array.isArray(body?.history) ? body.history.slice(-12) : [];
    const safeHistory = history
      .filter((item: any) => item && (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" && item.content.length > 0 && item.content.length <= 4000)
      .map((item: any) => ({ role: item.role, content: item.content }));
    const systemPrompt = [
      "أنت OCTOPUS AI، المساعد المركزي لمنظومة مشاريع المستخدم. تحدث بالعربية عندما يكتب بالعربية، وكن عملياً ومباشراً.",
      "المشاريع المعروفة: ChatMALIK، OMNIVEX، MAKSA ARAB، WOW MARKET، SYRIA REAL ESTATE. لكل مشروع قاعدة بياناته وخدماته المستقلة.",
      "دورك الحالي هو الحوار والتخطيط وشرح حالة النظام. لا تدّع أنك نفذت تعديلاً أو نشرت تطبيقاً أو اختبرت اتصالاً ما لم تؤكد لك أداة ذلك في هذه المحادثة.",
      "لا تطلب كلمات مرور أو مفاتيح API أو رموز سرية، ولا تعرض أسراراً. لا تنفذ أو توصي بعمليات حذف أو نشر أو دفع أو تغييرات إدارية دون موافقة بشرية صريحة.",
      "إذا سُئلت عن حالة حية لا تملك بياناتها، وضّح أنك لا تستطيع التحقق منها من هذه المحادثة ولا تخمّن.",
      "لا تزعم أن لديك وصولاً إلى ملفات أو حسابات أو أدوات غير موصولة فعلياً."
    ].join("\n");
    if (env.CHATMALIK_BRAIN_TOKEN) {
      const requestId = crypto.randomUUID();
      try {
        const upstream = await fetch("https://qitjxsofexftxrrkdvom.supabase.co/functions/v1/octopus-brain", {
          method: "POST",
          headers: { authorization: "Bearer " + env.CHATMALIK_BRAIN_TOKEN, "content-type": "application/json" },
          body: JSON.stringify({ request_id: requestId, message, history: safeHistory }),
          redirect: "manual",
          signal: AbortSignal.timeout(55000),
        });
        const payload = await upstream.json().catch(() => ({}));
        if (upstream.ok && payload?.ok === true && typeof payload.answer === "string" && payload.answer.trim()) {
          try {
            await env.DB.prepare("INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)")
              .bind(crypto.randomUUID(), "chatmalik.brain_answered", requestId, new Date().toISOString()).run();
          } catch (auditError) { console.warn("ChatMALIK brain audit write failed", auditError); }
          return json({ ok: true, answer: payload.answer, brain: "chatmalik", provider: payload.provider ?? "unknown", request_id: requestId });
        }
        console.warn("ChatMALIK brain returned non-success; using local fallback", { requestId, status: upstream.status, code: payload?.code });
      } catch (error) {
        console.warn("ChatMALIK brain unavailable; using local fallback", error);
      }
    }

    try {
      const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
        messages: [{ role: "system", content: systemPrompt }, ...safeHistory, { role: "user", content: message }],
        max_tokens: 900,
        temperature: 0.55
      });
      const answer = typeof result?.response === "string"
        ? result.response
        : (typeof result?.choices?.[0]?.message?.content === "string" ? result.choices[0].message.content : "");
      if (!answer.trim()) {
        console.error("OCTOPUS AI returned an empty or unsupported response shape");
        return json({ error: "لم يصل رد مفهوم من نموذج الذكاء الاصطناعي. حاول مجدداً." }, 502);
      }
      try {
        await env.DB.prepare("INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)")
          .bind(crypto.randomUUID(), "chat.message", "octopus-chat", new Date().toISOString()).run();
      } catch (auditError) { console.warn("OCTOPUS chat audit write failed", auditError); }
      return json({ ok: true, answer, model: "@cf/google/gemma-4-26b-a4b-it" });
    } catch (error) {
      console.error("OCTOPUS AI inference failed", error);
      return json({ error: "خدمة الذكاء الاصطناعي غير متاحة حالياً. قد تكون الحصة المجانية اليومية قد انتهت أو أن ربط Workers AI لم يتفعّل بعد." }, 503);
    }
  }

  if (request.method === "GET" && url.pathname === "/v1/integrations") {
    const activeIntegrations: string[] = [];
    const unverifiedIntegrations = integrationBlueprints
      .filter((item) => item.state === "gateway_implemented_unverified")
      .map((item) => item.id);
    const pendingIntegrations = integrationBlueprints
      .filter((item) => item.state !== "gateway_implemented_unverified")
      .map((item) => item.id);
    return json({
      status: unverifiedIntegrations.length ? "gateway_routes_implemented_unverified" : "blueprint_only",
      gatewayRoutesImplemented: unverifiedIntegrations.length > 0,
      liveRoutingEnabled: false,
      liveRoutingVerified: false,
      activeIntegrations,
      unverifiedIntegrations,
      pendingIntegrations,
      integrations: integrationBlueprints,
    });
  }

  if (request.method === "GET" && url.pathname === "/v1/integrations/contract") {
    return json(armAdapterContract);
  }

  if (request.method === "GET" && url.pathname === "/v1/arms") {
    const result = await env.DB.prepare(
      "SELECT id, name, base_url AS baseUrl, capabilities_json, status, created_at AS createdAt FROM arms ORDER BY created_at DESC"
    ).all<Record<string, unknown>>();
    const arms = (result.results ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      baseUrl: row.baseUrl,
      capabilities: JSON.parse(String(row.capabilities_json ?? "[]")),
      status: row.status,
      createdAt: row.createdAt,
    }));
    return json({ arms });
  }

  if (request.method === "POST" && url.pathname === "/v1/arms") {
    let body: any;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    let parsedUrl: URL | null = null;
    if (typeof body?.baseUrl === "string") {
      try { parsedUrl = new URL(body.baseUrl); } catch { parsedUrl = null; }
    }
    const validCapabilities = body?.capabilities === undefined ||
      (Array.isArray(body.capabilities) && body.capabilities.length <= 30 &&
        body.capabilities.every((x: unknown) => typeof x === "string" && x.trim().length >= 1 && x.trim().length <= 60));
    if (!body || name.length < 2 || name.length > 100 ||
        !parsedUrl || parsedUrl.protocol !== "https:" || !parsedUrl.hostname ||
        parsedUrl.username !== "" || parsedUrl.password !== "" ||
        (body.id !== undefined && (typeof body.id !== "string" || !/^[a-z0-9-]{2,64}$/.test(body.id))) ||
        !validCapabilities) {
      return json({ error: "Invalid arm registration. Provide a name, valid HTTPS baseUrl and up to 30 capabilities." }, 400);
    }
    const id = body.id ?? createArmId(name, crypto.randomUUID());
    const arm: Arm = {
      id,
      name,
      baseUrl: parsedUrl.toString().replace(/\/$/, ""),
      capabilities: (body.capabilities ?? []).map((x: string) => x.trim()),
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    try {
      await env.DB.batch([
        env.DB.prepare(
          "INSERT INTO arms (id, name, base_url, capabilities_json, status, created_at) VALUES (?, ?, ?, ?, ?, ?)"
        ).bind(arm.id, arm.name, arm.baseUrl, JSON.stringify(arm.capabilities), arm.status, arm.createdAt),
        env.DB.prepare(
          "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
        ).bind(crypto.randomUUID(), "arm.registered", arm.id, new Date().toISOString()),
      ]);
    } catch {
      return json({ error: "Arm could not be saved or audited. Check whether its ID is already registered." }, 409);
    }
    return json({ arm, note: "Registered as pending; live routing is not enabled." }, 201);
  }

  if (request.method === "POST" && url.pathname === "/v1/app-factory/brief") {
    let body: any;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }
    if (!body || typeof body.idea !== "string" || body.idea.trim().length < 10 || body.idea.length > 5000) {
      return json({ error: "Provide an idea between 10 and 5000 characters." }, 400);
    }
    return json({
      status: "brief_only",
      language: typeof body.language === "string" ? body.language : "ar",
      idea: body.idea.trim(),
      sections: ["problem", "target_users", "core_features", "user_flows", "data_and_integrations", "security", "testing", "deployment_plan"],
      approvalRequiredBefore: ["code_generation", "production_deployment", "paid_services"],
    });
  }

  if (request.method === "GET" && url.pathname === "/v1/audit") {
    const result = await env.DB.prepare(
      "SELECT id, action, subject, at FROM audit_events ORDER BY at DESC LIMIT 100"
    ).all();
    return json({ events: result.results ?? [] });
  }

  return json({ error: "Not found" }, 404);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env).catch((error) => {
      console.error("OCTOPUS request failed", error);
      return json({ error: "Internal server error" }, 500);
    });
  },
};
