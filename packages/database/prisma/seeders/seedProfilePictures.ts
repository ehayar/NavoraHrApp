import { PrismaClient } from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

export async function seedProfilePictures(prisma: PrismaClient) {
  console.log('🌱 Seeding Profile Pictures URLs...');

  const profiles = await prisma.userProfile.findMany({
    include: { user: true },
  });

  for (const p of profiles) {
    // deterministic placeholder (can be swapped with your CDN later)
    const url = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.user.email)}`;

    await prisma.userProfile.update({
      where: { id: p.id },
      data: { profilePictureUrl: url },
    });

    logSeed(`ProfilePicture ${p.user.email}`);
  }

  console.log('✅ Profile Pictures Seeded');
}
