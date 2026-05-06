import ExcelJS from 'exceljs';

interface UnitReportData {
  unit: {
    id: string;
    unitIdentifier: string;
    project: {
      name: string;
      clientName: string;
    };
  };
  productionItems: Array<{
    designation: string;
    dimensions: string;
    quantity: number;
    finishing: string;
    status: string;
    progressPercentage: number;
    reliquat: number;
    clientObservation?: string | null;
  }>;
}

// ─── Palette de couleurs professionnelle ──────────────────────────────────────
const C = {
  navyBg:      '1E3A5F',
  navyText:    'FFFFFF',
  blueBg:      'DBEAFE',
  blueText:    '1E3A5F',
  subBg:       'EFF6FF',
  subText:     '1E40AF',
  rowAlt:      'F8FAFC',
  rowWhite:    'FFFFFF',
  border:      'CBD5E1',
  footerBg:    'F1F5F9',
  footerText:  '64748B',
  // Statuts
  sGrayBg:   'F1F5F9', sGrayFg:   '374151',
  sBlueBg:   'DBEAFE', sBlueFg:   '1D4ED8',
  sAmberBg:  'FEF3C7', sAmberFg:  '92400E',
  sGreenBg:  'D1FAE5', sGreenFg:  '065F46',
  sIndigoBg: 'E0E7FF', sIndigoFg: '3730A3',
};

const STATUS_LABELS: Record<string, string> = {
  ATTENTE_PLAN:         'Attente Plan',
  EN_COURS_FABRICATION: 'En Fabrication',
  TERMINE_USINE:        'Prêt pour Pose',
  LIVRE:                'Livré',
  EN_POSE:              'Pose Terminée',
};

const STATUS_COLORS: Record<string, { fg: string; bg: string }> = {
  ATTENTE_PLAN:         { fg: C.sGrayFg,   bg: C.sGrayBg   },
  EN_COURS_FABRICATION: { fg: C.sBlueFg,   bg: C.sBlueBg   },
  TERMINE_USINE:        { fg: C.sAmberFg,  bg: C.sAmberBg  },
  LIVRE:                { fg: C.sGreenFg,  bg: C.sGreenBg  },
  EN_POSE:              { fg: C.sIndigoFg, bg: C.sIndigoBg },
};

function progressColor(pct: number): string {
  if (pct === 100) return '059669';
  if (pct >= 75)   return 'D97706';
  if (pct >= 25)   return '2563EB';
  return '94A3B8';
}

// ─── Helpers de style ─────────────────────────────────────────────────────────
function solid(argb: string): ExcelJS.Fill {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb } };
}
function thinBorder(argb = C.border): Partial<ExcelJS.Borders> {
  return {
    top: { style: 'thin', color: { argb } }, bottom: { style: 'thin', color: { argb } },
    left: { style: 'thin', color: { argb } }, right: { style: 'thin', color: { argb } },
  };
}
function hairBorder(): Partial<ExcelJS.Borders> {
  return {
    top: { style: 'hair', color: { argb: C.border } },
    bottom: { style: 'hair', color: { argb: C.border } },
    left: { style: 'thin', color: { argb: C.border } },
    right: { style: 'thin', color: { argb: C.border } },
  };
}

function styleTitle(cell: ExcelJS.Cell, size = 16) {
  cell.fill = solid(C.navyBg);
  cell.font = { name: 'Calibri', bold: true, color: { argb: C.navyText }, size };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
}

function styleSubtitle(cell: ExcelJS.Cell, size = 13) {
  cell.fill = solid(C.blueBg);
  cell.font = { name: 'Calibri', bold: true, color: { argb: C.blueText }, size };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
}

function styleColHeader(cell: ExcelJS.Cell) {
  cell.fill = solid(C.navyBg);
  cell.font = { name: 'Calibri', bold: true, color: { argb: 'FFFFFF' }, size: 10 };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.border = thinBorder();
}

function styleData(cell: ExcelJS.Cell, rowIdx: number, align: ExcelJS.Alignment['horizontal'] = 'left') {
  cell.fill = solid(rowIdx % 2 === 0 ? C.rowAlt : C.rowWhite);
  cell.font = { name: 'Calibri', size: 10, color: { argb: '1E293B' } };
  cell.alignment = { horizontal: align, vertical: 'middle' };
  cell.border = hairBorder();
}

