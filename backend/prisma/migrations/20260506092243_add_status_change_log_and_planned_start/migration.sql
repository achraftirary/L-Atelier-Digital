-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "planned_start_date" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "status_change_logs" (
    "id" TEXT NOT NULL,
    "fromStatus" "ProductionStatus" NOT NULL,
    "toStatus" "ProductionStatus" NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "productionItemId" TEXT NOT NULL,

    CONSTRAINT "status_change_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "status_change_logs_productionItemId_idx" ON "status_change_logs"("productionItemId");

-- CreateIndex
CREATE INDEX "status_change_logs_changedAt_idx" ON "status_change_logs"("changedAt");

-- CreateIndex
CREATE INDEX "status_change_logs_toStatus_idx" ON "status_change_logs"("toStatus");

-- AddForeignKey
ALTER TABLE "status_change_logs" ADD CONSTRAINT "status_change_logs_productionItemId_fkey" FOREIGN KEY ("productionItemId") REFERENCES "production_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
