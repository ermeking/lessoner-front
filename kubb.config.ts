import { adapterOas } from "@kubb/adapter-oas";
import { pluginClient } from "@kubb/plugin-client";
import { pluginReactQuery } from "@kubb/plugin-react-query";
import { pluginTs } from "@kubb/plugin-ts";
import { pluginZod } from "@kubb/plugin-zod";
import { defineConfig } from "kubb/config";

// OpenAPI of edu-api. Run the API locally (`pnpm dev` in edu-api) before `pnpm api:gen`,
// or point OPENAPI_URL at a saved spec file.
const input = process.env.OPENAPI_URL ?? "http://localhost:3000/api/docs-json";

export default defineConfig({
  input,
  output: { path: "./src/gen", clean: true },
  adapter: adapterOas({ integerType: "number" }),
  plugins: [
    pluginTs(),
    pluginZod(),
    // Generated files live in src/gen/clients/, so the client module is two levels up.
    pluginClient({ importPath: "../../lib/api/client" }),
    pluginReactQuery({ hooks: true }),
  ],
});
