import { Router } from 'express';
import * as controller from './produto.controller.js';

const router = Router();

// Montado em /api/v1/produtos com autenticação (ver app.js).
// /garantias vem antes de /:id para não ser lido como id.
router.get('/garantias', controller.garantias);
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.desativar);

export default router;
