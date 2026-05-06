import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateProjectDto } from '../types';
import { generateProjectReportExcel } from '../services/excel.service';
import { generateProjectReportPDF } from '../services/pdf.service';
import { sendReportByEmail } from '../services/email.service';

// GET /api/projects - Obtenir tous les projets
export const getAllProjects = async (req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        units: {
          include: {
            productionItems: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des projets' });
  }
};

// GET /api/projects/:id - Obtenir un projet par ID
export const getProjectById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        units: {
          include: {
            productionItems: true,
          },
        },
      },
    });
    
    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    
    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération du projet' });
  }
};

// POST /api/projects - Créer un nouveau projet
export const createProject = async (req: Request, res: Response) => {
  try {
    const { name, clientName, expectedEndDate, plannedStartDate } = req.body as CreateProjectDto & { plannedStartDate?: string };

    if (!name || !clientName) {
      return res.status(400).json({ error: 'Le nom et le nom du client sont requis' });
    }

    const project = await prisma.project.create({
      data: {
        name,
        clientName,
        ...(plannedStartDate && { plannedStartDate: new Date(plannedStartDate) }),
        ...(expectedEndDate && { expectedEndDate: new Date(expectedEndDate) }),
      },
    });
    
    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Erreur lors de la création du projet' });
  }
};

// PUT /api/projects/:id - Mettre à jour un projet
export const updateProject = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, clientName, expectedEndDate, plannedStartDate } = req.body as {
      name?: string;
      clientName?: string;
      expectedEndDate?: string | null;
      plannedStartDate?: string | null;
    };

    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(clientName && { clientName }),
        ...(plannedStartDate !== undefined && {
          plannedStartDate: plannedStartDate ? new Date(plannedStartDate) : null,
        }),
        ...(expectedEndDate !== undefined && {
          expectedEndDate: expectedEndDate ? new Date(expectedEndDate) : null,
        }),
      },
    });
    
    res.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du projet' });
  }
};

// DELETE /api/projects/:id - Supprimer un projet
export const deleteProject = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    await prisma.project.delete({
      where: { id },
    });
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du projet' });
  }
};

// GET /api/projects/:id/report-excel - Générer un rapport Excel pour un projet complet
export const generateProjectReportExcelController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Récupérer les données du projet avec toutes les unités et items
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        units: {
          include: {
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
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }

    // Préparer les données pour l'Excel
    const reportData = {
      project: {
        name: project.name,
        clientName: project.clientName,
      },
      units: project.units.map(unit => ({
        unitIdentifier: unit.unitIdentifier,
        productionItems: unit.productionItems,
      })),
    };
    
    // Générer l'Excel
    const excelBuffer = await generateProjectReportExcel(reportData);
    
    // Définir les en-têtes HTTP pour le téléchargement de l'Excel
    const filename = `Rapport_Projet_${project.name}_${Date.now()}.xlsx`
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    res.send(excelBuffer);
  } catch (error) {
    console.error('Error generating project Excel report:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du rapport Excel du projet' });
  }
};

// GET /api/projects/:id/report - Générer un rapport PDF pour un projet complet
export const generateProjectReportPDFController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        units: {
          include: {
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
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }

    const reportData = {
      project: { name: project.name, clientName: project.clientName },
      units: project.units.map((unit) => ({
        unitIdentifier: unit.unitIdentifier,
        productionItems: unit.productionItems,
      })),
    };

    const pdfBuffer = await generateProjectReportPDF(reportData);

    const filename = `Rapport_Projet_${project.name}_${Date.now()}.pdf`
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9._-]/g, '');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating project PDF report:', error);
    res.status(500).json({ error: 'Erreur lors de la génération du rapport PDF du projet' });
  }
};

// POST /api/projects/:id/send-report-email - Envoyer le rapport par email
export const sendProjectReportByEmailController = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { recipientEmail, format = 'excel', subject, message } = req.body as {
      recipientEmail: string;
      format?: 'excel';
      subject?: string;
      message?: string;
    };

    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({ error: 'Adresse email invalide' });
    }

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        units: {
          include: {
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
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }

    const reportData = {
      project: { name: project.name, clientName: project.clientName },
      units: project.units.map((u) => ({
        unitIdentifier: u.unitIdentifier,
        productionItems: u.productionItems,
      })),
    };

    const buffer = await generateProjectReportExcel(reportData);
    const safeName = project.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
    const filename = `Rapport_Projet_${safeName}.xlsx`;

    await sendReportByEmail({
      to: recipientEmail,
      subject: subject?.trim() || `Rapport de production — ${project.name} (${project.clientName})`,
      projectName: project.name,
      clientName: project.clientName,
      bodyText: message?.trim() || `Rapport Excel du projet "${project.name}" pour le client ${project.clientName}.`,
      attachmentBuffer: buffer,
      attachmentFilename: filename,
      attachmentMimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    res.json({ success: true, message: `Rapport envoyé à ${recipientEmail}` });
  } catch (error) {
    console.error('Error sending project report email:', error);
    res.status(500).json({ error: "Erreur lors de l'envoi de l'email" });
  }
};
