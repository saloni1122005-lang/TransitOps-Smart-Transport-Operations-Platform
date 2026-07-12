const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
(async () => {
  try {
    const user = await prisma.user.findUnique({ where: { email: 'fleet@transitops.io' } });
    console.log(JSON.stringify(user));
  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
})();
