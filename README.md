# DIL-DO — трекер дедлайнів для студентів

Вебзастосунок, який збирає всі завдання з Google Classroom і Canvas в одному місці, показує, що горить і що вже прострочено, і перетворює закриття хвостів на гру з рівнями та досягненнями.

**Демо:** https://dil-do.up.railway.app

![Дашборд DIL-DO](docs/dashboard.png)

## Можливості

- **Інтеграція з Google Classroom і Canvas.** Вхід через Google OAuth, курси й завдання підтягуються автоматично, токени оновлюються у фоні.
- **Дашборд прогресу.** Найближчий дедлайн, прострочені роботи, відсоток виконання по кожній дисципліні, сортування «спершу хвости», пошук за курсом чи викладачем.
- **Аналітика активності.** Графік зданих робіт за 7, 14 або 30 днів.
- **Геймифікація.** XP, рівні та ранги, стріки, понад 15 досягнень. XP рахується з історії здач, тож архівування курсу не обнуляє прогрес, а антічит відсікає накрутку.
- **«Рулетка боргів».** Випадково обирає, яке завдання закривати наступним.
- **Telegram-бот.** Дайджести з дедлайнами, розсилка новин і патчнотів, налаштування підписок.
- **Ручне додавання курсів і завдань**, коди запису, приховування курсів, архів.

## Стек

| Частина | Технології |
| --- | --- |
| Frontend | Next.js, TypeScript, Optimistic UI, адаптивна верстка під мобільні |
| Backend | NestJS, Prisma, PostgreSQL |
| Інтеграції | Google OAuth 2.0, Google Classroom API, Canvas API, Telegram Bot API |
| Інфраструктура | Railway (прод), Supabase (dev), GitHub Actions, Docker / Nixpacks |

Монорепозиторій: `apps/backend` (NestJS API і бот) та `apps/frontend` (Next.js).

## Локальний запуск

```bash
git clone https://github.com/O5TAPOV/DIL-DO.git
cd DIL-DO
npm install
cp apps/backend/.env.example apps/backend/.env   # заповнити змінні
npm run dev                                      # бекенд і фронтенд разом
```

Для входу через Google додайте `http://localhost:3001/auth/google/callback` в Authorized redirect URIs свого OAuth-клієнта.

Робочий процес розробки, синхронізація баз і деплой описані в [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Автор

Антон Остапов — [GitHub](https://github.com/O5TAPOV) · [LinkedIn](https://linkedin.com/in/o5tapov)
