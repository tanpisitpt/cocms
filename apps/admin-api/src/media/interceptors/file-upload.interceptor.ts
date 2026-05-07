import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';

const ALLOWED_MIME_TYPES: Record<string, number> = {
  'image/jpeg': 50,
  'image/png': 50,
  'image/gif': 50,
  'image/webp': 50,
  'image/svg+xml': 50,
  'application/pdf': 10,
};

export const FileUploadInterceptor = FileInterceptor('file', {
  storage: diskStorage({
    destination: './uploads',
    filename: (_req, file, cb) => {
      const ext = extname(file.originalname);
      cb(null, `${randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      return cb(new BadRequestException(`Unsupported file type: ${file.mimetype}`), false);
    }
    const limitMb = ALLOWED_MIME_TYPES[file.mimetype];
    if (file.size && file.size > limitMb * 1024 * 1024) {
      return cb(new BadRequestException(`File exceeds ${limitMb}MB limit`), false);
    }
    cb(null, true);
  },
});
