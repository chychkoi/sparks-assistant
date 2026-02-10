import type { JobPost } from './job.js';
import type { BaseResume } from './resume.js';

export interface Generation {
  id: string;
  userId: string;
  baseResumeId: string;
  jobPostId: string;
  status: GenerationStatus;
  generatedPdfPath: string | null;
  generatedDocxPath: string | null;
  generatedFileName: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  modelUsed: string | null;
  validationResult: ValidationResult | null;
  validationPassed: boolean | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  jobPost?: JobPost;
  baseResume?: BaseResume;
}

export type GenerationStatus = 'QUEUED' | 'PROCESSING' | 'VALIDATING' | 'COMPLETED' | 'FAILED';

export interface GenerationRequest {
  jobTitle: string;
  company: string;
  jobDescription: string;
  jobUrl?: string;
  source: 'INDEED' | 'GLASSDOOR' | 'WELLFOUND' | 'MANUAL';
}

export interface GenerationStatusResponse {
  id: string;
  status: GenerationStatus;
  generatedFileName: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface DownloadResponse {
  downloadUrl: string;
  fileName: string;
  expiresAt: string;
}

export interface ValidationResult {
  placeholderScan: { passed: boolean; issues: string[] };
  consistencyCheck: { passed: boolean; issues: string[] };
  atsFormatCheck: { passed: boolean; issues: string[] };
}
