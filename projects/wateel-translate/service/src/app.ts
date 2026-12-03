import { readFile } from "node:fs/promises";
import Fastify from "fastify";
import { z } from "zod";
import type { TextTranslationProvider } from "./provider.js";
import { UnconfiguredTranslationProvider } from "./provider.js";
import type { IdentityStore } from "./identity.js";
const translationSchema=z.object({text:z.string().trim().min(1).max(10_000),sourceLanguage:z.string().trim().min(2).max(20).optional(),targetLanguage:z.string().trim().min(2).max(20)}).strict();
const createKeySchema=z.object({label:z.string().trim().min(1).max(80)}).strict();
const keyIdSchema=z.string().uuid();
const supportedLanguages=[{code:"ar",name:"العربية"},{code:"de",name:"Deutsch"},{code:"en",name:"English"},{code:"es",name:"Español"},{code:"fr",name:"Français"},{code:"tr",name:"Türkçe"}] as const;
function bearerToken(header:string|undefined):string|null { if(!header)return null; return /^Bearer\s+([^\s]+)$/i.exec(header)?.[1]??null; }
export function buildApp(provider:TextTranslationProvider=new UnconfiguredTranslationProvider(),identity?:IdentityStore) {
 const app=Fastify({logger:true,bodyLimit:64*1024}); const page=readFile(new URL("../public/index.html",import.meta.url),"utf8");
 app.get("/",async(_request,reply)=>{try{return reply.type("text/html; charset=utf-8").send(await page);}catch{return reply.code(500).send({error:"WEB_CLIENT_UNAVAILABLE"});}});
 app.get("/health",async()=>({ok:true,service:"wateel-translate-api",version:"0.3.0",translationProviderConfigured:provider.configured,identityConfigured:Boolean(identity)}));
 app.get("/v1/languages",async()=>({languages:supportedLanguages}));
 app.post("/v1/api-keys",async(request,reply)=>{
  if(!identity)return reply.code(503).send({error:"IDENTITY_NOT_CONFIGURED"});
  const token=bearerToken(request.headers.authorization); if(!token)return reply.code(401).send({error:"AUTHENTICATION_REQUIRED"});
  const userId=await identity.getUserId(token); if(!userId)return reply.code(401).send({error:"INVALID_SESSION"});
  const parsed=createKeySchema.safeParse(request.body); if(!parsed.success)return reply.code(400).send({error:"INVALID_API_KEY_REQUEST"});
  try {const apiKey=await identity.createApiKey(userId,parsed.data.label);return reply.code(201).send({apiKey,warning:"This secret is shown once. Copy it now; it cannot be retrieved again."});}
  catch {request.log.error("API key creation failed");return reply.code(502).send({error:"API_KEY_CREATE_FAILED"});}
 });
 app.get("/v1/api-keys",async(request,reply)=>{
  if(!identity)return reply.code(503).send({error:"IDENTITY_NOT_CONFIGURED"});
  const token=bearerToken(request.headers.authorization);if(!token)return reply.code(401).send({error:"AUTHENTICATION_REQUIRED"});
  const userId=await identity.getUserId(token);if(!userId)return reply.code(401).send({error:"INVALID_SESSION"});
  try{return {apiKeys:await identity.listApiKeys(userId)};}catch{request.log.error("API key listing failed");return reply.code(502).send({error:"API_KEY_LIST_FAILED"});}
 });
 app.delete("/v1/api-keys/:id",async(request,reply)=>{
  if(!identity)return reply.code(503).send({error:"IDENTITY_NOT_CONFIGURED"});
  const token=bearerToken(request.headers.authorization);if(!token)return reply.code(401).send({error:"AUTHENTICATION_REQUIRED"});
  const userId=await identity.getUserId(token);if(!userId)return reply.code(401).send({error:"INVALID_SESSION"});
  const parsed=keyIdSchema.safeParse((request.params as {id?:string}).id);if(!parsed.success)return reply.code(400).send({error:"INVALID_API_KEY_ID"});
  try{const revoked=await identity.revokeApiKey(userId,parsed.data);return revoked?reply.code(200).send({revoked:true}):reply.code(404).send({error:"API_KEY_NOT_FOUND"});}
  catch{request.log.error("API key revocation failed");return reply.code(502).send({error:"API_KEY_REVOKE_FAILED"});}
 });
 app.post("/v1/translations/text",async(request,reply)=>{
  const parsed=translationSchema.safeParse(request.body);
  if(!parsed.success)return reply.code(400).send({error:"INVALID_TRANSLATION_REQUEST",details:parsed.error.flatten()});
  if(!provider.configured)return reply.code(503).send({error:"TRANSLATION_PROVIDER_NOT_CONFIGURED",message:"The API is running, but no translation provider has been configured."});
  try{return {status:"completed",...await provider.translateText(parsed.data)};}
  catch{request.log.error("Translation provider request failed");return reply.code(502).send({error:"TRANSLATION_PROVIDER_ERROR",message:"The translation provider could not complete this request."});}
 });
 return app;
}
