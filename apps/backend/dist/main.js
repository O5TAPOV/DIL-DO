"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const bot_1 = require("./bot");
const child_process_1 = require("child_process");
async function bootstrap() {
    try {
        const dbUrl = process.env.DATABASE_URL || '';
        console.log('🔄 Railway DB URL starts with:', dbUrl.substring(0, 30) + '...');
        console.log('🔄 Running database sync (npx prisma db push)...');
        (0, child_process_1.execSync)('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
        console.log('✅ Database sync completed!');
    }
    catch (error) {
        console.error('❌ Failed to run database sync at startup:', error);
    }
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    app.enableCors({
        origin: [
            'http://localhost:3000',
            frontendUrl,
            'https://dil-do.up.railway.app',
        ],
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
        credentials: true,
        allowedHeaders: 'Content-Type, Authorization',
    });
    const port = process.env.PORT || 3001;
    await app.listen(port, '0.0.0.0');
    console.log(`🚀 Application is running on port: ${port}`);
    (0, bot_1.launchBot)();
}
void bootstrap();
//# sourceMappingURL=main.js.map