import { Router } from 'express';
import { registrarRotasImagens } from '../arquivos/arquivo.imagens.js';
import { Produto } from './produto.model.js';
import * as controller from './produto.controller.js';
import { uploadArquivo } from '../../middlewares/upload.js';
import { anexarNotaFiscal, removerNotaFiscal } from './produto.service.js';

const router = Router();

// Montado em /api/v1/produtos com autenticação (ver app.js).
// /garantias vem antes de /:id para não ser lido como id.
router.get('/garantias', controller.garantias);
router.get('/', controller.listar);
router.get('/:id', controller.buscar);
router.post('/', controller.criar);
router.patch('/:id', controller.atualizar);
router.delete('/:id', controller.desativar);

registrarRotasImagens(router, Produto);

router.post('/:id/nota-fiscal', uploadArquivo, async (req, res) => {
  const meta = await anexarNotaFiscal(req.params.id, req.file);
  res.status(201).json(meta);
});
router.delete('/:id/nota-fiscal', async (req, res) => {
  await removerNotaFiscal(req.params.id);
  res.status(204).end();
});

export default router;
