import { Router } from 'express';
import * as controller from './usuario.controller.js';

const router = Router();

// Montado em /api/v1/usuarios com autenticação e papel admin (ver app.js).
// Sem DELETE: usuário não é apagado, só desativado (ativo: false).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);

export default router;
