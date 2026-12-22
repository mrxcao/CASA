import { Router } from 'express';
import { registrarRotasImagens } from '../arquivos/arquivo.imagens.js';
import { TipoPrestador } from './tipoPrestador.model.js';
import * as controller from './tipoPrestador.controller.js';

const router = Router();

// Montado em /api/v1/tipos-prestador com autenticação (ver app.js).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.desativar);

registrarRotasImagens(router, TipoPrestador);

export default router;
