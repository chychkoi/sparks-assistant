import { Request, Response } from 'express';
import * as adminService from '../services/adminService.js';

export async function listUsers(req: Request, res: Response): Promise<void> {
  const status = req.query.status as string | undefined;
  const users = await adminService.listUsers(status);
  res.json({ users });
}

export async function getUser(req: Request, res: Response): Promise<void> {
  const user = await adminService.getUser(req.params.id);
  res.json({ user });
}

export async function updateUserStatus(req: Request, res: Response): Promise<void> {
  const user = await adminService.updateUserStatus(req.params.id, req.body.status, req.user!.sub);
  res.json({ user });
}

export async function getAnalytics(req: Request, res: Response): Promise<void> {
  const { startDate, endDate } = req.query;
  const analytics = await adminService.getAnalytics(startDate as string, endDate as string);
  res.json({ analytics });
}
