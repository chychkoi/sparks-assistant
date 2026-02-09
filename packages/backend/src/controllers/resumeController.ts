import { Request, Response } from 'express';
import * as resumeService from '../services/resumeService.js';

export async function upload(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: { message: 'No file uploaded' } });
    return;
  }
  const resume = await resumeService.uploadResume(req.user!.sub, req.file);
  res.status(201).json({ resume });
}

export async function list(req: Request, res: Response): Promise<void> {
  const resumes = await resumeService.listResumes(req.user!.sub);
  res.json({ resumes });
}

export async function activate(req: Request, res: Response): Promise<void> {
  const resume = await resumeService.activateResume(req.user!.sub, req.params.id);
  res.json({ resume });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await resumeService.deleteResume(req.user!.sub, req.params.id);
  res.json({ message: 'Resume deleted' });
}

export async function download(req: Request, res: Response): Promise<void> {
  const { filePath, originalName, mimeType } = await resumeService.getResumeFile(req.user!.sub, req.params.id);
  res.setHeader('Content-Disposition', `attachment; filename="${originalName}"`);
  res.setHeader('Content-Type', mimeType);
  res.sendFile(filePath);
}
