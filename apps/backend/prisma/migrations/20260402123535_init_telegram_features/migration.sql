/*
  Warnings:

  - You are about to drop the column `accessToken` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `firstName` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `lastName` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `picture` on the `User` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[telegramId]` on the table `User` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[telegramConnectCode]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "accessToken",
DROP COLUMN "firstName",
DROP COLUMN "lastName",
DROP COLUMN "picture",
ADD COLUMN     "currentStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastTaskClosedAt" TIMESTAMP(3),
ADD COLUMN     "morningDigestTime" TEXT NOT NULL DEFAULT '08:00',
ADD COLUMN     "name" TEXT,
ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'user',
ADD COLUMN     "silentModeEnd" TEXT NOT NULL DEFAULT '08:00',
ADD COLUMN     "silentModeStart" TEXT NOT NULL DEFAULT '23:00',
ADD COLUMN     "telegramConnectCode" TEXT,
ADD COLUMN     "telegramId" BIGINT,
ADD COLUMN     "totalXp" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CustomDeadline" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "customDate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomDeadline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sticker" (
    "id" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "triggerType" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Sticker_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomDeadline_userId_courseId_taskId_key" ON "CustomDeadline"("userId", "courseId", "taskId");

-- CreateIndex
CREATE UNIQUE INDEX "Sticker_fileId_key" ON "Sticker"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "User_telegramId_key" ON "User"("telegramId");

-- CreateIndex
CREATE UNIQUE INDEX "User_telegramConnectCode_key" ON "User"("telegramConnectCode");

-- AddForeignKey
ALTER TABLE "CustomDeadline" ADD CONSTRAINT "CustomDeadline_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
