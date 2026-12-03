import {afterEach,describe,expect,it,vi} from "vitest";
import {buildApp} from "./app.js";
import {UnconfiguredTranslationProvider,type TextTranslationProvider} from "./provider.js";
import type {IdentityStore,TranslationJob,ValidatedApiKey} from "./identity.js";

const key:ValidatedApiKey={apiKeyId:"00000000-0000-4000-8000-000000000010",userId:"00000000-0000-4000-8000-000000000001",tenantId:"00000000-0000-4000-8000-000000000002",clientAppId:"00000000-0000-4000-8000-000000000003",quotaAccountId:"00000000-0000-4000-8000-000000000004",scopes:["translations:write"]};
const job:TranslationJob={id:"00000000-0000-4000-8000-000000000005",userId:key.userId,tenantId:key.tenantId,clientAppId:key.clientAppId,quotaAccountId:key.quotaAccountId,units:5,idempotencyKey:"00000000-0000-4000-8000-000000000006"};
function makeIdentity(overrides:Partial<IdentityStore>={}):IdentityStore {
 return {
  async getUserId(token){return token==="valid-session"?key.userId:null;},
  async createApiKey(_userId,label){return {id:"key-1",label,key_prefix:"wtl_12345678",secret:"wtl_secret_once",created_at:"2026-12-03T00:00:00Z"};},
  async listApiKeys(){return [];},
  async revokeApiKey(){return true;},
  async validateApiKey(secret){return secret==="wtl_valid_key"?key:null;},
  async startTranslationJob(){return job;},
  async reserveTranslationQuota(){return true;},
  async releaseTranslationQuota(){},
  async completeTranslationJob(){},
  async failTranslationJob(){},
  ...overrides
 };
}
describe("Wateel Translate API",()=>{
 const apps:ReturnType<typeof buildApp>[]=[];
 afterEach(async()=>{await Promise.all(apps.splice(0).map(app=>app.close()));});
 it("serves Arabic-first client",async()=>{const app=buildApp();apps.push(app);const r=await app.inject({method:"GET",url:"/"});expect(r.statusCode).toBe(200);expect(r.body).toContain("WATEEL TRANSLATE");});
 it("reports health without secrets",async()=>{const app=buildApp();apps.push(app);const r=await app.inject({method:"GET",url:"/health"});expect(r.json()).toMatchObject({ok:true,service:"wateel-translate-api",translationProviderConfigured:false,identityConfigured:false});});
 it("lists languages",async()=>{const app=buildApp();apps.push(app);const r=await app.inject({method:"GET",url:"/v1/languages"});expect(r.statusCode).toBe(200);expect(r.json().languages).toEqual(expect.arrayContaining([expect.objectContaining({code:"ar"}),expect.objectContaining({code:"en"})]));});
 it("validates translation input before auth",async()=>{const app=buildApp();apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",payload:{text:"",targetLanguage:"de"}});expect(r.statusCode).toBe(400);});
 it("requires an API key for translation",async()=>{const app=buildApp(new UnconfiguredTranslationProvider(),makeIdentity());apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(401);expect(r.json().error).toBe("API_KEY_REQUIRED");});
 it("rejects invalid API keys",async()=>{const app=buildApp(new UnconfiguredTranslationProvider(),makeIdentity());apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",headers:{authorization:"Bearer wrong"},payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(401);});
 it("does not release quota when reservation RPC fails",async()=>{const release=vi.fn();const provider:TextTranslationProvider={configured:true,async translateText(){return {translatedText:"unused",provider:"test"};}};const app=buildApp(provider,makeIdentity({async reserveTranslationQuota(){throw new Error("database timeout");},async releaseTranslationQuota(){release();}}));apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",headers:{authorization:"Bearer wtl_valid_key"},payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(502);expect(release).not.toHaveBeenCalled();});
 it("does not translate without an active quota",async()=>{const failJob=vi.fn();const configuredProvider:TextTranslationProvider={configured:true,async translateText(){return {translatedText:"unused",provider:"test"};}};const app=buildApp(configuredProvider,makeIdentity({async reserveTranslationQuota(){return false;},async failTranslationJob(){failJob();}}));apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",headers:{authorization:"Bearer wtl_valid_key"},payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(429);expect(failJob).toHaveBeenCalledOnce();});
 it("requires translation provider after validating the API key",async()=>{const app=buildApp(new UnconfiguredTranslationProvider(),makeIdentity());apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",headers:{authorization:"Bearer wtl_valid_key"},payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(503);});
 it("creates and authenticates API keys with a Supabase session",async()=>{const app=buildApp(new UnconfiguredTranslationProvider(),makeIdentity());apps.push(app);const denied=await app.inject({method:"POST",url:"/v1/api-keys",payload:{label:"CLI"}});expect(denied.statusCode).toBe(401);const ok=await app.inject({method:"POST",url:"/v1/api-keys",headers:{authorization:"Bearer valid-session"},payload:{label:"CLI"}});expect(ok.statusCode).toBe(201);expect(ok.json().apiKey.secret).toBe("wtl_secret_once");});
 it("lists and revokes keys in the authenticated user scope",async()=>{const identity=makeIdentity({async listApiKeys(){return [{id:"key-1",label:"CLI",key_prefix:"wtl_12345678",scopes:["translations:write"],last_used_at:null,expires_at:null,revoked_at:null,created_at:"2026-12-03T00:00:00Z"}];}});const app=buildApp(new UnconfiguredTranslationProvider(),identity);apps.push(app);const headers={authorization:"Bearer valid-session"};const listed=await app.inject({method:"GET",url:"/v1/api-keys",headers});expect(listed.statusCode).toBe(200);expect(listed.json().apiKeys).toHaveLength(1);const revoked=await app.inject({method:"DELETE",url:"/v1/api-keys/00000000-0000-4000-8000-000000000002",headers});expect(revoked.statusCode).toBe(200);});
 it("completes translation and commits usage after provider success",async()=>{const complete=vi.fn();const provider:TextTranslationProvider={configured:true,async translateText(){return {translatedText:"Hallo",detectedSourceLanguage:"en",provider:"test"};}};const app=buildApp(provider,makeIdentity({async completeTranslationJob(){complete();}}));apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",headers:{authorization:"Bearer wtl_valid_key"},payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(200);expect(r.json()).toMatchObject({status:"completed",translatedText:"Hallo",usage:{units:5,unit:"characters"}});expect(complete).toHaveBeenCalledOnce();});
 it("releases reserved quota when provider fails",async()=>{const release=vi.fn();const provider:TextTranslationProvider={configured:true,async translateText(){throw new Error("provider unavailable");}};const app=buildApp(provider,makeIdentity({async releaseTranslationQuota(){release();}}));apps.push(app);const r=await app.inject({method:"POST",url:"/v1/translations/text",headers:{authorization:"Bearer wtl_valid_key"},payload:{text:"hello",targetLanguage:"de"}});expect(r.statusCode).toBe(502);expect(release).toHaveBeenCalledOnce();});
});
