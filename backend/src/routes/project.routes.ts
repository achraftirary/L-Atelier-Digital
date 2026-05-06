import { Router } from 'express';
import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  generateProjectReportExcelController,
  generateProjectReportPDFController,
  sendProjectReportByEmailController,
} from '../controllers/project.controller';

const router = Router();

// Routes pour les projets
router.get('/', getAllProjects);
router.get('/:id', getProjectById);
router.post('/', createProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

// Route pour générer le rapport PDF d'un projet
router.get('/:id/report', generateProjectReportPDFController);

// Route pour générer le rapport Excel d'un projet
router.get('/:id/report-excel', generateProjectReportExcelController);

// Route pour envoyer le rapport par email
router.post('/:id/send-report-email', sendProjectReportByEmailController);

export default router;
