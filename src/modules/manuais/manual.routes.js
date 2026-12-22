import { Router } from 'express';
import { uploadArquivo } from '../../middlewares/upload.js';
import { registrarRotasImagens } from '../arquivos/arquivo.imagens.js';
import * as controller from './manual.controller.js';
import { Manual } from './manual.model.js';

const router = Router();

// Montado em /api/v1/manuais com autenticação (ver app.js).
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.remover);

// Conteúdo: texto e link em JSON; pdf, imagem e vídeo por upload.
router.post('/:id/conteudo', controller.adicionarItemJson);
router.post('/:id/conteudo/arquivo', uploadArquivo, controller.adicionarItemArquivo);
router.delete('/:id/conteudo/:itemId', controller.removerItem);

registrarRotasImagens(router, Manual);

export default router;
