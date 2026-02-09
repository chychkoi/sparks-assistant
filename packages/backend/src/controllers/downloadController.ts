import { Request, Response } from 'express';
import * as downloadService from '../services/downloadService.js';

export async function downloadFile(req: Request, res: Response): Promise<void> {
  const { filePath, fileName, mimeType } = await downloadService.getDownloadFile(req.params.token);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Content-Type', mimeType);
  res.sendFile(filePath);
}