function styleStatus(cell: ExcelJS.Cell, status: string) {
  const sc = STATUS_COLORS[status] ?? { fg: C.sGrayFg, bg: C.sGrayBg };
  cell.fill = solid(sc.bg);
  cell.font = { name: 'Calibri', bold: true, size: 10, color: { argb: sc.fg } };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.border = hairBorder();
}

function styleProgress(cell: ExcelJS.Cell, pct: number, rowIdx: number) {
  cell.fill = solid(rowIdx % 2 === 0 ? C.rowAlt : C.rowWhite);
  cell.font = { name: 'Calibri', bold: true, size: 10, color: { argb: progressColor(pct) } };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.border = hairBorder();
}

function styleLabelCell(cell: ExcelJS.Cell) {
  cell.fill = solid(C.subBg);
  cell.font = { name: 'Calibri', bold: true, size: 10, color: { argb: C.subText } };
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
}

function styleValueCell(cell: ExcelJS.Cell) {
  cell.fill = solid(C.rowWhite);
  cell.font = { name: 'Calibri', size: 10, color: { argb: '1E293B' } };
  cell.alignment = { horizontal: 'left', vertical: 'middle' };
}

function styleFooter(cell: ExcelJS.Cell, bold = false) {
  cell.fill = solid(C.footerBg);
  cell.font = { name: 'Calibri', italic: !bold, bold, size: 9, color: { argb: C.footerText } };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
}

function addSep(ws: ExcelJS.Worksheet, cols: number) {
  const r = ws.addRow([]);
  r.height = 5;
  for (let c = 1; c <= cols; c++) { r.getCell(c).fill = solid(C.navyBg); }
  return r;
}

function addInfo(ws: ExcelJS.Worksheet, label: string, value: string) {
  const r = ws.addRow([label, value]);
  r.height = 20;
  styleLabelCell(r.getCell(1));
  styleValueCell(r.getCell(2));
  r.getCell(1).border = { bottom: { style: 'hair', color: { argb: C.border } } };
  r.getCell(2).border = { bottom: { style: 'hair', color: { argb: C.border } } };
}

function addKpis(ws: ExcelJS.Worksheet, kpis: Array<{ label: string; value: string; fg: string; bg: string }>) {
  const r = ws.addRow([]);
  r.height = 50;
  kpis.forEach((kpi, i) => {
    const cell = r.getCell(i + 1);
    cell.value = `${kpi.label}\n${kpi.value}`;
    cell.fill = solid(kpi.bg);
    cell.font = { name: 'Calibri', bold: true, size: 12, color: { argb: kpi.fg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: kpi.fg } }, bottom: { style: 'medium', color: { argb: kpi.fg } },
      left: { style: 'medium', color: { argb: kpi.fg } }, right: { style: 'medium', color: { argb: kpi.fg } },
    };
  });
  return r;
}

function addTableHeaders(ws: ExcelJS.Worksheet, headers: string[], height = 28) {
  const r = ws.addRow(headers);
  r.height = height;
  headers.forEach((_, i) => styleColHeader(r.getCell(i + 1)));
  return r;
}

function addFooter(ws: ExcelJS.Worksheet, cols: number, date: string) {
  ws.addRow([]).height = 8;
  addSep(ws, cols);
  const f1 = ws.addRow([`Rapport généré automatiquement le ${date}`]);
  f1.height = 18;
  ws.mergeCells(`A${f1.number}:${String.fromCharCode(64 + cols)}${f1.number}`);
  styleFooter(f1.getCell(1));
  const f2 = ws.addRow(["l'Atelier digital — Système de Gestion de Production"]);
  f2.height = 14;
  ws.mergeCells(`A${f2.number}:${String.fromCharCode(64 + cols)}${f2.number}`);
  styleFooter(f2.getCell(1), true);
}

