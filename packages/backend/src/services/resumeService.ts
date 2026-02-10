import { resolve } from 'path';
import { mkdir, writeFile, unlink } from 'fs/promises';
import { v4 as uuid } from 'uuid';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';
import { parseResumeText, extractStructuredData } from './parserService.js';
import type { FileFormat } from '@sparks/shared';

export async function uploadResume(userId: string, file: Express.Multer.File) {
  const ext = file.originalname.split('.').pop()?.toLowerCase();
  const fileFormat: FileFormat = ext === 'pdf' ? 'PDF' : 'DOCX';
  const fileId = uuid();
  const fileName = `${fileId}.${ext}`;

  const dirPath = resolve(env.STORAGE_PATH, 'base-resumes', userId);
  await mkdir(dirPath, { recursive: true });
  const storagePath = resolve(dirPath, fileName);
  await writeFile(storagePath, file.buffer);

  // Parse text from file
  const rawText = await parseResumeText(file.buffer, fileFormat);
  let parsedContent = null;
  try {
    parsedContent = await extractStructuredData(rawText);
  } catch {
    // Parsing is best-effort; we still save the resume
  }

  // Check if user has any resumes to determine isActive
  const existingCount = await prisma.baseResume.count({ where: { userId } });
  const isActive = existingCount === 0;

  const resume = await prisma.baseResume.create({
    data: {
      userId,
      originalName: file.originalname,
      storagePath,
      fileFormat,
      fileSizeBytes: file.size,
      isActive,
      parsedContent: parsedContent ? JSON.parse(JSON.stringify(parsedContent)) : undefined,
      rawText,
    },
  });

  return resume;
}

export async function listResumes(userId: string) {
  return prisma.baseResume.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      originalName: true,
      fileFormat: true,
      fileSizeBytes: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function activateResume(userId: string, resumeId: string) {
  const resume = await prisma.baseResume.findFirst({ where: { id: resumeId, userId } });
  if (!resume) throw new NotFoundError('Resume not found');

  await prisma.$transaction([
    prisma.baseResume.updateMany({ where: { userId, isActive: true }, data: { isActive: false } }),
    prisma.baseResume.update({ where: { id: resumeId }, data: { isActive: true } }),
  ]);

  return prisma.baseResume.findUnique({ where: { id: resumeId } });
}

export async function deleteResume(userId: string, resumeId: string) {
  const resume = await prisma.baseResume.findFirst({ where: { id: resumeId, userId } });
  if (!resume) throw new NotFoundError('Resume not found');

  // Delete related generations first
  await prisma.generation.deleteMany({ where: { baseResumeId: resumeId } });

  try {
    await unlink(resume.storagePath);
  } catch {
    // File may already be deleted
  }

  await prisma.baseResume.delete({ where: { id: resumeId } });
}

export async function getResumeFile(userId: string, resumeId: string) {
  const resume = await prisma.baseResume.findFirst({ where: { id: resumeId, userId } });
  if (!resume) throw new NotFoundError('Resume not found');

  const mimeType = resume.fileFormat === 'PDF'
    ? 'application/pdf'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  return {
    filePath: resume.storagePath,
    originalName: resume.originalName,
    mimeType,
  };
}
