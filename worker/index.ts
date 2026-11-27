import { dashboardHtml } from "../src/dashboard";

interface Env {
  DB: D1Database;
  OCTOPUS_API_TOKEN: string;
}

type Arm = {
  id: string;
  name: string;
  baseUrl: string;
  capabilities: string[];
  status: string;
  createdAt: string;
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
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

async function audit(env: Env, action: string, subject: string) {
  await env.DB.prepare(
    "INSERT INTO audit_events (id, action, subject, at) VALUES (?, ?, ?, ?)"
  ).bind(crypto.randomUUID(), action, subject, new Date().toISOString()).run();
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/") {
    return new Response(dashboardHtml, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }
  if (request.method === "GET" && url.pathname === "/health") {
    return json({ ok: true, service: "octopus-core", runtime: "cloudflare-workers", version: "0.2.0" });
  }

  if (!url.pathname.startsWith("/v1/")) return json({ error: "Not found" }, 404);
  if (!(await authorized(request, env))) {
    return json({ error: env.OCTOPUS_API_TOKEN ? "Unauthorized" : "Server token is not configured" }, env.OCTOPUS_API_TOKEN ? 401 : 503);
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
    if (!body || typeof body.name !== "string" || body.name.trim().length < 2 || body.name.length > 100 ||
        typeof body.baseUrl !== "string" || !/^https:\/\//i.test(body.baseUrl) ||
        (body.id !== undefined && (typeof body.id !== "string" || !/^[a-z0-9-]{2,64}$/.test(body.id))) ||
        (body.capabilities !== undefined && (!Array.isArray(body.capabilities) || body.capabilities.length > 30 ||
          body.capabilities.some((x: unknown) => typeof x !== "string" || x.length < 1 || x.length > 60)))) {
      return json({ error: "Invalid arm registration. Provide a name, HTTPS baseUrl and up to 30 capabilities." }, 400);
    }
    const id = body.id ?? body.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const arm: Arm = {
      id,
      name: body.name.trim(),
      baseUrl: body.baseUrl,
      capabilities: body.capabilities ?? [],
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    try {
      await env.DB.prepare(
        "INSERT INTO arms (id, name, base_url, capabilities_json, status, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(arm.id, arm.name, arm.baseUrl, JSON.stringify(arm.capabilities), arm.status, arm.createdAt).run();
    } catch {
      return json({ error: "Arm could not be saved. Check whether its ID is already registered." }, 409);
    }
    await audit(env, "arm.registered", arm.id);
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
      idea: body.idea,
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
