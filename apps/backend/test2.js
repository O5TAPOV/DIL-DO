const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function test() {
  const c = await prisma.ignoredCourse.findMany();
  console.log('Courses:', c);
}
test().catch(console.error).finally(() => prisma.$disconnect());
