import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../worker/index";

class FakeStatement {
  private values: unknown[] = [];
  constructor(private sql: string, private db: FakeD1) {}
  bind(...values: unknown[]) { this.values = values; return this; }
  async run() {
    if (this.sql.startsWith("INSERT INTO arms")) {
      const [id, name, baseUrl, capabilities, status, createdAt] = this.values;
      if (this.db.arms.has(String(id))) throw new Error("duplicate");
      this.db.arms.set(String(id), { id, name, baseUrl, capabilities_json: capabilities, status, createdAt });
    } else if (this.sql.startsWith("INSERT INTO audit_events")) {
      const [id, action, subject, at] = this.values;
      this.db.events.unshift({ id, action, subject, at });
    }
    return {};
  }
  async all<T>() {
    if (this.sql.includes("FROM arms")) return { results: [...this.db.arms.values()] as T[] };
    return { results: this.db.events as T[] };
  }
}
class FakeD1 {
  arms = new Map<string, Record<string, unknown>>();
  events: Record<string, unknown>[] = [];
  prepare(sql: string) { return new FakeStatement(sql, this); }
  async batch(statements: FakeStatement[]) {
    const armsBefore = new Map(this.arms);
    const eventsBefore = [...this.events];
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      return results;
    } catch (error) {
      this.arms = armsBefore;
      this.events = eventsBefore;
      throw error;
    }
  }
}
const env = () => ({ DB: new FakeD1(), OCTOPUS_API_TOKEN: "test-secret-token" });
const request = (path: string, options: RequestInit = {}, ip = "198.51.100.10") =>
  new Request("https://octopus.test" + path, {
    ...options,
    headers: { "cf-connecting-ip": ip, ...(options.headers ?? {}) },
  });
const auth = { authorization: "Bearer test-secret-token" };

