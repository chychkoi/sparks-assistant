import { Request, Response } from 'express';
import { paginationSchema } from '@sparks/shared';
import * as historyService from '../services/historyService.js';

export async function listGenerations(req: Request, res: Response): Promise<void> {
  const params = paginationSchema.parse(req.query);
  const result = await historyService.listGenerations(req.user!.sub, params);
  res.json(result);
}

export async function getGeneration(req: Request, res: Response): Promise<void> {
  const generation = await historyService.getGeneration(req.user!.sub, req.params.id);
  res.json({ generation });
}
