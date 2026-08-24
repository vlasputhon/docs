import { defineConfig } from "vitest/config";
import path from "node:path";

const __dirname = import.meta.dirname;

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    hookTimeout: 30000,
    testTimeout: 30000,
    // Тесты используют общую тестовую БД PostgreSQL как разделяемое состояние,
    // поэтому файлы тестов должны выполняться последовательно, а не параллельно.
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
