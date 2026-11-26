import { defineConfig, InputTransformerFn } from "orval";
import { fileURLToPath } from "node:url";
import path from "path";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const packagesDir = path.resolve(configDir, "..");
const apiClientReactSrc = path.resolve(packagesDir, "api-client-react", "src");
const apiTypesSrc = path.resolve(packagesDir, "api-types", "src");

// Our exports make assumptions about the title of the API being "Api" (i.e. generated output is `api.ts`).
const titleTransformer: InputTransformerFn = (config) => {
  config.info.title = "Api";

  return config;
};

export default defineConfig({
  "api-client-react": {
    input: {
      target: path.resolve(configDir, "openapi.yaml"),
      override: {
        transformer: titleTransformer,
      },
    },
    output: {
      workspace: apiClientReactSrc,
      target: "generated",
      client: "react-query",
      mode: "split",
      baseUrl: "/api",
      clean: true,
      packageJson: path.resolve(packagesDir, "api-client-react", "package.json"),
      override: {
        query: {
          version: 5,
        },
        fetch: {
          includeHttpResponseReturnType: false,
        },
        mutator: {
          path: path.resolve(apiClientReactSrc, "custom-fetch.ts"),
          name: "customFetch",
        },
      },
    },
  },
  zod: {
    input: {
      target: path.resolve(configDir, "openapi.yaml"),
      override: {
        transformer: titleTransformer,
      },
    },
    output: {
      workspace: apiTypesSrc,
      client: "zod",
      target: "generated",
      schemas: { path: "generated/types", type: "typescript" },
      mode: "split",
      clean: true,
      override: {
        zod: {
          // Pin generated schemas to the Zod major version used by this package.
          version: 3,
          coerce: {
            query: ['boolean', 'number', 'string'],
            param: ['boolean', 'number', 'string'],
            body: ['bigint', 'date'],
            response: ['bigint', 'date'],
          },
        },
        useDates: true,
        useBigInt: true,
      },
    },
  },
});
