# Використовуємо стабільну ноду
FROM node:20-alpine

# Створюємо робочу директорію
WORKDIR /app

# Копіюємо файли залежностей
COPY package*.json ./

# Встановлюємо залежності
RUN npm install

# Копіюємо весь код
COPY . .

# Білдимо проєкт
RUN npm run build

# Відкриваємо порт (зазвичай 3000 для Next або 4000 для Nest)
EXPOSE 3000

# Запуск
CMD ["npm", "run", "start"]