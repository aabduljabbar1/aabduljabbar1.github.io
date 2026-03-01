import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const wallets = [
  { address: '0x8def9f50456c6c4e37fa5d3d57f108ed23992dae', label: 'sample_whale', tags: 'whale,apex' },
  { address: '0x1111111111111111111111111111111111111111', label: 'sample_friend', tags: 'friend' }
];

for (const wallet of wallets) {
  await prisma.wallet.upsert({
    where: { address: wallet.address.toLowerCase() },
    update: {},
    create: { ...wallet, address: wallet.address.toLowerCase() }
  });
}

console.log('Seeded sample wallets');
await prisma.$disconnect();
