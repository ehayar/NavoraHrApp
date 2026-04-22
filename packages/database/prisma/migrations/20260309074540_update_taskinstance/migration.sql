/*
  Warnings:

  - Added the required column `title` to the `TaskInstance` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TaskInstanceSourceType" AS ENUM ('TEMPLATE', 'MANUAL');

-- DropForeignKey
ALTER TABLE "TaskInstance" DROP CONSTRAINT "TaskInstance_taskTemplateId_fkey";

-- AlterTable
ALTER TABLE "TaskInstance" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "sourceType" "TaskInstanceSourceType" NOT NULL DEFAULT 'TEMPLATE',
ADD COLUMN     "title" TEXT NOT NULL,
ALTER COLUMN "taskTemplateId" DROP NOT NULL,
ALTER COLUMN "status" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "ChecklistInstance_employeeId_idx" ON "ChecklistInstance"("employeeId");

-- CreateIndex
CREATE INDEX "ChecklistInstance_checklistTemplateId_idx" ON "ChecklistInstance"("checklistTemplateId");

-- CreateIndex
CREATE INDEX "ChecklistInstance_status_idx" ON "ChecklistInstance"("status");

-- CreateIndex
CREATE INDEX "ChecklistInstance_type_idx" ON "ChecklistInstance"("type");

-- CreateIndex
CREATE INDEX "TaskInstance_checklistInstanceId_idx" ON "TaskInstance"("checklistInstanceId");

-- CreateIndex
CREATE INDEX "TaskInstance_taskTemplateId_idx" ON "TaskInstance"("taskTemplateId");

-- CreateIndex
CREATE INDEX "TaskInstance_assignedToUserId_idx" ON "TaskInstance"("assignedToUserId");

-- CreateIndex
CREATE INDEX "TaskInstance_createdById_idx" ON "TaskInstance"("createdById");

-- CreateIndex
CREATE INDEX "TaskInstance_sourceType_idx" ON "TaskInstance"("sourceType");

-- CreateIndex
CREATE INDEX "TaskInstance_status_idx" ON "TaskInstance"("status");

-- CreateIndex
CREATE INDEX "TaskInstance_dueDate_idx" ON "TaskInstance"("dueDate");

-- AddForeignKey
ALTER TABLE "TaskInstance" ADD CONSTRAINT "TaskInstance_taskTemplateId_fkey" FOREIGN KEY ("taskTemplateId") REFERENCES "TaskTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskInstance" ADD CONSTRAINT "TaskInstance_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
