import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection. Neon on Vercel provides
    // DATABASE_URL_UNPOOLED; locally only DATABASE_URL is needed.
    url: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL'),
  },
});