// ─────────────────────────────────────────────────────────────────────────────
//  Rapport par UNITÉ
// ─────────────────────────────────────────────────────────────────────────────
export async function generateUnitReportExcel(data: UnitReportData): Promise<Buffer> {
  const { unit, productionItems } = data;
  const today = new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });

  const total    = productionItems.length;
  const done     = productionItems.filter(i => i.status === 'LIVRE' || i.status === 'EN_POSE').length;
  const inProg   = productionItems.filter(i => i.status === 'EN_COURS_FABRICATION' || i.status === 'TERMINE_USINE').length;
  const waiting  = productionItems.filter(i => i.status === 'ATTENTE_PLAN').length;
  const avgPct   = total > 0 ? Math.round(productionItems.reduce((s, i) => s + i.progressPercentage, 0) / total) : 0;

  const wb = new ExcelJS.Workbook();
  wb.creator = "l'Atelier digital";
  wb.created = new Date();

  const ws = wb.addWorksheet('Rapport Production', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
    views: [{ state: 'frozen', ySplit: 10 }],
  });
  ws.columns = [
    { width: 34 }, { width: 18 }, { width: 10 },
    { width: 22 }, { width: 22 }, { width: 14 }, { width: 12 }, { width: 30 },
  ];

  // Titre
  const t1 = ws.addRow(['RAPPORT DE PRODUCTION']); t1.height = 42;
  ws.mergeCells('A1:H1'); styleTitle(ws.getCell('A1'), 18);

  const t2 = ws.addRow([unit.project.name]); t2.height = 28;
  ws.mergeCells('A2:H2'); styleSubtitle(ws.getCell('A2'), 14);

  const t3 = ws.addRow([`Unité : ${unit.unitIdentifier}`]); t3.height = 22;
  ws.mergeCells('A3:H3');
  ws.getCell('A3').fill = solid('F0F9FF');
  ws.getCell('A3').font = { name: 'Calibri', italic: true, size: 12, color: { argb: '0369A1' } };
  ws.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

  addSep(ws, 8);
  addInfo(ws, 'Client :', unit.project.clientName);
  addInfo(ws, 'Date du rapport :', today);
  ws.addRow([]).height = 10;

  addKpis(ws, [
    { label: 'Total\néléments',  value: String(total),    fg: C.navyBg, bg: 'EFF6FF' },
    { label: 'En attente',       value: String(waiting),  fg: C.sGrayFg, bg: C.sGrayBg },
    { label: 'En cours',         value: String(inProg),   fg: C.sBlueFg, bg: C.sBlueBg },
    { label: 'Terminés',         value: String(done),     fg: C.sGreenFg, bg: C.sGreenBg },
    { label: 'Avancement moy.',  value: `${avgPct}%`,     fg: C.sAmberFg, bg: C.sAmberBg },
  ]);
  ws.addRow([]).height = 12;
  addSep(ws, 8);
  ws.addRow([]).height = 8;

  addTableHeaders(ws, ['DÉSIGNATION', 'DIMENSIONS', 'QTÉ', 'FINITION', 'STATUT', 'AVANCEMENT', 'RELIQUAT', 'REMARQUE CLIENT']);

  productionItems.forEach((item, idx) => {
    const r = ws.addRow([]); r.height = 22;
    styleData(r.getCell(1), idx); r.getCell(1).value = item.designation;
    r.getCell(1).font = { name: 'Calibri', bold: true, size: 10, color: { argb: '1E293B' } };
    styleData(r.getCell(2), idx, 'center'); r.getCell(2).value = item.dimensions;
    styleData(r.getCell(3), idx, 'center'); r.getCell(3).value = item.quantity;
    styleData(r.getCell(4), idx);           r.getCell(4).value = item.finishing.toUpperCase();
    styleStatus(r.getCell(5), item.status); r.getCell(5).value = STATUS_LABELS[item.status] ?? item.status;
    styleProgress(r.getCell(6), item.progressPercentage, idx); r.getCell(6).value = `${item.progressPercentage}%`;
    styleData(r.getCell(7), idx, 'center'); r.getCell(7).value = item.reliquat;
    if (item.reliquat > 0) {
      r.getCell(7).fill = solid('FEE2E2');
      r.getCell(7).font = { name: 'Calibri', bold: true, size: 10, color: { argb: 'DC2626' } };
    }
    styleData(r.getCell(8), idx); r.getCell(8).value = item.clientObservation ?? '';
    r.getCell(8).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
  });

  addFooter(ws, 8, today);

  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ─────────────────────────────────────────────────────────────────────────────
