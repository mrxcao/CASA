import { Router } from 'express';
import * as controller from './calendario.controller.js';

const router = Router();

// Montado em /api/v1/calendario com autenticação (ver app.js).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.remover);

export default router;
