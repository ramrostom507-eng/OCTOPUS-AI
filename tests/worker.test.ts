import { describe, expect, it } from "vitest";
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
