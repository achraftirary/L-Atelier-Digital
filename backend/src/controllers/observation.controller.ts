import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateObservationDto } from '../types';
import { validateObservationImages } from '../services/photoValidator.service';

export const getObservationsByProductionItem = async (req: Request, res: Response) => {
  try {
    const { itemId } = req.params;

    const observations = await prisma.observation.findMany({
      where: { productionItemId: itemId },
      orderBy: { createdAt: 'desc' },
    });

    res.json(observations);
  } catch (error) {
    console.error('Error fetching observations:', error);
    res.status(500).json({ error: 'Erreur lors de la recuperation des observations' });
  }
};

export const createObservation = async (req: Request, res: Response) => {
  try {
    const { itemId } = req.params;
    const { content, isInternal = false, imageUrls = [], unitId, type = 'GENERAL' }: CreateObservationDto = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Le contenu de l observation est requis' });
    }

    const observation = await prisma.observation.create({
      data: {
        content: content.trim(),
        isInternal: Boolean(isInternal),
        imageUrls: Array.isArray(imageUrls) ? imageUrls : [],
        productionItemId: itemId,
        unitId,
        type,
      },
    });

    res.status(201).json(observation);
  } catch (error) {
    console.error('Error creating observation:', error);
    res.status(500).json({ error: 'Erreur lors de la creation de l observation' });
  }
};

export const getObservationsByUnit = async (req: Request, res: Response) => {
  try {
    const { unitId } = req.params;

    const observations = await prisma.observation.findMany({
      where: { unitId },
      orderBy: { createdAt: 'desc' },
    });

    res.json(observations);
  } catch (error) {
    console.error('Error fetching unit observations:', error);
    res.status(500).json({ error: 'Erreur lors de la recuperation des preuves unite' });
  }
};

export const createUnitObservation = async (req: Request, res: Response) => {
  try {
    const { unitId } = req.params;
    const { content, isInternal = true, imageUrls = [], type = 'AFTER_WORK' }: CreateObservationDto = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Le contenu de l observation est requis' });
    }

    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      return res.status(400).json({ error: 'Au moins une photo est requise pour la preuve de pose' });
    }

    const validation = await validateObservationImages(imageUrls);
    if (validation.shouldReject) {
      return res.status(400).json({
        error: 'Photo non conforme au Smart Validator (qualite ou pertinence insuffisante).',
        details: validation.details,
      });
    }

    const observation = await prisma.observation.create({
      data: {
        content: content.trim(),
        isInternal: Boolean(isInternal),
        imageUrls,
        unitId,
        type,
      },
    });

    res.status(201).json(observation);
  } catch (error) {
    console.error('Error creating unit observation:', error);
    res.status(500).json({ error: 'Erreur lors de la creation de la preuve de pose' });
  }
};

export const deleteObservation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.observation.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting observation:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l observation' });
  }
};
