import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { UserRole } from '@prisma/client';

import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import projectRoutes from './project.routes';
import unitRoutes from './unit.routes';
import productionItemRoutes from './productionItem.routes';
import materialRoutes from './material.routes';
import debitSheetRoutes from './debitSheet.routes';
import statsRoutes from './stats.routes';
import inventoryItemRoutes from './inventoryItem.routes';
import projectRequirementRoutes from './projectRequirement.routes';

const router = Router();

// Auth — public
router.use('/auth', authRoutes);

// User management — admin only (protected inside user.routes.ts)
router.use('/users', userRoutes);

// All other routes require authentication
router.use(authenticate);

// Routes accessibles par tous les rôles authentifiés
router.use('/production-items', productionItemRoutes);
router.use('/stats', statsRoutes);

// Routes accessibles par CHEF_PROJET et ADMIN
router.use('/projects', requireRole(UserRole.ADMIN, UserRole.CHEF_PROJET), projectRoutes);
router.use('/units', requireRole(UserRole.ADMIN, UserRole.CHEF_PROJET), unitRoutes);
router.use('/debit-sheets', requireRole(UserRole.ADMIN, UserRole.CHEF_PROJET), debitSheetRoutes);
router.use('/inventory-items', requireRole(UserRole.ADMIN, UserRole.CHEF_PROJET), inventoryItemRoutes);
router.use('/project-requirements', requireRole(UserRole.ADMIN, UserRole.CHEF_PROJET), projectRequirementRoutes);
router.use('/materials', requireRole(UserRole.ADMIN, UserRole.CHEF_PROJET), materialRoutes);

export default router;
