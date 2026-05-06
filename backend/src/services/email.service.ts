import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ── Labels & couleurs statuts ────────────────────────────────────────────────
const STATUS_LABELS: Record<string, string> = {
  ATTENTE_PLAN:         'Attente Plan',
  EN_COURS_FABRICATION: 'En Fabrication',
  TERMINE_USINE:        'Prêt pour Pose',
  LIVRE:                'Livré',
  EN_POSE:              'Pose Terminée',
};

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  ATTENTE_PLAN:         { bg: '#F1F5F9', text: '#374151', border: '#CBD5E1' },
  EN_COURS_FABRICATION: { bg: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD' },
  TERMINE_USINE:        { bg: '#FEF3C7', text: '#92400E', border: '#FCD34D' },
  LIVRE:                { bg: '#D1FAE5', text: '#065F46', border: '#6EE7B7' },
  EN_POSE:              { bg: '#E0E7FF', text: '#3730A3', border: '#A5B4FC' },
};

function statusBadge(status: string): string {
  const c = STATUS_COLORS[status] ?? { bg: '#F3F4F6', text: '#374151', border: '#D1D5DB' };
  return `<span style="display:inline-block;background:${c.bg};color:${c.text};border:1px solid ${c.border};padding:3px 10px;border-radius:20px;font-size:13px;font-weight:600;">${STATUS_LABELS[status] ?? status}</span>`;
}

interface SendReportOptions {
  to: string;
  subject: string;
  projectName: string;
  clientName: string;
  bodyText: string;
  attachmentBuffer: Buffer;
  attachmentFilename: string;
  attachmentMimeType: string;
}

