import { randomBytes, createHash } from 'crypto';
import { REFRESH_TOKEN_BYTES } from '@sparks/shared';

export function generateRefreshToken(): string {
  return randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generateDownloadToken(): string {
  return randomBytes(32).toString('hex');
}
