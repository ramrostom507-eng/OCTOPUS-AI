import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireToken } from "./auth.js";
import { store } from "./store.js";
import { dashboardHtml } from "./dashboard.js";
import { createArmId } from "./arm-id.js";
const app = Fastify({ logger: true });
const armSchema = z.object({ id: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/).optional(), name: z.string().min(2).max(100), baseUrl: z.string().url().refine((value) => { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }, "HTTPS URL required"), capabilities: z.array(z.string().trim().min(1).max(60)).max(30).default([]) });
app.get("/", async (_request, reply) => reply.type("text/html; charset=utf-8").send(dashboardHtml));
app.get("/health", async () => ({ ok: true, service: "octopus-core", version: "0.3.0" }));
app.get("/v1/arms", { preHandler: requireToken }, async () => ({ arms: store.listArms() }));
app.post("/v1/arms", { preHandler: requireToken }, async (request, reply) => {
 const parsed = armSchema.safeParse(request.body);
 if (!parsed.success) return reply.code(400).send({ error: "Invalid arm registration", details: parsed.error.flatten() });
 const d = parsed.data;
 const arm = store.addArm({ id: d.id ?? createArmId(d.name, randomUUID()), name: d.name.trim(), baseUrl: d.baseUrl.replace(/\/$/, ""), capabilities: d.capabilities, status: "pending", createdAt: new Date().toISOString() });
 store.addEvent({ id: randomUUID(), action: "arm.registered", subject: arm.id, at: new Date().toISOString() });
 return reply.code(201).send({ arm, note: "Registered as pending; live routing is not implemented yet." });
});
app.post("/v1/app-factory/brief", { preHandler: requireToken }, async (request, reply) => {
 const parsed = z.object({ idea: z.string().trim().min(10).max(5000), language: z.string().default("ar") }).safeParse(request.body);
 if (!parsed.success) return reply.code(400).send({ error: "Provide an idea of at least 10 characters", details: parsed.error.flatten() });
 return { status: "brief_only", language: parsed.data.language, idea: parsed.data.idea, sections: ["problem","target_users","core_features","user_flows","data_and_integrations","security","testing","deployment_plan"], approvalRequiredBefore: ["code_generation","production_deployment","paid_services"] };
});
app.get("/v1/audit", { preHandler: requireToken }, async () => ({ events: store.listEvents() }));
const port = Number(process.env.PORT ?? 8080); const host = process.env.HOST ?? "0.0.0.0";
app.listen({ port, host }).catch((error) => { app.log.error(error); process.exit(1); });
