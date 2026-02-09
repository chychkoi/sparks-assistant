import { prisma } from '../config/database.js';
import { NotFoundError, BadRequestError } from '../utils/errors.js';
import { generateDownloadToken } from '../utils/crypto.js';
import { DOWNLOAD_TOKEN_EXPIRY_HOURS } from '@sparks/shared';
import { processGeneration } from '../jobs/generationWorker.js';
import type { GenerationRequest, GenerationStatusResponse, DownloadResponse, FileFormat } from '@sparks/shared';

export async function createGeneration(userId: string, data: GenerationRequest) {
  // Check user has an active resume
  const activeResume = await prisma.baseResume.findFirst({
    where: { userId, isActive: true },
  });
  if (!activeResume) {
    throw new BadRequestError('No active resume found. Please upload and activate a resume first.');
  }

  // Create job post
  const jobPost = await prisma.jobPost.create({
    data: {
      title: data.jobTitle,
      company: data.company,
      description: data.jobDescription,
      url: data.jobUrl || null,
      source: data.source,
    },
  });

  // Create generation record
  const generation = await prisma.generation.create({
    data: {
      userId,
      baseResumeId: activeResume.id,
      jobPostId: jobPost.id,
      status: 'QUEUED',
    },
  });

  // Dispatch async processing
  processGeneration(generation.id).catch(() => {
    // Error handling is inside the worker
  });

  return {
    id: generation.id,
    status: generation.status,
    createdAt: generation.createdAt.toISOString(),
  };
}

export async function getGenerationStatus(userId: string, generationId: string): Promise<GenerationStatusResponse> {
  const generation = await prisma.generation.findFirst({
    where: { id: generationId, userId },
  });
  if (!generation) throw new NotFoundError('Generation not found');

  return {
    id: generation.id,
    status: generation.status,
    generatedFileName: generation.generatedFileName,
    errorMessage: generation.errorMessage,
    createdAt: generation.createdAt.toISOString(),
    completedAt: generation.completedAt?.toISOString() ?? null,
  };
}

export async function createDownloadLink(
  userId: string,
  generationId: string,
  format: FileFormat,
): Promise<DownloadResponse> {
  const generation = await prisma.generation.findFirst({
    where: { id: generationId, userId, status: 'COMPLETED' },
  });
  if (!generation) throw new NotFoundError('Completed generation not found');

  const filePath = format === 'PDF' ? generation.generatedPdfPath : generation.generatedDocxPath;
  if (!filePath) throw new NotFoundError(`${format} file not available`);

  const token = generateDownloadToken();
  const expiresAt = new Date(Date.now() + DOWNLOAD_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  await prisma.download.create({
    data: {
      generationId,
      fileFormat: format,
      downloadToken: token,
      expiresAt,
    },
  });

  const ext = format.toLowerCase();
  const fileName = `${generation.generatedFileName || 'Resume'}.${ext}`;

  return {
    downloadUrl: `/api/downloads/${token}`,
    fileName,
    expiresAt: expiresAt.toISOString(),
  };
}
