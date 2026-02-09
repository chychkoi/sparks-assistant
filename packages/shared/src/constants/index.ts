export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_FILE_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
export const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

export const ACCESS_TOKEN_EXPIRY = '15m';
export const REFRESH_TOKEN_EXPIRY_DAYS = 7;
export const REFRESH_TOKEN_BYTES = 64;

export const DOWNLOAD_TOKEN_EXPIRY_HOURS = 24;

export const GENERATION_POLL_INTERVAL = 3000; // 3 seconds

export const FILENAME_MAX_LENGTH = 100;

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
};

export const RATE_LIMITS = {
  auth: { windowMs: 15 * 60 * 1000, max: 20 },
  generation: { windowMs: 60 * 60 * 1000, max: 10 },
  upload: { windowMs: 60 * 60 * 1000, max: 20 },
  general: { windowMs: 15 * 60 * 1000, max: 100 },
};
