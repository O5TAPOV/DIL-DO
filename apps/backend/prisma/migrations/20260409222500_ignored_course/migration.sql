-- CreateTable
CREATE TABLE "IgnoredCourse" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IgnoredCourse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IgnoredCourse_userId_courseId_key" ON "IgnoredCourse"("userId", "courseId");

-- AddForeignKey
ALTER TABLE "IgnoredCourse" ADD CONSTRAINT "IgnoredCourse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
