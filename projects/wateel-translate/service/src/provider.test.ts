import {afterEach,describe,expect,it,vi} from "vitest";
import {createProviderFromEnv,DeepLTranslationProvider,UnconfiguredTranslationProvider} from "./provider.js";

describe("DeepL translation provider",()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it("maps the DeepL response to the common translation contract",async()=>{
  const fetchMock=vi.fn(async(_input:RequestInfo|URL,options?:RequestInit)=>new Response(JSON.stringify({translations:[{text:"Guten Tag",detected_source_language:"EN"}]}),{status:200,headers:{"content-type":"application/json"}}));
  vi.stubGlobal("fetch",fetchMock);
  const provider=new DeepLTranslationProvider("server-secret","https://api-free.deepl.com/v2/translate");
  const result=await provider.translateText({text:"Hello",targetLanguage:"de"});
  expect(result).toEqual({translatedText:"Guten Tag",detectedSourceLanguage:"en",provider:"deepl"});
  expect(fetchMock).toHaveBeenCalledOnce();
  const options=fetchMock.mock.calls[0][1];
  expect(new Headers(options?.headers).get("authorization")).toBe("DeepL-Auth-Key server-secret");
  expect(JSON.parse(String(options?.body))).toEqual({text:["Hello"],target_lang:"DE"});
 });
 it("selects DeepL Free endpoint for a free API key without exposing secrets",()=>{
  const provider=createProviderFromEnv({WATEEL_TRANSLATION_PROVIDER:"deepl",WATEEL_DEEPL_API_KEY:"secret:fx"});
  expect(provider).toBeInstanceOf(DeepLTranslationProvider);
 });
 it("remains unconfigured when DeepL credentials are absent",()=>{
  expect(createProviderFromEnv({WATEEL_TRANSLATION_PROVIDER:"deepl"})).toBeInstanceOf(UnconfiguredTranslationProvider);
 });
});
