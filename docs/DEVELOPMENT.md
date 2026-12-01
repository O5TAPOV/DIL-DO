# DIL-DO Monorepo

Project structure:
- `apps/backend`: NestJS application
- `apps/frontend`: Next.js application

## 🚀 Workflow Розробки

### 1. Локальний запуск (Development)
Для роботи на ноутбуці використовуйте гілку `dev`:
```bash
git checkout dev
npm run dev
```
Ця команда одночасно запустить бекенд та фронтенд.

### 2. Синхронізація бази (Railway -> Supabase)
Щоб підтягнути актуальні дані з сервера у вашу локальну базу на Supabase:
1. Заповніть `PROD_DATABASE_URL` та `DEV_DATABASE_URL` у `apps/backend/.env`.
2. Запустіть скрипт:
```bash
npm run db:sync -w apps/backend
```
*⚠️ Увага: Скрипт очищує DEV базу перед копіюванням даних.*

### 3. Деплой на Сервер (Railway)
Коли ви закінчили правки у гілці `dev` і перевірили їх локально:
```bash
npm run deploy
```
Ця команда автоматично об'єднає `dev` з `main` та відправить код у GitHub, що запустить деплой на Railway.

## 🔑 Важливо для локальної роботи
Не забудьте додати `http://localhost:3001/auth/google/callback` у Authorized redirect URIs вашого Google OAuth клієнта.
