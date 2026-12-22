import { Router } from 'express';
import { criarToken, listarTokens, revogarToken } from './token.controller.js';

const router = Router();

// Montado em /api/v1/tokens com autenticação e papel admin (ver app.js).
router.post('/', criarToken);
router.get('/', listarTokens);
router.delete('/:id', revogarToken);

export default router;
