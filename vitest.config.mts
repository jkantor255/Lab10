import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { defineConfig } from "vitest/config";

const rootDirectory = dirname(fileURLToPath(import.meta.url));
const vitestConfig = defineConfig({
  resolve: {
    alias: {
      "@": resolve(rootDirectory),
    },
  },
  test: {
    include: ["**/*.test.{ts,tsx}"],
  },
});

export default vitestConfig;
