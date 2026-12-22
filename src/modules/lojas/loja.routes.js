import { Router } from 'express';
import { registrarRotasImagens } from '../arquivos/arquivo.imagens.js';
import { Loja } from './loja.model.js';
import * as controller from './loja.controller.js';

const router = Router();

// Montado em /api/v1/lojas com autenticação (ver app.js).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.desativar);

registrarRotasImagens(router, Loja);

export default router;
