import {
  atualizarManualSchema,
  criarManualSchema,
  itemJsonSchema,
  listarManuaisSchema,
  tipoArquivoSchema,
} from './manual.schemas.js';
import * as service from './manual.service.js';

export async function listar(req, res) {
  res.json(await service.listar(listarManuaisSchema.parse(req.query)));
}

export async function buscar(req, res) {
  res.json(await service.buscar(req.params.id));
}

export async function criar(req, res) {
  const dados = criarManualSchema.parse(req.body);
  res.status(201).json(await service.criar(dados));
}

export async function atualizar(req, res) {
  const dados = atualizarManualSchema.parse(req.body);
  res.json(await service.atualizar(req.params.id, dados));
}

export async function adicionarItemJson(req, res) {
  const item = itemJsonSchema.parse(req.body);
  res.status(201).json(await service.adicionarItem(req.params.id, item));
}

export async function adicionarItemArquivo(req, res) {
  const { tipo } = tipoArquivoSchema.parse(req.body);
  const meta = await service.adicionarArquivo(req.params.id, tipo, req.file);
  res.status(201).json(meta);
}

export async function removerItem(req, res) {
  await service.removerItem(req.params.id, req.params.itemId);
  res.status(204).end();
}

export async function remover(req, res) {
  await service.remover(req.params.id);
  res.status(204).end();
}
