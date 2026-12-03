import { readFile } from "node:fs/promises";
import Fastify from "fastify";
import { z } from "zod";
import type { TextTranslationProvider } from "./provider.js";
import { UnconfiguredTranslationProvider } from "./provider.js";
import { createHash } from "node:crypto";
import { IdempotencyKeyConflictError } from "./idempotency.js";
import type { IdentityStore } from "./identity.js";
import type { AuthGateway } from "./auth.js";
const translationSchema=z.object({text:z.string().trim().min(1).max(10_000),sourceLanguage:z.string().trim().min(2).max(20).optional(),targetLanguage:z.string().trim().min(2).max(20)}).strict();
const createKeySchema=z.object({label:z.string().trim().min(1).max(80)}).strict();
const authSchema=z.object({email:z.string().trim().email().max(254),password:z.string().min(8).max(128)}).strict();
const keyIdSchema=z.string().uuid();
const supportedLanguages=[{code:"ar",name:"العربية"},{code:"de",name:"Deutsch"},{code:"en",name:"English"},{code:"es",name:"Español"},{code:"fr",name:"Français"},{code:"tr",name:"Türkçe"}] as const;
function bearerToken(header:string|undefined):string|null { if(!header)return null; return /^Bearer\s+([^\s]+)$/i.exec(header)?.[1]??null; }
export function buildApp(provider:TextTranslationProvider=new UnconfiguredTranslationProvider(),identity?:IdentityStore,authGateway?:AuthGateway) {
 const app=Fastify({logger:true,bodyLimit:64*1024}); const page=readFile(new URL("../public/index.html",import.meta.url),"utf8");
 app.get("/",async(_request,reply)=>{try{return reply.type("text/html; charset=utf-8").send(await page);}catch{return reply.code(500).send({error:"WEB_CLIENT_UNAVAILABLE"});}});
 app.get("/health",async()=>({ok:true,service:"wateel-translate-api",version:"0.3.0",translationProviderConfigured:provider.configured,identityConfigured:Boolean(identity)}));
 app.get("/v1/languages",async()=>({languages:supportedLanguages}));
 app.post("/v1/auth/signup",async(request,reply)=>{
  if(!authGateway)return reply.code(503).send({error:"AUTH_NOT_CONFIGURED"});
  const parsed=authSchema.safeParse(request.body);if(!parsed.success)return reply.code(400).send({error:"INVALID_AUTH_REQUEST"});
  try {
   const result=await authGateway.signUp(parsed.data.email,parsed.data.password);
   return reply.code(201).send(result.needsEmailConfirmation
    ? {status:"confirmation_required",message:"Check your email to confirm the account, then sign in."}
    : {status:"authenticated",accessToken:result.accessToken,expiresIn:result.expiresIn,userEmail:result.userEmail});
  } catch {request.log.warn("Supabase sign-up request failed");return reply.code(400).send({error:"SIGN_UP_FAILED",message:"Could not create the account. Check the details or try signing in."});}
 });
 app.post("/v1/auth/signin",async(request,reply)=>{
  if(!authGateway)return reply.code(503).send({error:"AUTH_NOT_CONFIGURED"});
  const parsed=authSchema.safeParse(request.body);if(!parsed.success)return reply.code(400).send({error:"INVALID_AUTH_REQUEST"});
  try {
   const result=await authGateway.signIn(parsed.data.email,parsed.data.password);
   return {status:"authenticated",accessToken:result.accessToken,expiresIn:result.expiresIn,userEmail:result.userEmail};
  } catch {request.log.warn("Supabase sign-in request failed");return reply.code(401).send({error:"SIGN_IN_FAILED",message:"Email or password is incorrect, or email confirmation is still required."});}
 });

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
  if(!identity)return reply.code(503).send({error:"IDENTITY_NOT_CONFIGURED"});
  const secret=bearerToken(request.headers.authorization);
  if(!secret)return reply.code(401).send({error:"API_KEY_REQUIRED"});
  let key;
  try{key=await identity.validateApiKey(secret);}catch{request.log.error("API key validation failed");return reply.code(502).send({error:"API_KEY_VALIDATION_FAILED"});}
  if(!key)return reply.code(401).send({error:"INVALID_API_KEY"});
  if(!key.scopes.includes("translations:write"))return reply.code(403).send({error:"INSUFFICIENT_API_KEY_SCOPE"});
  const idempotencyHeader=request.headers["idempotency-key"];
  if(Array.isArray(idempotencyHeader))return reply.code(400).send({error:"INVALID_IDEMPOTENCY_KEY"});
  if(idempotencyHeader!==undefined && (typeof idempotencyHeader!=="string" || !/^[\x21-\x7E]{1,255}$/.test(idempotencyHeader)))return reply.code(400).send({error:"INVALID_IDEMPOTENCY_KEY"});
  const idempotencyKeyHash=typeof idempotencyHeader==="string"?createHash("sha256").update(idempotencyHeader).digest("hex"):undefined;
  if(!provider.configured)return reply.code(503).send({error:"TRANSLATION_PROVIDER_NOT_CONFIGURED",message:"No translation provider has been configured."});
  let job;
  try{job=await identity.startTranslationJob(key,parsed.data.text,parsed.data.targetLanguage,parsed.data.sourceLanguage,idempotencyKeyHash);}
  catch(error){if(error instanceof IdempotencyKeyConflictError)return reply.code(409).send({error:"IDEMPOTENCY_KEY_REPLAYED",message:"This Idempotency-Key has already been used. The original response is not retained; use a new key for a new translation."});request.log.error("Translation job creation failed");return reply.code(502).send({error:"TRANSLATION_JOB_CREATE_FAILED"});}
  let reserved=false;
  try{reserved=await identity.reserveTranslationQuota(job);}catch{await identity.failTranslationJob(job,"QUOTA_RESERVATION_FAILED").catch(()=>undefined);request.log.error("Quota reservation failed");return reply.code(502).send({error:"QUOTA_RESERVATION_FAILED"});}
  if(!reserved){await identity.failTranslationJob(job,"QUOTA_NOT_AVAILABLE").catch(()=>undefined);return reply.code(429).send({error:"QUOTA_NOT_AVAILABLE",message:"This API key has no active translation quota. Configure a plan before using the translation API."});}
  let result;
  try {
    result=await provider.translateText(parsed.data);
  } catch {
    await identity.releaseTranslationQuota(job).catch(()=>undefined);
    await identity.failTranslationJob(job,"TRANSLATION_PROVIDER_FAILED").catch(()=>undefined);
    request.log.error("Translation provider failed");
    return reply.code(502).send({error:"TRANSLATION_PROVIDER_FAILED",message:"The provider could not complete the translation; the quota reservation was released where possible."});
  }
  try {
    await identity.completeTranslationJob(job,result.provider,result.translatedText);
  } catch {
    // The completion RPC may have committed before its response was lost. Never release
    // quota here: doing so could refund a successfully committed translation twice.
    request.log.error("Translation usage commit outcome is uncertain");
    return reply.code(502).send({error:"USAGE_COMMIT_OUTCOME_UNCERTAIN",message:"The translation may have completed. Check usage/job status before retrying with a new idempotency key."});
  }
  return {status:"completed",...result,usage:{units:job.units,unit:"characters"}};
 });
 return app;
}