//  Rapport PROJET COMPLET (multi-onglets)
// ─────────────────────────────────────────────────────────────────────────────
export async function generateProjectReportExcel(projectData: {
  project: { name: string; clientName: string };
  units: Array<{
    unitIdentifier: string;
    productionItems: Array<{
      designation: string;
      dimensions: string;
      quantity: number;
      finishing: string;
      status: string;
      progressPercentage: number;
      reliquat: number;
      clientObservation?: string | null;
    }>;
  }>;
}): Promise<Buffer> {
  const { project, units } = projectData;
  const today = new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });

  const allItems = units.flatMap(u => u.productionItems);
  const total   = allItems.length;
  const done    = allItems.filter(i => i.status === 'LIVRE' || i.status === 'EN_POSE').length;
  const inProg  = allItems.filter(i => i.status === 'EN_COURS_FABRICATION' || i.status === 'TERMINE_USINE').length;
  const waiting = allItems.filter(i => i.status === 'ATTENTE_PLAN').length;
  const avgPct  = total > 0 ? Math.round(allItems.reduce((s, i) => s + i.progressPercentage, 0) / total) : 0;

  const wb = new ExcelJS.Workbook();
  wb.creator = "l'Atelier digital";
  wb.created = new Date();

  // ══ ONGLET RÉCAPITULATIF ═══════════════════════════════════════════════════
  const ws = wb.addWorksheet('Récapitulatif', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
  });
  ws.properties.tabColor = { argb: C.navyBg };
  ws.columns = [{ width: 30 }, { width: 20 }, { width: 18 }, { width: 16 }, { width: 16 }];

  const t1 = ws.addRow(['RAPPORT DE PRODUCTION — PROJET COMPLET']); t1.height = 42;
  ws.mergeCells('A1:E1'); styleTitle(ws.getCell('A1'), 17);

  const t2 = ws.addRow([project.name]); t2.height = 28;
  ws.mergeCells('A2:E2'); styleSubtitle(ws.getCell('A2'), 14);

  addSep(ws, 5);
  addInfo(ws, 'Client :', project.clientName);
  addInfo(ws, 'Date du rapport :', today);
  addInfo(ws, 'Nombre d\'unités :', String(units.length));
  ws.addRow([]).height = 10;

  addKpis(ws, [
    { label: 'Total\néléments', value: String(total),   fg: C.navyBg, bg: 'EFF6FF' },
    { label: 'En attente',      value: String(waiting), fg: C.sGrayFg, bg: C.sGrayBg },
    { label: 'En cours',        value: String(inProg),  fg: C.sBlueFg, bg: C.sBlueBg },
    { label: 'Terminés',        value: String(done),    fg: C.sGreenFg, bg: C.sGreenBg },
    { label: 'Avancement moy.', value: `${avgPct}%`,    fg: C.sAmberFg, bg: C.sAmberBg },
  ]);
  ws.addRow([]).height = 12;
  addSep(ws, 5);
  ws.addRow([]).height = 8;

  // Sous-titre tableau unités
  const stRow = ws.addRow(['DÉTAIL PAR UNITÉ']); stRow.height = 24;
  ws.mergeCells(`A${stRow.number}:E${stRow.number}`);
  ws.getCell(`A${stRow.number}`).fill = solid(C.subBg);
  ws.getCell(`A${stRow.number}`).font = { name: 'Calibri', bold: true, size: 12, color: { argb: C.subText } };
  ws.getCell(`A${stRow.number}`).alignment = { horizontal: 'center', vertical: 'middle' };

  addTableHeaders(ws, ['UNITÉ', 'NB ÉLÉMENTS', 'TERMINÉS', 'EN COURS', 'AVANCEMENT'], 26);

  units.forEach((unit, idx) => {
    const ui   = unit.productionItems.length;
    const uc   = unit.productionItems.filter(i => i.status === 'LIVRE' || i.status === 'EN_POSE').length;
    const uip  = unit.productionItems.filter(i => i.status === 'EN_COURS_FABRICATION' || i.status === 'TERMINE_USINE').length;
    const upct = ui > 0 ? Math.round(unit.productionItems.reduce((s, i) => s + i.progressPercentage, 0) / ui) : 0;

    const r = ws.addRow([]); r.height = 22;
    styleData(r.getCell(1), idx); r.getCell(1).value = unit.unitIdentifier;
    r.getCell(1).font = { name: 'Calibri', bold: true, size: 10, color: { argb: C.navyBg } };
    styleData(r.getCell(2), idx, 'center'); r.getCell(2).value = ui;
    styleData(r.getCell(3), idx, 'center'); r.getCell(3).value = uc;
    if (uc > 0) r.getCell(3).font = { name: 'Calibri', bold: true, size: 10, color: { argb: C.sGreenFg } };
    styleData(r.getCell(4), idx, 'center'); r.getCell(4).value = uip;
    styleProgress(r.getCell(5), upct, idx); r.getCell(5).value = `${upct}%`;
  });

  addFooter(ws, 5, today);

  // ══ ONGLET PAR UNITÉ ══════════════════════════════════════════════════════
  const tabPalette = ['1E3A5F', '1D4ED8', '065F46', '92400E', '6D28D9', '0369A1'];

  units.forEach((unit, unitIdx) => {
    const sheetName = unit.unitIdentifier.substring(0, 28);
    const wsU = wb.addWorksheet(sheetName, {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
      views: [{ state: 'frozen', ySplit: 8 }],
    });
    wsU.properties.tabColor = { argb: tabPalette[unitIdx % tabPalette.length] };
    wsU.columns = [
      { width: 34 }, { width: 18 }, { width: 10 },
      { width: 22 }, { width: 22 }, { width: 14 }, { width: 12 }, { width: 30 },
    ];

    const ut1 = wsU.addRow([`DÉTAIL — ${unit.unitIdentifier}`]); ut1.height = 36;
    wsU.mergeCells('A1:H1'); styleTitle(wsU.getCell('A1'), 15);

    const ut2 = wsU.addRow([project.name]); ut2.height = 24;
    wsU.mergeCells('A2:H2'); styleSubtitle(wsU.getCell('A2'), 12);

    addSep(wsU, 8);
    addInfo(wsU, 'Client :', project.clientName);
    addInfo(wsU, 'Date du rapport :', today);
    wsU.addRow([]).height = 8;

    addTableHeaders(wsU, ['DÉSIGNATION', 'DIMENSIONS', 'QTÉ', 'FINITION', 'STATUT', 'AVANCEMENT', 'RELIQUAT', 'REMARQUE CLIENT']);

    unit.productionItems.forEach((item, idx) => {
      const r = wsU.addRow([]); r.height = 22;
      styleData(r.getCell(1), idx); r.getCell(1).value = item.designation;
      r.getCell(1).font = { name: 'Calibri', bold: true, size: 10, color: { argb: '1E293B' } };
      styleData(r.getCell(2), idx, 'center'); r.getCell(2).value = item.dimensions;
      styleData(r.getCell(3), idx, 'center'); r.getCell(3).value = item.quantity;
      styleData(r.getCell(4), idx);           r.getCell(4).value = item.finishing.toUpperCase();
      styleStatus(r.getCell(5), item.status); r.getCell(5).value = STATUS_LABELS[item.status] ?? item.status;
      styleProgress(r.getCell(6), item.progressPercentage, idx); r.getCell(6).value = `${item.progressPercentage}%`;
      styleData(r.getCell(7), idx, 'center'); r.getCell(7).value = item.reliquat;
      if (item.reliquat > 0) {
        r.getCell(7).fill = solid('FEE2E2');
        r.getCell(7).font = { name: 'Calibri', bold: true, size: 10, color: { argb: 'DC2626' } };
      }
      styleData(r.getCell(8), idx); r.getCell(8).value = item.clientObservation ?? '';
      r.getCell(8).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    });

    addFooter(wsU, 8, today);
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}
