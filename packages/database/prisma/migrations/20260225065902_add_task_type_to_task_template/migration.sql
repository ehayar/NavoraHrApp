-- CreateEnum
CREATE TYPE "TaskType" AS ENUM ('GENERAL', 'DOCUMENT', 'APPROVAL', 'MEETING');

-- AlterTable
ALTER TABLE "ChecklistTemplate" ADD COLUMN     "description" TEXT;

-- AlterTable
ALTER TABLE "ChecklistTemplateTask" ADD COLUMN     "defaultDueDays" INTEGER;

-- AlterTable
ALTER TABLE "TaskTemplate" ADD COLUMN     "type" "TaskType" NOT NULL DEFAULT 'GENERAL';
