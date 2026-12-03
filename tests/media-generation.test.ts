import { describe, expect, it, vi } from "vitest";
import worker from "../worker/index";

class AuditStatement {
  constructor(private readonly events: Array<Record<string, unknown>>) {}
  bind(...values: unknown[]) {
    const [id, action, subject, at] = values;
    this.events.push({ id, action, subject, at });
    return this;
  }
  async run() { return {}; }
}
class TestD1 {
  events: Array<Record<string, unknown>> = [];
  prepare(_sql: string) { return new AuditStatement(this.events); }
}

const makeEnv = () => ({
  DB: new TestD1(),
  OCTOPUS_API_TOKEN: "media-test-token",
  AI: {
    run: vi.fn(async (model: string) => {
      if (model === "@cf/black-forest-labs/flux-1-schnell") return { image: "aGVsbG8=" };
      if (model === "pruna/p-video") return { result: { video: "https://media.example.test/generated.mp4" } };
      throw new Error("Unexpected model: " + model);
    }),
  },
});
const post = (path: string, body: unknown, ip: string) =>
  new Request("https://octopus.test" + path, {
    method: "POST",
    headers: {
      authorization: "Bearer media-test-token",
      "content-type": "application/json",
      "cf-connecting-ip": ip,
    },
    body: JSON.stringify(body),
  });

describe("OCTOPUS media generation routes", () => {
  it("requires authentication before generating media", async () => {
    const runtime = makeEnv();
    const response = await worker.fetch(new Request("https://octopus.test/v1/media/image", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.71" },
      body: JSON.stringify({ prompt: "A peaceful mountain landscape" }),
    }), runtime);
    expect(response.status).toBe(401);
    expect(runtime.AI.run).not.toHaveBeenCalled();
  });

  it("generates an image through the Workers AI binding and records an audit event", async () => {
    const runtime = makeEnv();
    const response = await worker.fetch(post("/v1/media/image", {
      prompt: "A peaceful mountain landscape at sunrise",
    }, "198.51.100.72"), runtime);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      type: "image",
      mimeType: "image/jpeg",
      dataUri: "data:image/jpeg;base64,aGVsbG8=",
      provider: "cloudflare-flux",
    });
    expect(runtime.AI.run).toHaveBeenCalledWith("@cf/black-forest-labs/flux-1-schnell", {
      prompt: "A peaceful mountain landscape at sunrise",
      steps: 4,
    });
    expect(runtime.DB.events[0]).toMatchObject({ action: "media.image_generated" });
  });

  it("does not call the paid video model without explicit consent", async () => {
    const runtime = makeEnv();
    const response = await worker.fetch(post("/v1/media/video", {
      prompt: "A cinematic five-second ocean scene",
      confirm_paid: false,
    }, "198.51.100.73"), runtime);
    expect(response.status).toBe(402);
    expect(await response.json()).toMatchObject({ error: "يلزم تأكيد تكلفة الفيديو قبل التنفيذ." });
    expect(runtime.AI.run).not.toHaveBeenCalled();
    expect(runtime.DB.events).toHaveLength(0);
  });

  it("generates a five-second video only after explicit consent", async () => {
    const runtime = makeEnv();
    const response = await worker.fetch(post("/v1/media/video", {
      prompt: "A cinematic five-second ocean scene",
      confirm_paid: true,
    }, "198.51.100.74"), runtime);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      type: "video",
      videoUrl: "https://media.example.test/generated.mp4",
      provider: "cloudflare-pruna",
      durationSeconds: 5,
      estimatedCostUsd: 0.025,
    });
    expect(runtime.AI.run).toHaveBeenCalledWith("pruna/p-video", {
      prompt: "A cinematic five-second ocean scene",
      duration: 5,
      resolution: "720p",
      aspect_ratio: "16:9",
      draft: true,
    });
    expect(runtime.DB.events[0]).toMatchObject({ action: "media.video_generated" });
  });
});
