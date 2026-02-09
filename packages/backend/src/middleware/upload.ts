import multer from 'multer';
import { MAX_FILE_SIZE, ALLOWED_FILE_TYPES } from '@sparks/shared';
import { BadRequestError } from '../utils/errors.js';

const storage = multer.memoryStorage();

export const uploadResume = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_FILE_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestError('Only PDF and DOCX files are allowed'));
    }
  },
}).single('resume');
