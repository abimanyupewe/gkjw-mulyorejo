import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed/index.ts",
  },
  datasource: {
    // Migrations should use the direct connection when the app uses a pooled one.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
