import { Router } from 'express';
import { registrarRotasImagens } from '../arquivos/arquivo.imagens.js';
import { Empresa } from './empresa.model.js';
import * as controller from './empresa.controller.js';

const router = Router();

// Montado em /api/v1/empresas com autenticação (ver app.js).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.desativar);

registrarRotasImagens(router, Empresa);

export default router;
