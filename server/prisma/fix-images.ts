/* eslint-disable no-console */
// Used on deploy: replaces sample product photos with the hand-picked matching ones.
// Only touches products whose images are all still sample Unsplash photos,
// so images uploaded from the admin dashboard are never overwritten.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { productImages } from './product-images';

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;
const isSample = (u: string) => u.startsWith('https://images.unsplash.com/');

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    let updated = 0;
    for (const [name, ids] of Object.entries(productImages)) {
      const product = await prisma.product.findFirst({ where: { name }, select: { id: true, images: true } });
      if (!product) continue;
      const current = product.images as string[];
      const next = ids.map(img);
      if (!current.every(isSample) || JSON.stringify(current) === JSON.stringify(next)) continue;
      await prisma.product.update({ where: { id: product.id }, data: { images: next } });
      await prisma.orderItem.updateMany({
        where: { productId: product.id, image: { startsWith: 'https://images.unsplash.com/' } },
        data: { image: next[0] },
      });
      updated++;
    }
    console.log(`✓ Product images checked — ${updated} updated.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
