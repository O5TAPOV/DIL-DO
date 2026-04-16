import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupNews() {
  console.log('🧹 Починаю очищення новин від "сміття"...');

  const broadcasts = await prisma.broadcast.findMany();
  let count = 0;

  for (const b of broadcasts) {
    let cleanContent = b.content;

    // 1. Видаляємо футер
    cleanContent = cleanContent.replace(/\n\n<i>Ви можете вимкнути ці сповіщення у своєму профілі 👤<\/i>/g, '');
    cleanContent = cleanContent.replace(/<i>Ви можете вимкнути ці сповіщення у своєму профілі 👤<\/i>/g, '');

    // 2. Видаляємо дефолтний заголовок
    cleanContent = cleanContent.replace(/<b>🚀 DIL-DO Оновлення!<\/b>\n\n/g, '');
    
    // 3. Видаляємо заголовки з версією/назвою
    if (b.version || b.title) {
        const headerRegex = new RegExp(`<b>🚀 DIL-DO ${b.version || ''} ${b.title ? `\\| ${b.title}` : ''}</b>\n\n`, 'g');
        cleanContent = cleanContent.replace(headerRegex, '');
    }


    if (cleanContent !== b.content) {
      await prisma.broadcast.update({
        where: { id: b.id },
        data: { content: cleanContent.trim() },
      });
      count++;
    }
  }

  console.log(`✅ Очищено ${count} записів.`);
  await prisma.$disconnect();
}

cleanupNews().catch((err) => {
  console.error(err);
  process.exit(1);
});
