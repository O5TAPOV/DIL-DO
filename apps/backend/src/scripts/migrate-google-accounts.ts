import { prisma } from '../prisma/prisma.client';

async function migrate() {
  const users = await prisma.user.findMany({
    where: {
      OR: [{ accessToken: { not: null } }, { refreshToken: { not: null } }],
    },
  });

  console.log(
    `Found ${users.length} users with Google credentials to migrate.`,
  );

  for (const user of users) {
    try {
      await prisma.account.upsert({
        where: {
          userId_provider_providerId: {
            userId: user.id,
            provider: 'GOOGLE',
            providerId: user.email, // Using email as fallback providerId
          },
        },
        update: {
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
        },
        create: {
          userId: user.id,
          provider: 'GOOGLE',
          providerId: user.email,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
        },
      });
      console.log(`Migrated account for user: ${user.email}`);
    } catch (error) {
      console.error(`Failed to migrate user ${user.email}:`, error);
    }
  }

  console.log('Migration complete!');
}

migrate()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
