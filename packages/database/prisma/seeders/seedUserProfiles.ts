import { PrismaClient, Gender } from '../../src/generated/prisma/client';
import { logSeed, yearsAgo } from './_seed.utils';

export async function seedUserProfiles(prisma: PrismaClient) {
  console.log('🌱 Seeding User Profiles...');

  const users = await prisma.user.findMany();

  for (const u of users) {
    await prisma.userProfile.upsert({
      where: { userId: u.id },
      update: {
        phoneNumber: '+96170000000',
        city: 'Beirut',
        country: 'Lebanon',
        bio: `Seeded profile for ${u.name}`,
        gender: Gender.PREFER_NOT_TO_SAY,
        dateOfBirth: yearsAgo(25),
      },
      create: {
        userId: u.id,
        phoneNumber: '+96170000000',
        city: 'Beirut',
        country: 'Lebanon',
        bio: `Seeded profile for ${u.name}`,
        gender: Gender.PREFER_NOT_TO_SAY,
        dateOfBirth: yearsAgo(25),
      },
    });

    logSeed(`UserProfile ${u.email}`);
  }

  console.log('✅ User Profiles Seeded');
}
