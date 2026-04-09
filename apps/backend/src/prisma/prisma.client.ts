import { PrismaClient } from '@prisma/client';

/**
 * Singleton instance of the Prisma Client to prevent multiple connection pools.
 * This should be used across the entire backend and bot instead of initializing `new PrismaClient()` everywhere.
 */
export const prisma = new PrismaClient();
