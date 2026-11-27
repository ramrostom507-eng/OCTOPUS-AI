import type { FastifyRequest, FastifyReply } from "fastify";
export async function requireToken(request: FastifyRequest, reply: FastifyReply) {
 const expected = process.env.OCTOPUS_API_TOKEN;
 if (!expected) return reply.code(503).send({ error: "Server authentication is not configured" });
 const header = request.headers.authorization ?? "";
 const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
 if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return reply.code(401).send({ error: "Unauthorized" });
}
function timingSafeEqual(a: string, b: string): boolean {
 let diff = a.length ^ b.length; const length = Math.max(a.length, b.length);
 for (let i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
 return diff === 0;
}
