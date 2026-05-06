import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateUnitDto } from '../types';
import { generateUnitReportPDF } from '../services/pdf.service';
import { generateUnitReportExcel } from '../services/excel.service';
import { sendReportByEmail } from '../services/email.service';

// GET /api/units - Obtenir toutes les unités
export const getAllUnits = async (req: Request, res: Response) => {
  try {
    const units = await prisma.unit.findMany({
      include: {
        project: true,
        productionItems: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    res.json(units);
  } catch (error) {
    console.error('Error fetching units:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des unités' });
  }
};

// GET /api/units/:id - Obtenir une unité par ID
export const getUnitById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        project: true,
        productionItems: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });
    
    if (!unit) {
      return res.status(404).json({ error: 'Unité non trouvée' });
    }
    
    res.json(unit);
  } catch (error) {
    console.error('Error fetching unit:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de l\'unité' });
  }
};

// POST /api/units - Créer une nouvelle unité
export const createUnit = async (req: Request, res: Response) => {
  try {
    const { unitIdentifier, internalObservation, projectId }: CreateUnitDto = req.body;
    
    if (!unitIdentifier || !projectId) {
      return res.status(400).json({ error: 'L\'identifiant de l\'unité et l\'ID du projet sont requis' });
    }
    
    const unit = await prisma.unit.create({
      data: {
        unitIdentifier,
        internalObservation,
        projectId,
      },
      include: {
        project: true,
      },
    });
    
    res.status(201).json(unit);
  } catch (error) {
    console.error('Error creating unit:', error);
    res.status(500).json({ error: 'Erreur lors de la création de l\'unité' });
  }
};

// PUT /api/units/:id - Mettre à jour une unité
export const updateUnit = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { unitIdentifier, internalObservation } = req.body;
    
    const unit = await prisma.unit.update({
      where: { id },
      data: {
        ...(unitIdentifier && { unitIdentifier }),
        ...(internalObservation !== undefined && { internalObservation }),
      },
      include: {
        project: true,
      },
    });
    
    res.json(unit);
  } catch (error) {
    console.error('Error updating unit:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'unité' });
  }
};

// DELETE /api/units/:id - Supprimer une unité
export const deleteUnit = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    await prisma.unit.delete({
      where: { id },
    });
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting unit:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'unité' });
  }
};

// GET /api/units/:id/report - Générer un rapport PDF pour une unité
// IMPORTANT: Le champ internalObservation est STRICTEMENT EXCLU du PDF
export const generateUnitReport = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Récupérer les données de l'unité
    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            name: true,
            clientName: true,
          },
        },
        productionItems: {
          select: {
            designation: true,
            dimensions: true,
            quantity: true,
            finishing: true,
            status: true,
            progressPercentage: true,
            reliquat: true,
            clientObservation: true,
            // internalObservation est VOLONTAIREMENT EXCLU
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!unit) {
      return res.status(404).json({ error: 'Unité non trouvée' });
    }

    // Préparer les données pour le PDF
    const reportData = {
      unit: {
        id: unit.id,
        unitIdentifier: unit.unitIdentifier,
        project: unit.project,
      },
      productionItems: unit.productionItems,
    };
    
    // Générer le PDF
    const pdfBuffer = await generateUnitReportPDF(reportData);
    
    // Définir les en-têtes HTTP pour le téléchargement du PDF
    const filename = `Rapport_${unit.project.name}_${unit.unitIdentifier}_${Date.now()}.pdf`
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating unit report:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du rapport PDF' });
  }
};

// GET /api/units/:id/report-excel - Générer un rapport Excel pour une unité
export const generateUnitReportExcelController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Récupérer les données de l'unité
    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            name: true,
            clientName: true,
          },
        },
        productionItems: {
          select: {
            designation: true,
            dimensions: true,
            quantity: true,
            finishing: true,
            status: true,
            progressPercentage: true,
            reliquat: true,
            clientObservation: true,
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    });

    if (!unit) {
      return res.status(404).json({ error: 'Unité non trouvée' });
    }

    // Préparer les données pour l'Excel
    const reportData = {
      unit: {
        id: unit.id,
        unitIdentifier: unit.unitIdentifier,
        project: unit.project,
      },
      productionItems: unit.productionItems,
    };
    
    // Générer l'Excel
    const excelBuffer = await generateUnitReportExcel(reportData);
    
    // Définir les en-têtes HTTP pour le téléchargement de l'Excel
    const filename = `Rapport_${unit.project.name}_${unit.unitIdentifier}_${Date.now()}.xlsx`
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    res.send(excelBuffer);
  } catch (error) {
    console.error('Error generating unit Excel report:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du rapport Excel' });
  }
};

// POST /api/units/:id/send-report-email - Envoyer le rapport par email
export const sendUnitReportByEmailController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { recipientEmail, format = 'excel', subject, message } = req.body as {
      recipientEmail: string;
      format?: 'pdf' | 'excel';
      subject?: string;
      message?: string;
    };

    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({ error: 'Adresse email invalide' });
    }

    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        project: { select: { name: true, clientName: true } },
        productionItems: {
          select: {
            designation: true,
            dimensions: true,
            quantity: true,
            finishing: true,
            status: true,
            progressPercentage: true,
            reliquat: true,
            clientObservation: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!unit) {
      return res.status(404).json({ error: 'Unité non trouvée' });
    }

    const reportData = {
      unit: { id: unit.id, unitIdentifier: unit.unitIdentifier, project: unit.project },
      productionItems: unit.productionItems,
    };

    const safeName = `${unit.project.name}_${unit.unitIdentifier}`
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');

    let buffer: Buffer;
    let filename: string;
    let mimeType: string;

    if (format === 'pdf') {
      buffer = await generateUnitReportPDF(reportData);
      filename = `Rapport_${safeName}.pdf`;
      mimeType = 'application/pdf';
    } else {
      buffer = await generateUnitReportExcel(reportData);
      filename = `Rapport_${safeName}.xlsx`;
      mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    await sendReportByEmail({
      to: recipientEmail,
      subject: subject?.trim() || `Rapport — ${unit.unitIdentifier} · ${unit.project.name}`,
      projectName: unit.project.name,
      clientName: unit.project.clientName,
      bodyText: message?.trim() || `Rapport ${format.toUpperCase()} de l'unité "${unit.unitIdentifier}" (${unit.project.name}).`,
      attachmentBuffer: buffer,
      attachmentFilename: filename,
      attachmentMimeType: mimeType,
    });

    res.json({ success: true, message: `Rapport envoyé à ${recipientEmail}` });
  } catch (error) {
    console.error('Error sending unit report email:', error);
    res.status(500).json({ error: "Erreur lors de l'envoi de l'email" });
  }
};