export async function sendReportByEmail(opts: SendReportOptions): Promise<void> {
  const dateStr = new Date().toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: opts.to,
    subject: opts.subject,
    text: opts.bodyText,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:auto;background:#f8fafc;padding:24px;border-radius:16px;">

        <!-- En-tête -->
        <div style="background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%);padding:28px 32px;border-radius:12px;margin-bottom:24px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <h1 style="color:#ffffff;margin:0 0 6px;font-size:20px;font-weight:700;letter-spacing:-0.3px;">
                  l'Atelier digital
                </h1>
                <p style="color:#93c5fd;margin:0;font-size:13px;">Excellence &amp; Précision</p>
              </td>
              <td align="right">
                <span style="background:rgba(255,255,255,0.15);color:#e0f2fe;font-size:12px;padding:4px 10px;border-radius:20px;">
                  ${dateStr}
                </span>
              </td>
            </tr>
          </table>
        </div>

        <!-- Corps -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px 28px;margin-bottom:20px;">
          <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 16px;">Bonjour,</p>
          <div style="white-space:pre-line;color:#374151;font-size:15px;line-height:1.7;margin:0 0 20px;">${opts.bodyText}</div>
          <div style="background:#eff6ff;border-left:4px solid #3b82f6;border-radius:0 8px 8px 0;padding:14px 18px;margin-bottom:20px;">
            <p style="color:#1e3a5f;font-weight:700;font-size:15px;margin:0 0 4px;">${opts.projectName}</p>
            <p style="color:#64748b;font-size:13px;margin:0;">Client : ${opts.clientName}</p>
          </div>
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;padding:12px;background:#fefce8;border-radius:8px;border:1px solid #fde68a;">
            ℹ️ Les observations internes ne sont jamais incluses dans ce rapport.
          </p>
        </div>

        <!-- Pied de page -->
        <p style="color:#94a3b8;font-size:12px;text-align:center;margin:0;">
          Ce message a été généré automatiquement par le système de suivi de production.<br>
          l'Atelier digital — Tous droits réservés.
        </p>

      </div>
    `,
    attachments: [
      {
        filename: opts.attachmentFilename,
        content: opts.attachmentBuffer,
        contentType: opts.attachmentMimeType,
      },
    ],
  });
}

// ── Notification changement de statut ─────────────────────────────────────

export interface StatusChangePayload {
  item: {
    designation: string;
    dimensions: string;
    quantity: number;
    finishing: string;
    internalObservation?: string | null;
    clientObservation?: string | null;
    reliquat?: number;
  };
  projectName: string;
  clientName: string;
  unitIdentifier: string;
  oldStatus: string;
  newStatus: string;
  changedBy?: string;
}

export async function sendStatusChangeNotification(payload: StatusChangePayload): Promise<void> {
  const managerEmail = process.env.MANAGER_EMAIL;
  if (!managerEmail) return; // pas configuré, on ignore silencieusement

  const dateStr = new Date().toLocaleString('fr-FR', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const oldBadge = statusBadge(payload.oldStatus);
  const newBadge = statusBadge(payload.newStatus);

  const observationBlock = payload.item.internalObservation
    ? `<div style="margin-top:16px;padding:12px 16px;background:#fefce8;border:1px solid #fde68a;border-radius:8px;">
        <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:.5px;">Observation interne</p>
        <p style="margin:0;font-size:14px;color:#78350f;white-space:pre-line;">${payload.item.internalObservation}</p>
       </div>`
    : '';

  const clientObsBlock = payload.item.clientObservation
    ? `<div style="margin-top:12px;padding:12px 16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;">
        <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:.5px;">Remarque client</p>
        <p style="margin:0;font-size:14px;color:#14532d;white-space:pre-line;">${payload.item.clientObservation}</p>
       </div>`
    : '';

  const reliquatBlock = payload.item.reliquat && payload.item.reliquat > 0
    ? `<div style="margin-top:12px;padding:12px 16px;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;">
        <p style="margin:0;font-size:14px;color:#9a3412;"><strong>Reliquat :</strong> ${payload.item.reliquat}</p>
       </div>`
    : '';

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: managerEmail,
    subject: `🔄 Changement de statut — ${payload.item.designation} (${payload.projectName})`,
    text: `Changement de statut : ${payload.item.designation}\n${STATUS_LABELS[payload.oldStatus] ?? payload.oldStatus} → ${STATUS_LABELS[payload.newStatus] ?? payload.newStatus}\nProjet : ${payload.projectName} | Unité : ${payload.unitIdentifier} | Client : ${payload.clientName}`,
    html: `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:auto;background:#f8fafc;padding:20px;border-radius:16px;">

        <!-- En-tête -->
        <div style="background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%);padding:22px 28px;border-radius:12px;margin-bottom:20px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>
                <p style="color:#93c5fd;margin:0 0 2px;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Notification Manager</p>
                <h1 style="color:#ffffff;margin:0;font-size:18px;font-weight:700;">Changement de statut</h1>
                <p style="color:#94a3b8;margin:4px 0 0;font-size:12px;">l'Atelier digital</p>
              </td>
              <td align="right" valign="top">
                <span style="background:rgba(255,255,255,0.12);color:#e0f2fe;font-size:11px;padding:4px 10px;border-radius:20px;white-space:nowrap;">
                  ${dateStr}
                </span>
              </td>
            </tr>
          </table>
        </div>

        <!-- Bloc projet / unité -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px;margin-bottom:16px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding-right:12px;">
                <p style="margin:0 0 2px;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Projet</p>
                <p style="margin:0;font-size:15px;font-weight:700;color:#1e3a5f;">${payload.projectName}</p>
                <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Client : ${payload.clientName}</p>
              </td>
              <td align="right">
                <p style="margin:0 0 2px;font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Unité</p>
                <p style="margin:0;font-size:15px;font-weight:700;color:#1e3a5f;">${payload.unitIdentifier}</p>
              </td>
            </tr>
          </table>
        </div>

        <!-- Changement de statut -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:16px;text-align:center;">
          <p style="margin:0 0 12px;font-size:13px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Transition de statut</p>
          <div style="display:flex;align-items:center;justify-content:center;gap:12px;">
            ${oldBadge}
            <span style="font-size:20px;color:#94a3b8;">&#8594;</span>
            ${newBadge}
          </div>
        </div>

        <!-- Détails de l'élément -->
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px;margin-bottom:16px;">
          <p style="margin:0 0 12px;font-size:13px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Détails de l'élément</p>
          <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;">
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="font-size:13px;color:#94a3b8;font-weight:600;width:40%;">Désignation</td>
              <td style="font-size:14px;color:#1e293b;font-weight:700;">${payload.item.designation}</td>
            </tr>
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="font-size:13px;color:#94a3b8;font-weight:600;">Dimensions</td>
              <td style="font-size:14px;color:#1e293b;">${payload.item.dimensions}</td>
            </tr>
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="font-size:13px;color:#94a3b8;font-weight:600;">Quantité</td>
              <td style="font-size:14px;color:#1e293b;">${payload.item.quantity}</td>
            </tr>
            <tr>
              <td style="font-size:13px;color:#94a3b8;font-weight:600;">Finition</td>
              <td style="font-size:14px;color:#1e293b;">${payload.item.finishing}</td>
            </tr>
          </table>
          ${observationBlock}
          ${clientObsBlock}
          ${reliquatBlock}
        </div>

        <!-- Pied de page -->
        <p style="color:#94a3b8;font-size:11px;text-align:center;margin:0;">
          Notification automatique du système de suivi &mdash; l'Atelier digital
        </p>
      </div>
    `,
  });
}
