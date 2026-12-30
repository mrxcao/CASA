import { Router } from 'express';
import { registrarRotasImagens } from '../arquivos/arquivo.imagens.js';
import { TipoCalendario } from './tipoCalendario.model.js';
import * as controller from './tipoCalendario.controller.js';

const router = Router();

// Montado em /api/v1/tipos-calendario com autenticação (ver app.js).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.desativar);

registrarRotasImagens(router, TipoCalendario);

export default router;
