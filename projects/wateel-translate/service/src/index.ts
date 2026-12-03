import { buildApp } from "./app.js";
import { createAuthGatewayFromEnv } from "./auth.js";
import { createIdentityStoreFromEnv } from "./identity.js";
import { createProviderFromEnv } from "./provider.js";
const app=buildApp(createProviderFromEnv(),createIdentityStoreFromEnv(),createAuthGatewayFromEnv());
const port=Number(process.env.PORT??8091),host=process.env.HOST??"0.0.0.0";
app.listen({port,host}).catch(error=>{app.log.error(error);process.exit(1);});
