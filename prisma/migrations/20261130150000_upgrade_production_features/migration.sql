-- CreateEnum
CREATE TYPE "CollaboratorRole" AS ENUM ('EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "TaskType" AS ENUM ('DESIGN', 'SPEC', 'REVIEW');

-- CreateEnum
CREATE TYPE "TaskRunStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "ProjectCollaborator" ADD COLUMN     "role" "CollaboratorRole" NOT NULL DEFAULT 'EDITOR';

-- AlterTable
ALTER TABLE "TaskRun" ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "status" "TaskRunStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "taskType" "TaskType" NOT NULL DEFAULT 'DESIGN';

-- CreateTable
CREATE TABLE "ArchitectureReview" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "runId" TEXT,
    "score" INTEGER NOT NULL,
    "summary" TEXT NOT NULL,
    "findings" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArchitectureReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CanvasVersion" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "blobPath" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdByName" TEXT,
    "description" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CanvasVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NodeComment" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "parentId" TEXT,
    "authorId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "authorAvatar" TEXT,
    "content" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "nodeDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NodeComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendingResourceCleanup" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceRef" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PendingResourceCleanup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ArchitectureReview_projectId_createdAt_idx" ON "ArchitectureReview"("projectId", "createdAt");

-- CreateIndex
CREATE INDEX "CanvasVersion_projectId_createdAt_idx" ON "CanvasVersion"("projectId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CanvasVersion_projectId_versionNumber_key" ON "CanvasVersion"("projectId", "versionNumber");

-- CreateIndex
CREATE INDEX "NodeComment_projectId_nodeId_createdAt_idx" ON "NodeComment"("projectId", "nodeId", "createdAt");

-- CreateIndex
CREATE INDEX "NodeComment_parentId_idx" ON "NodeComment"("parentId");

-- CreateIndex
CREATE INDEX "PendingResourceCleanup_projectId_idx" ON "PendingResourceCleanup"("projectId");

-- CreateIndex
CREATE INDEX "PendingResourceCleanup_createdAt_idx" ON "PendingResourceCleanup"("createdAt");

-- CreateIndex
CREATE INDEX "TaskRun_userId_taskType_createdAt_idx" ON "TaskRun"("userId", "taskType", "createdAt");

-- CreateIndex
CREATE INDEX "TaskRun_projectId_status_idx" ON "TaskRun"("projectId", "status");

-- AddForeignKey
ALTER TABLE "ArchitectureReview" ADD CONSTRAINT "ArchitectureReview_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CanvasVersion" ADD CONSTRAINT "CanvasVersion_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeComment" ADD CONSTRAINT "NodeComment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeComment" ADD CONSTRAINT "NodeComment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "NodeComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
