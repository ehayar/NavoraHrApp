import { PrismaClient, UserRole } from '../../src/generated/prisma/client';

interface SeedUser {
  email: string;
  name: string;
  roles: UserRole[];
}

const USERS: SeedUser[] = [
  // Your core users
  {
    email: 'chris.haddad@humanline.com',
    name: 'Chris Haddad',
    roles: [UserRole.SUPER_ADMIN],
  },
  {
    email: 'admin@techcorp.example.com',
    name: 'Sarah Chen',
    roles: [UserRole.ORG_ADMIN, UserRole.HR_ADMIN],
  },
  {
    email: 'manager@techcorp.example.com',
    name: 'David Manager',
    roles: [UserRole.MANAGER, UserRole.EMPLOYEE],
  },
  {
    email: 'employee1@techcorp.example.com',
    name: 'Alice Employee',
    roles: [UserRole.EMPLOYEE],
  },

  // Needed because your organizations seeder references these emails
  {
    email: 'admin@greenenergy.example.com',
    name: 'Green Admin',
    roles: [UserRole.ORG_ADMIN],
  },
  {
    email: 'admin@healthfirst.example.com',
    name: 'HealthFirst Admin',
    roles: [UserRole.ORG_ADMIN],
  },
  {
    email: 'admin@urbanconstruction.example.com',
    name: 'Urban Admin',
    roles: [UserRole.ORG_ADMIN],
  },
  {
    email: 'admin@fraudulent.example.com',
    name: 'Fraudulent Admin',
    roles: [UserRole.ORG_ADMIN],
  },
  {
    email: 'admin@datasync.example.com',
    name: 'DataSync Admin',
    roles: [UserRole.ORG_ADMIN],
  },

  // Extra members for GreenEnergy ACTIVE org so checklist seed has employees/managers
  {
    email: 'manager@greenenergy.example.com',
    name: 'Green Manager',
    roles: [UserRole.MANAGER],
  },
  {
    email: 'employee1@greenenergy.example.com',
    name: 'Green Employee',
    roles: [UserRole.EMPLOYEE],
  },
];

export async function seedUsers(prisma: PrismaClient) {
  console.log('🌱 Seeding Users...');

  for (const u of USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, isConfirmed: true },
      create: { email: u.email, name: u.name, isConfirmed: true },
    });

    for (const role of u.roles) {
      await prisma.userRoleAssignment.upsert({
        where: { userId_role: { userId: user.id, role } },
        update: {},
        create: { userId: user.id, role },
      });
    }
    console.log(`  ✅ ${u.email} (${u.roles.join(', ')})`);
  }

  console.log('✅ Users Seeded');
}
