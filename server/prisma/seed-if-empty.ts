/* eslint-disable no-console */
// Used on deploy: loads the sample catalog only when the database has no products yet,
// so redeploys never wipe real data.
import 'dotenv/config';
import { execSync } from 'child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const count = await prisma.product.count();
    if (count > 0) {
      console.log(`✓ Database already has ${count} products — skipping seed.`);
      return;
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log('Database is empty — loading sample data…');
  execSync('npx tsx prisma/seed.ts', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
