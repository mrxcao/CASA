import { atualizarProdutoSchema, criarProdutoSchema, garantiasSchema } from './produto.schemas.js';
import * as service from './produto.service.js';

export async function listar(req, res) {
  res.json(await service.listar(req.query));
}

export async function buscar(req, res) {
  res.json(await service.buscar(req.params.id));
}

export async function garantias(req, res) {
  const { ate, limit } = garantiasSchema.parse(req.query);
  res.json({ data: await service.garantiasVencendo({ ate, limit }) });
}

export async function criar(req, res) {
  const dados = criarProdutoSchema.parse(req.body);
  res.status(201).json(await service.criar(dados));
}

export async function atualizar(req, res) {
  const dados = atualizarProdutoSchema.parse(req.body);
  res.json(await service.atualizar(req.params.id, dados));
}

export async function desativar(req, res) {
  await service.desativar(req.params.id);
  res.status(204).end();
}
