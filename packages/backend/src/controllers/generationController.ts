import { Request, Response } from 'express';
import * as generationService from '../services/generationService.js';

export async function create(req: Request, res: Response): Promise<void> {
  const generation = await generationService.createGeneration(req.user!.sub, req.body);
  res.status(202).json({ generation });
}

export async function getStatus(req: Request, res: Response): Promise<void> {
  const status = await generationService.getGenerationStatus(req.user!.sub, req.params.id);
  res.json(status);
}

export async function getDownloadLink(req: Request, res: Response): Promise<void> {
  const format = req.params.format.toUpperCase();
  if (format !== 'PDF' && format !== 'DOCX') {
    res.status(400).json({ error: { message: 'Invalid format. Use pdf or docx' } });
    return;
  }
  const link = await generationService.createDownloadLink(req.user!.sub, req.params.id, format as 'PDF' | 'DOCX');
  res.json(link);
}
