import puppeteer from 'puppeteer';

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
    // NOTE: internalObservation est VOLONTAIREMENT EXCLU
  }>;
}

// Mapping des statuts vers des labels français
const STATUS_LABELS: Record<string, string> = {
  ATTENTE_PLAN: 'Attente Plan',
  EN_COURS_FABRICATION: 'En Fabrication',
  TERMINE_USINE: 'Prêt pour Pose',
  LIVRE: 'Livré',
  EN_POSE: 'Pose Terminée',
};

// Générer le template HTML avec un design premium et professionnel
function generateHTMLTemplate(data: UnitReportData): string {
  const { unit, productionItems } = data;
  const currentDate = new Date().toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculer les statistiques globales
  const totalItems = productionItems.length;
  const completedItems = productionItems.filter(item => item.progressPercentage === 100).length;
  const averageProgress = totalItems > 0 
    ? Math.round(productionItems.reduce((sum, item) => sum + item.progressPercentage, 0) / totalItems)
    : 0;

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rapport de Production - ${unit.unitIdentifier}</title>
  <style>
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: #f8fafc;
      padding: 20px;
    }
    
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
    }
    
    /* En-tête premium avec bordure élégante */
    .header {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      padding: 40px;
      position: relative;
      border-bottom: 4px solid #6366f1;
    }
    
    .header::after {
      content: '';
      position: absolute;
      bottom: -4px;
      left: 0;
      width: 100%;
      height: 4px;
      background: linear-gradient(90deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%);
    }
    
    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    
    .header-left h1 {
      color: white;
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 12px;
      letter-spacing: -0.5px;
    }
    
    .header-left .project-name {
      color: #cbd5e1;
      font-size: 18px;
      font-weight: 500;
      margin-bottom: 8px;
    }
    
    .header-left .unit-id {
      color: #6366f1;
      background: rgba(99, 102, 241, 0.15);
      display: inline-block;
      padding: 6px 16px;
      border-radius: 6px;
      font-size: 16px;
      font-weight: 600;
      border: 1px solid rgba(99, 102, 241, 0.3);
    }
    
    .header-right {
      text-align: right;
    }
    
    .info-block {
      margin-bottom: 16px;
    }
    
    .info-label {
      color: #94a3b8;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }
    
    .info-value {
      color: white;
      font-size: 16px;
      font-weight: 600;
    }
    
    /* Section statistiques avec design moderne */
    .stats-section {
      padding: 30px 40px;
      background: linear-gradient(to bottom, #f8fafc, white);
      border-bottom: 1px solid #e2e8f0;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
    }
    
    .stat-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      transition: all 0.3s ease;
    }
    
    .stat-card:hover {
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
      border-color: #6366f1;
    }
    
    .stat-label {
      color: #64748b;
      font-size: 13px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
    }
    
    .stat-value {
      font-size: 36px;
      font-weight: 700;
      line-height: 1;
    }
    
    .stat-value.total { color: #1e293b; }
    .stat-value.completed { color: #10b981; }
    .stat-value.progress { color: #6366f1; }
    
    /* Section table premium */
    .table-section {
      padding: 40px;
    }
    
    .section-title {
      font-size: 22px;
      font-weight: 700;
      color: #1e293b;
      margin-bottom: 24px;
      padding-bottom: 12px;
      border-bottom: 2px solid #e2e8f0;
    }
    
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    }
    
    thead {
      background: linear-gradient(to bottom, #f8fafc, #f1f5f9);
    }
    
    th {
      padding: 14px 16px;
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      border-bottom: 2px solid #cbd5e1;
    }
    
    th.center { text-align: center; }
    
    tbody tr {
      border-bottom: 1px solid #e2e8f0;
      transition: background-color 0.2s ease;
    }
    
    tbody tr:last-child {
      border-bottom: none;
    }
    
    tbody tr:hover {
      background-color: #f8fafc;
    }
    
    tbody tr:nth-child(even) {
      background-color: #fafbfc;
    }
    
    td {
      padding: 16px;
      font-size: 14px;
      color: #334155;
    }
    
    td.designation {
      font-weight: 600;
      color: #1e293b;
    }
    
    td.center {
      text-align: center;
    }
    
    /* Badges de statut élégants */
    .status-badge {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.3px;
    }
    
    .status-completed {
      background: #d1fae5;
      color: #065f46;
      border: 1px solid #10b981;
    }
    
    .status-in-progress {
      background: #dbeafe;
      color: #1e40af;
      border: 1px solid #3b82f6;
    }
    
    .status-waiting {
      background: #f3f4f6;
      color: #1f2937;
      border: 1px solid #9ca3af;
    }
    
    /* Barre de progression moderne */
    .progress-container {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .progress-bar {
      flex: 1;
      height: 10px;
      background: #e2e8f0;
      border-radius: 5px;
      overflow: hidden;
      position: relative;
    }
    
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #6366f1 0%, #8b5cf6 100%);
      border-radius: 5px;
      transition: width 0.3s ease;
    }
    
    .progress-text {
      font-size: 13px;
      font-weight: 700;
      color: #475569;
      min-width: 45px;
      text-align: right;
    }
    
    .reliquat {
      font-weight: 600;
    }
    
    .reliquat.alert {
      color: #dc2626;
      background: #fee2e2;
      padding: 4px 8px;
      border-radius: 4px;
    }
    
    /* Footer élégant */
    .footer {
      background: #f8fafc;
      padding: 24px 40px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
    }
    
    .footer-main {
      font-size: 13px;
      color: #64748b;
      margin-bottom: 8px;
    }
    
    .footer-sub {
      font-size: 11px;
      color: #94a3b8;
      font-style: italic;
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- En-tête Premium -->
    <div class="header">
      <div class="header-content">
        <div class="header-left">
          <h1>RAPPORT DE PRODUCTION</h1>
          <div class="project-name">${unit.project.name}</div>
          <div class="unit-id">${unit.unitIdentifier}</div>
        </div>
        <div class="header-right">
          <div class="info-block">
            <div class="info-label">Date du Rapport</div>
            <div class="info-value">${currentDate}</div>
          </div>
          <div class="info-block">
            <div class="info-label">Client</div>
            <div class="info-value">${unit.project.clientName}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Statistiques -->
    <div class="stats-section">
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Éléments</div>
          <div class="stat-value total">${totalItems}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Éléments Terminés</div>
          <div class="stat-value completed">${completedItems}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avancement Moyen</div>
          <div class="stat-value progress">${averageProgress}%</div>
        </div>
      </div>
    </div>

    <!-- Tableau des éléments -->
    <div class="table-section">
      <div class="section-title">Détail des Éléments de Production</div>
      
      <table>
        <thead>
          <tr>
            <th>DÉSIGNATION</th>
            <th>DIMENSIONS</th>
            <th class="center">QTÉ</th>
            <th>FINITION</th>
            <th>STATUT</th>
            <th>AVANCEMENT</th>
            <th class="center">RELIQUAT</th>
          </tr>
        </thead>
        <tbody>
          ${productionItems.map(item => {
            const statusClass =
              item.progressPercentage === 100 ? 'status-completed' :
              item.progressPercentage >= 50 ? 'status-in-progress' :
              'status-waiting';

            return `
            <tr>
              <td class="designation">
                ${item.designation}
                ${item.clientObservation ? `<div style="font-size:11px;color:#475569;font-weight:400;margin-top:4px;font-style:italic;">${item.clientObservation}</div>` : ''}
              </td>
              <td>${item.dimensions}</td>
              <td class="center"><strong>${item.quantity}</strong></td>
              <td>${item.finishing}</td>
              <td>
                <span class="status-badge ${statusClass}">
                  ${STATUS_LABELS[item.status] || item.status}
                </span>
              </td>
              <td>
                <div class="progress-container">
                  <div class="progress-bar">
                    <div class="progress-fill" style="width: ${item.progressPercentage}%"></div>
                  </div>
                  <span class="progress-text">${item.progressPercentage}%</span>
                </div>
              </td>
              <td class="center">
                ${item.reliquat > 0
                  ? `<span class="reliquat alert">${item.reliquat}</span>`
                  : `<span class="reliquat">-</span>`
                }
              </td>
            </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div class="footer-main">
        Ce rapport a été généré automatiquement le ${currentDate}
      </div>
      <div class="footer-sub">
        l'Atelier digital - Système de Gestion de Production Premium
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Générer un PDF à partir des données d'une unité
 * NOTE IMPORTANTE: Le champ internalObservation n'est JAMAIS inclus dans le PDF
 */
export async function generateUnitReportPDF(data: UnitReportData): Promise<Buffer> {
  let browser;
  
  try {
    // Lancer Puppeteer
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    
    const page = await browser.newPage();
    
    // Générer le HTML
    const htmlContent = generateHTMLTemplate(data);
    
    // Charger le contenu HTML
    await page.setContent(htmlContent, {
      waitUntil: 'networkidle0',
    });
    
    // Générer le PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '0',
        right: '0',
        bottom: '0',
        left: '0',
      },
    });
    
    await browser.close();
    
    return Buffer.from(pdfBuffer);
  } catch (error) {
    if (browser) {
      await browser.close();
    }
    throw error;
  }
}

// ─── Types pour le rapport projet ────────────────────────────────────────────

interface ProjectReportData {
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
}

function generateProjectHTMLTemplate(data: ProjectReportData): string {
  const { project, units } = data;
  const currentDate = new Date().toLocaleDateString('fr-FR', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const allItems = units.flatMap(u => u.productionItems);
  const totalItems = allItems.length;
  const completedItems = allItems.filter(i => i.progressPercentage === 100).length;
  const averageProgress = totalItems > 0
    ? Math.round(allItems.reduce((s, i) => s + i.progressPercentage, 0) / totalItems)
    : 0;

  const unitSections = units.map(unit => {
    const items = unit.productionItems;
    const unitAvg = items.length > 0
      ? Math.round(items.reduce((s, i) => s + i.progressPercentage, 0) / items.length)
      : 0;

    const rows = items.map(item => {
      const statusClass =
        item.progressPercentage === 100 ? 'status-completed' :
        item.progressPercentage >= 50 ? 'status-in-progress' :
        'status-waiting';
      return `
        <tr>
          <td class="designation">
            ${item.designation}
            ${item.clientObservation ? `<div style="font-size:11px;color:#475569;font-weight:400;margin-top:3px;font-style:italic;">${item.clientObservation}</div>` : ''}
          </td>
          <td>${item.dimensions}</td>
          <td class="center"><strong>${item.quantity}</strong></td>
          <td>${item.finishing}</td>
          <td><span class="status-badge ${statusClass}">${STATUS_LABELS[item.status] || item.status}</span></td>
          <td>
            <div class="progress-container">
              <div class="progress-bar"><div class="progress-fill" style="width:${item.progressPercentage}%"></div></div>
              <span class="progress-text">${item.progressPercentage}%</span>
            </div>
          </td>
          <td class="center">${item.reliquat > 0 ? `<span class="reliquat alert">${item.reliquat}</span>` : '<span class="reliquat">-</span>'}</td>
        </tr>`;
    }).join('');

    return `
      <div class="unit-section">
        <div class="unit-header">
          <span class="unit-id">${unit.unitIdentifier}</span>
          <span class="unit-avg">${unitAvg}% moyen · ${items.length} élément${items.length !== 1 ? 's' : ''}</span>
        </div>
        ${items.length === 0 ? '<p style="color:#94a3b8;font-size:13px;padding:12px 0;">Aucun élément de production</p>' : `
        <table>
          <thead>
            <tr>
              <th>DÉSIGNATION</th><th>DIMENSIONS</th><th class="center">QTÉ</th>
              <th>FINITION</th><th>STATUT</th><th>AVANCEMENT</th><th class="center">RELIQUAT</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`}
      </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Rapport Projet - ${project.name}</title>
  <style>
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif; background:#f8fafc; padding:20px; }
    .container { max-width:1200px; margin:0 auto; background:white; }
    .header { background:linear-gradient(135deg,#1e293b 0%,#334155 100%); padding:36px 40px; position:relative; border-bottom:4px solid #6366f1; }
    .header::after { content:''; position:absolute; bottom:-4px; left:0; width:100%; height:4px; background:linear-gradient(90deg,#6366f1 0%,#8b5cf6 50%,#ec4899 100%); }
    .header-content { display:flex; justify-content:space-between; align-items:flex-start; }
    .header h1 { color:white; font-size:28px; font-weight:700; margin-bottom:8px; }
    .header .project-name { color:#cbd5e1; font-size:16px; margin-bottom:6px; }
    .info-label { color:#94a3b8; font-size:11px; text-transform:uppercase; letter-spacing:1px; margin-bottom:3px; }
    .info-value { color:white; font-size:15px; font-weight:600; }
    .stats-section { padding:24px 40px; background:linear-gradient(to bottom,#f8fafc,white); border-bottom:1px solid #e2e8f0; }
    .stats-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; }
    .stat-card { background:white; border:1px solid #e2e8f0; border-radius:10px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,.1); }
    .stat-label { color:#64748b; font-size:12px; font-weight:500; text-transform:uppercase; letter-spacing:.5px; margin-bottom:6px; }
    .stat-value { font-size:32px; font-weight:700; line-height:1; }
    .stat-value.total { color:#1e293b; }
    .stat-value.completed { color:#10b981; }
    .stat-value.progress { color:#6366f1; }
    .units-section { padding:32px 40px; }
    .units-section-title { font-size:20px; font-weight:700; color:#1e293b; margin-bottom:20px; padding-bottom:10px; border-bottom:2px solid #e2e8f0; }
    .unit-section { margin-bottom:28px; }
    .unit-header { display:flex; justify-content:space-between; align-items:center; background:#f1f5f9; border-left:4px solid #6366f1; padding:10px 16px; border-radius:0 8px 8px 0; margin-bottom:12px; }
    .unit-id { font-size:16px; font-weight:700; color:#1e3a5f; }
    .unit-avg { font-size:13px; color:#64748b; font-weight:500; }
    table { width:100%; border-collapse:separate; border-spacing:0; border:1px solid #e2e8f0; border-radius:8px; overflow:hidden; }
    thead { background:linear-gradient(to bottom,#f8fafc,#f1f5f9); }
    th { padding:12px 14px; text-align:left; font-size:10px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:.8px; border-bottom:2px solid #cbd5e1; }
    th.center { text-align:center; }
    tbody tr { border-bottom:1px solid #e2e8f0; }
    tbody tr:last-child { border-bottom:none; }
    tbody tr:nth-child(even) { background:#fafbfc; }
    td { padding:12px 14px; font-size:13px; color:#334155; }
    td.designation { font-weight:600; color:#1e293b; }
    td.center { text-align:center; }
    .status-badge { display:inline-block; padding:4px 10px; border-radius:5px; font-size:11px; font-weight:600; }
    .status-completed { background:#d1fae5; color:#065f46; border:1px solid #10b981; }
    .status-in-progress { background:#dbeafe; color:#1e40af; border:1px solid #3b82f6; }
    .status-waiting { background:#f3f4f6; color:#1f2937; border:1px solid #9ca3af; }
    .progress-container { display:flex; align-items:center; gap:8px; }
    .progress-bar { flex:1; height:8px; background:#e2e8f0; border-radius:4px; overflow:hidden; }
    .progress-fill { height:100%; background:linear-gradient(90deg,#6366f1 0%,#8b5cf6 100%); border-radius:4px; }
    .progress-text { font-size:12px; font-weight:700; color:#475569; min-width:38px; text-align:right; }
    .reliquat { font-weight:600; }
    .reliquat.alert { color:#dc2626; background:#fee2e2; padding:3px 7px; border-radius:4px; }
    .footer { background:#f8fafc; padding:20px 40px; border-top:1px solid #e2e8f0; text-align:center; }
    .footer-main { font-size:12px; color:#64748b; margin-bottom:6px; }
    .footer-sub { font-size:11px; color:#94a3b8; font-style:italic; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="header-content">
        <div>
          <h1>RAPPORT DE PRODUCTION</h1>
          <div class="project-name">${project.name}</div>
        </div>
        <div style="text-align:right;">
          <div class="info-label">Date du Rapport</div>
          <div class="info-value">${currentDate}</div>
          <div class="info-label" style="margin-top:10px;">Client</div>
          <div class="info-value">${project.clientName}</div>
        </div>
      </div>
    </div>

    <div class="stats-section">
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Éléments</div>
          <div class="stat-value total">${totalItems}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Éléments Terminés</div>
          <div class="stat-value completed">${completedItems}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Avancement Moyen</div>
          <div class="stat-value progress">${averageProgress}%</div>
        </div>
      </div>
    </div>

    <div class="units-section">
      <div class="units-section-title">Détail par Unité (${units.length} unité${units.length !== 1 ? 's' : ''})</div>
      ${unitSections}
    </div>

    <div class="footer">
      <div class="footer-main">Ce rapport a été généré automatiquement le ${currentDate}</div>
      <div class="footer-sub">l'Atelier digital — Système de Gestion de Production Premium</div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Générer un PDF complet pour un projet (toutes unités)
 * NOTE: internalObservation n'est JAMAIS inclus dans le PDF
 */
export async function generateProjectReportPDF(data: ProjectReportData): Promise<Buffer> {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(generateProjectHTMLTemplate(data), { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
    await browser.close();
    return Buffer.from(pdfBuffer);
  } catch (error) {
    if (browser) await browser.close();
    throw error;
  }
}
