import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors.js';
import { storage } from '../shared/storage/index.js';

const MB = 1024 * 1024;
const LIMITE_MAIOR = Math.max(env.UPLOAD_MAX_MB, env.UPLOAD_VIDEO_MAX_MB) * MB;

// Recebe um arquivo (campo "arquivo") em pasta temporária. A validação do tipo
// pelo conteúdo e o limite por tipo ficam no service, depois deste middleware.
const multerArquivo = multer({
  storage: multer.diskStorage({
    destination: storage.pastaTemporaria,
    filename: (_req, _arquivo, cb) => cb(null, randomUUID()),
  }),
  limits: { fileSize: LIMITE_MAIOR, files: 1 },
}).single('arquivo');

export function uploadArquivo(req, res, next) {
  multerArquivo(req, res, (err) => {
    if (!err) {
      if (!req.file)
        return next(new AppError(400, 'ARQUIVO_AUSENTE', 'Envie o arquivo no campo "arquivo"'));
      return next();
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'ARQUIVO_GRANDE_DEMAIS', 'Arquivo acima do limite'));
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return next(
        new AppError(400, 'ARQUIVO_INVALIDO', 'Envie um único arquivo no campo "arquivo"'),
      );
    }
    return next(err);
  });
}
