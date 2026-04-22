import { prisma } from '../../src/client';

import { seedUsers } from './seedUsers';
import { seedOrganizations } from './seedOrganizations';
import { seedOrgMembership } from './seedOrgMembership';
import { seedOrgScenarioUsers } from './seedOrgScenarioUsers';

import { seedBranchesAndDepartments } from './seedBranchesAndDepartments';
import { seedEmployments } from './seedEmployments';

import { seedChecklistTemplates } from './seedChecklistTemplates';
import { seedChecklistInstances } from './seedChecklistInstances';

import { seedDocuments } from './seedDocuments';
import { seedNotifications } from './seedNotifications';
import { seedActivityLogs } from './seedActivityLogs';

import { seedReportsAndWidgets } from './seedReportsAndWidgets';
import { seedTimeOff } from './seedTimeOff';

import { seedUserProfiles } from './seedUserProfiles';
import { seedProfilePictures } from './seedProfilePictures';
import { seedAllData } from './seedall';

async function main() {
  //  await seedUsers(prisma);

  // await seedOrganizations(prisma);
  // await seedOrgMembership(prisma); // ✅ attach dangling users
  // await seedOrgScenarioUsers(prisma); // ✅ ensure roles + core members exist in ACTIVE orgs

  //  await seedBranchesAndDepartments(prisma);
  //  await seedEmployments(prisma);

  //await seedChecklistTemplates(prisma);
  // await seedChecklistInstances(prisma);

  // await seedDocuments(prisma);
  //  await seedNotifications(prisma);
  //  await seedActivityLogs(prisma);

  // await seedReportsAndWidgets(prisma);
  //  await seedTimeOff(prisma);

  //  await seedUserProfiles(prisma);
  //await seedProfilePictures(prisma);
  await seedAllData(prisma);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
