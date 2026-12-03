import { buildApp } from "./app.js";
import { createProviderFromEnv } from "./provider.js";

const app = buildApp(createProviderFromEnv());
const port = Number(process.env.PORT ?? 8091);
const host = process.env.HOST ?? "0.0.0.0";

app.listen({ port, host }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
