import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Direct connection for the CLI. Empty string keeps `prisma generate` working without a database.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
