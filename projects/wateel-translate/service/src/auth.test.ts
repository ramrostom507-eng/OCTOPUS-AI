import {afterEach,describe,expect,it,vi} from "vitest";
import {createAuthGatewayFromEnv} from "./auth.js";

describe("Supabase Auth gateway",()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it("uses the public anon key for sign-in and returns only the session fields",async()=>{
  const fetchMock=vi.fn(async(_input:RequestInfo|URL,options?:RequestInit)=>new Response(JSON.stringify({access_token:"access-token",expires_in:3600,user:{email:"person@example.com"}}),{status:200,headers:{"content-type":"application/json"}}));
  vi.stubGlobal("fetch",fetchMock);
  const gateway=createAuthGatewayFromEnv({SUPABASE_URL:"https://project.supabase.co",SUPABASE_ANON_KEY:"public-anon-key"});
  expect(gateway).toBeDefined();
  const result=await gateway!.signIn("person@example.com","long-password");
  expect(result).toEqual({accessToken:"access-token",expiresIn:3600,userEmail:"person@example.com",needsEmailConfirmation:false});
  const [url,options]=fetchMock.mock.calls[0];
  expect(String(url)).toContain("/auth/v1/token?grant_type=password");
  expect(new Headers(options?.headers).get("apikey")).toBe("public-anon-key");
  expect(JSON.parse(String(options?.body))).toEqual({email:"person@example.com",password:"long-password"});
 });
 it("handles email-confirmation sign-up responses without a session token",async()=>{
  vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({user:{email:"person@example.com"}}),{status:200,headers:{"content-type":"application/json"}})));
  const gateway=createAuthGatewayFromEnv({SUPABASE_URL:"https://project.supabase.co",SUPABASE_ANON_KEY:"public-anon-key"});
  const result=await gateway!.signUp("person@example.com","long-password");
  expect(result).toMatchObject({needsEmailConfirmation:true,userEmail:"person@example.com"});
  expect(result.accessToken).toBeUndefined();
 });
 it("rejects non-HTTPS Supabase endpoints",()=>{
  expect(createAuthGatewayFromEnv({SUPABASE_URL:"http://example.com",SUPABASE_ANON_KEY:"anon"})).toBeUndefined();
 });
});
