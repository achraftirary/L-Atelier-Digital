-- AlterTable
ALTER TABLE "projects" ADD COLUMN "expectedEndDate" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "materials" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "essence" TEXT NOT NULL,
    "dimensions" TEXT NOT NULL,
    "stock_actuel" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debit_sheets" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "unitId" TEXT NOT NULL,
    "productionItemId" TEXT,

    CONSTRAINT "debit_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debit_sheet_materials" (
    "id" TEXT NOT NULL,
    "requiredQty" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "debitSheetId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,

    CONSTRAINT "debit_sheet_materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "observations" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "imageUrls" TEXT[] NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "productionItemId" TEXT NOT NULL,

    CONSTRAINT "observations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "debit_sheets_productionItemId_key" ON "debit_sheets"("productionItemId");

-- CreateIndex
CREATE UNIQUE INDEX "debit_sheet_materials_debitSheetId_materialId_key" ON "debit_sheet_materials"("debitSheetId", "materialId");

-- AddForeignKey
ALTER TABLE "debit_sheets" ADD CONSTRAINT "debit_sheets_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debit_sheets" ADD CONSTRAINT "debit_sheets_productionItemId_fkey" FOREIGN KEY ("productionItemId") REFERENCES "production_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debit_sheet_materials" ADD CONSTRAINT "debit_sheet_materials_debitSheetId_fkey" FOREIGN KEY ("debitSheetId") REFERENCES "debit_sheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debit_sheet_materials" ADD CONSTRAINT "debit_sheet_materials_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "observations" ADD CONSTRAINT "observations_productionItemId_fkey" FOREIGN KEY ("productionItemId") REFERENCES "production_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