describe("OCTOPUS Cloudflare Worker", () => {
  it("serves a public health check", async () => {
    const response = await worker.fetch(request("/health"), env());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, runtime: "cloudflare-workers" });
  });

  it("protects private endpoints with the bearer token", async () => {
    const response = await worker.fetch(request("/v1/arms"), env());
    expect(response.status).toBe(401);
  });

  it("validates HTTPS URLs and rejects malformed registration", async () => {
    const response = await worker.fetch(request("/v1/arms", {
      method: "POST", headers: auth, body: JSON.stringify({ name: "Test arm", baseUrl: "https://", capabilities: [] }),
    }, "198.51.100.11"), env());
    expect(response.status).toBe(400);
  });

  it("registers Arabic-named arms with a valid ID and persists an audit event", async () => {
    const runtime = env();
    const response = await worker.fetch(request("/v1/arms", {
      method: "POST",
      headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ name: "مكسب عرب", baseUrl: "https://example.com/api", capabilities: ["trade"] }),
    }, "198.51.100.12"), runtime);
    expect(response.status).toBe(201);
    const data = await response.json() as { arm: { id: string } };
    expect(data.arm.id).toMatch(/^[a-z0-9-]{2,64}$/);
    expect((runtime.DB as FakeD1).arms.size).toBe(1);
    expect((runtime.DB as FakeD1).events).toHaveLength(1);
  });


  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("forwards ChatMALIK requests using only the delegated user session", async () => {
    const runtime = env();
    const upstreamFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).authorization).toBe("Bearer delegated-user-jwt");
      expect((init?.headers as Record<string, string>).apikey).toBe("sb_publishable_QP4lSFt3-eSpMTTcOhReMw_2AMZn8U8");
      return new Response(JSON.stringify({ reply: "مرحباً" }), {
        status: 200, headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", upstreamFetch);
    const response = await worker.fetch(request("/v1/integrations/chatmalik/execute", {
      method: "POST",
      headers: {
        authorization: "Bearer delegated-user-jwt",
        origin: "https://ramrostom507-eng.github.io",
        "content-type": "application/json",
      },
      body: JSON.stringify({ conversation_id: "123e4567-e89b-42d3-a456-426614174000", reply_language: "ar", attachments: [] }),
    }, "198.51.100.31"), runtime);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-octopus-arm")).toBe("chatmalik");
    expect(response.headers.get("access-control-allow-origin")).toBe("https://ramrostom507-eng.github.io");
    expect(await response.json()).toEqual({ reply: "مرحباً" });
    expect(upstreamFetch).toHaveBeenCalledTimes(1);
    expect((runtime.DB as FakeD1).events[0]).toMatchObject({
      action: "chatmalik.request_forwarded",
      subject: "http:200",
    });
  });

  it("rejects ChatMALIK gateway calls without a delegated user token", async () => {
    const response = await worker.fetch(request("/v1/integrations/chatmalik/execute", {
      method: "POST",
      headers: { origin: "https://ramrostom507-eng.github.io", "content-type": "application/json" },
      body: JSON.stringify({ conversation_id: "123e4567-e89b-42d3-a456-426614174000" }),
    }, "198.51.100.32"), env());
    expect(response.status).toBe(401);
  });

  it("rejects unapproved browser origins on the ChatMALIK gateway", async () => {
    const response = await worker.fetch(request("/v1/integrations/chatmalik/execute", {
      method: "POST",
      headers: {
        authorization: "Bearer delegated-user-jwt",
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({ conversation_id: "123e4567-e89b-42d3-a456-426614174000" }),
    }, "198.51.100.33"), env());
    expect(response.status).toBe(403);
  });

  it("answers ChatMALIK CORS preflight for approved app origins", async () => {
    const response = await worker.fetch(request("/v1/integrations/chatmalik/execute", {
      method: "OPTIONS",
      headers: { origin: "https://ramrostom507-eng.github.io" },
    }, "198.51.100.34"), env());
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-methods")).toBe("POST, OPTIONS");
  });

  it("forwards OMNIVEX AI requests using only the delegated user session", async () => {
    const runtime = env();
    const upstreamFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).authorization).toBe("Bearer omnivex-user-jwt");
      expect((init?.headers as Record<string, string>).apikey).toBe("sb_publishable_YE7YY3zHSsYiqiuAt3v2wQ_kPYCOgB3");
      return new Response(JSON.stringify({ answer: "تحليل تجريبي", citations: [] }), {
        status: 200, headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", upstreamFetch);
    const response = await worker.fetch(request("/v1/integrations/omnivex/execute", {
      method: "POST",
      headers: {
        authorization: "Bearer omnivex-user-jwt",
        origin: "https://ramrostom507-eng.github.io",
        "content-type": "application/json",
      },
      body: JSON.stringify({ prompt: "حلل سوق الأجهزة المنزلية", mode: "business_analysis" }),
    }, "198.51.100.35"), runtime);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-octopus-arm")).toBe("omnivex");
    expect(await response.json()).toMatchObject({ answer: "تحليل تجريبي" });
    expect(upstreamFetch).toHaveBeenCalledTimes(1);
    expect((runtime.DB as FakeD1).events[0]).toMatchObject({
      action: "omnivex.ai_forwarded",
      subject: "http:200",
    });
  });

  it("rejects malformed OMNIVEX payloads before contacting Supabase", async () => {
    const upstreamFetch = vi.fn();
    vi.stubGlobal("fetch", upstreamFetch);
    const response = await worker.fetch(request("/v1/integrations/omnivex/execute", {
      method: "POST",
      headers: {
        authorization: "Bearer omnivex-user-jwt",
        origin: "https://ramrostom507-eng.github.io",
        "content-type": "application/json",
      },
      body: JSON.stringify({ prompt: " " }),
    }, "198.51.100.36"), env());
    expect(response.status).toBe(400);
    expect(upstreamFetch).not.toHaveBeenCalled();
  });

  it("answers OMNIVEX CORS preflight for approved app origins", async () => {
    const response = await worker.fetch(request("/v1/integrations/omnivex/execute", {
      method: "OPTIONS",
      headers: { origin: "https://ramrostom507-eng.github.io" },
    }, "198.51.100.37"), env());
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-methods")).toBe("POST, OPTIONS");
  });

  it("forwards MAKSA ARAB AI requests using only the delegated user session", async () => {
    const runtime = env();
    const upstreamFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).authorization).toBe("Bearer maksa-user-jwt");
      expect((init?.headers as Record<string, string>).apikey).toBe("sb_publishable_Iwd05yggg2IZUPJrnY3L6w_WoIJgERM");
      return new Response(JSON.stringify({ answer: "إجابة مكسب الذكي", sources: [] }), {
        status: 200, headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", upstreamFetch);
    const response = await worker.fetch(request("/v1/integrations/maksa-arab/execute", {
      method: "POST",
      headers: {
        authorization: "Bearer maksa-user-jwt",
        origin: "https://ramrostom507-eng.github.io",
        "content-type": "application/json",
      },
      body: JSON.stringify({ question: "ما أفضل الأسواق لتصدير زيت الزيتون؟", language: "ar", platform: "MAKSA ARAB" }),
    }, "198.51.100.38"), runtime);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-octopus-arm")).toBe("maksa-arab");
    expect(await response.json()).toMatchObject({ answer: "إجابة مكسب الذكي" });
    expect(upstreamFetch).toHaveBeenCalledTimes(1);
    expect((runtime.DB as FakeD1).events[0]).toMatchObject({
      action: "maksa.ai_forwarded",
      subject: "http:200",
    });
  });

  it("serves only approved WOW MARKET catalog fields through the public gateway", async () => {
    const runtime = env();
    const upstreamFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("status")).toBe("eq.approved");
      expect(url.searchParams.get("select")).toBe("id,title,category,description,price,image_url,created_at");
      expect(url.searchParams.get("limit")).toBe("100");
      expect((init?.headers as Record<string, string>).apikey).toBe("sb_publishable_U1aejuWQ9ekHWxax0LRp8g_93U6nMxw");
      return new Response(JSON.stringify([{ id: "p1", title: "منتج معتمد", status: "approved" }]), {
        status: 200, headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", upstreamFetch);
    const response = await worker.fetch(request("/v1/integrations/wow-market/catalog", {
      method: "GET",
      headers: { origin: "https://ramrostom507-eng.github.io" },
    }, "198.51.100.39"), runtime);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-octopus-arm")).toBe("wow-market");
    expect(await response.json()).toMatchObject([{ id: "p1", title: "منتج معتمد" }]);
    expect(upstreamFetch).toHaveBeenCalledTimes(1);
    expect((runtime.DB as FakeD1).events[0]).toMatchObject({
      action: "wow_market.catalog_read",
      subject: "http:200",
    });
  });

  it("serves only approved Syria real-estate listings through the public gateway", async () => {
    const runtime = env();
    const upstreamFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/rest/v1/listings");
      expect(url.searchParams.get("status")).toBe("eq.approved");
      expect(url.searchParams.get("select")).toBe("*,listing_media(id,media_type,storage_path,alt_text,sort_order)");
      expect(url.searchParams.get("limit")).toBe("200");
      expect((init?.headers as Record<string, string>).apikey).toBe("sb_publishable_f0mnZcJCJFGQaASQx-Q4yw_5z-hSVWL");
      return new Response(JSON.stringify([{ id: "listing-1", title: "شقة معتمدة", status: "approved" }]), {
        status: 200, headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", upstreamFetch);
    const response = await worker.fetch(request("/v1/integrations/syria-real-estate/listings", {
      method: "GET",
      headers: { origin: "https://ramrostom507-eng.github.io" },
    }, "198.51.100.40"), runtime);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-octopus-arm")).toBe("syria-real-estate");
    expect(await response.json()).toMatchObject([{ id: "listing-1", title: "شقة معتمدة" }]);
    expect(upstreamFetch).toHaveBeenCalledTimes(1);
    expect((runtime.DB as FakeD1).events[0]).toMatchObject({
      action: "syria_real_estate.approved_listings_read",
      subject: "http:200",
    });
  });

  it("exposes the five-arm inventory only to authenticated callers", async () => {
    const runtime = env();
    const denied = await worker.fetch(request("/v1/integrations"), runtime);
    expect(denied.status).toBe(401);

    const response = await worker.fetch(request("/v1/integrations", { headers: auth }, "198.51.100.21"), runtime);
    expect(response.status).toBe(200);
    const data = await response.json() as { status: string; liveRoutingEnabled: boolean; activeIntegrations: string[]; pendingIntegrations: string[]; integrations: Array<{ id: string; state: string }> };
    expect(data.status).toBe("partial_live");
    expect(data.liveRoutingEnabled).toBe(true);
    expect(data.activeIntegrations).toEqual(["chatmalik", "omnivex", "maksa-arab", "wow-market", "syria-real-estate"]);
    expect(data.pendingIntegrations).toEqual([]);
    expect(data.integrations.map((arm) => arm.id)).toEqual([
      "chatmalik", "omnivex", "maksa-arab", "wow-market", "syria-real-estate"
    ]);
    expect(data.integrations.find((arm) => arm.id === "chatmalik")?.state).toBe("gateway_live");
    expect(data.integrations.find((arm) => arm.id === "omnivex")?.state).toBe("gateway_live");
    expect(data.integrations.find((arm) => arm.id === "maksa-arab")?.state).toBe("gateway_live");
    expect(data.integrations.find((arm) => arm.id === "wow-market")?.state).toBe("gateway_live");
    expect(data.integrations.find((arm) => arm.id === "syria-real-estate")?.state).toBe("gateway_live");
    expect(data.integrations.every((arm) => arm.state === "gateway_live")).toBe(true);
  });

  it("serves the shared adapter contract without enabling live execution", async () => {
    const response = await worker.fetch(request("/v1/integrations/contract", { headers: auth }, "198.51.100.22"), env());
    expect(response.status).toBe(200);
    const contract = await response.json() as { version: string; endpoints: Record<string, unknown>; rules: string[] };
    expect(contract.version).toBe("1.0");
    expect(contract.endpoints).toHaveProperty("health");
    expect(contract.endpoints).toHaveProperty("manifest");
    expect(contract.endpoints).toHaveProperty("execute");
    expect(contract.rules.some((rule) => rule.includes("human approval"))).toBe(true);
  });

  it("returns 429 after the per-isolate request threshold", async () => {
    const runtime = env();
    let response: Response | undefined;
    for (let i = 0; i < 61; i++) {
      response = await worker.fetch(request("/v1/arms", {}, "198.51.100.13"), runtime);
    }
    expect(response?.status).toBe(429);
    expect(response?.headers.get("retry-after")).toBe("60");
  });
});
