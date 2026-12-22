import { Router } from 'express';
import { AppError } from '../../shared/errors.js';
import { baixar } from './arquivo.service.js';

const router = Router();

// Montado em /api/v1/arquivos com autenticação (ver app.js). Nada é servido sem token.
router.get('/:chave', (req, res) => {
  const arquivo = baixar(req.params.chave);
  if (!arquivo) throw new AppError(404, 'NOT_FOUND', 'Arquivo não encontrado');

  res.setHeader('Content-Type', arquivo.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  arquivo.stream.pipe(res);
});

export default router;
