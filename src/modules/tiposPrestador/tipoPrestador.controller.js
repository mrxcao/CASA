import { atualizarTipoPrestadorSchema, criarTipoPrestadorSchema } from './tipoPrestador.schemas.js';
import * as service from './tipoPrestador.service.js';

export async function listar(req, res) {
  res.json(await service.listar(req.query));
}

export async function buscar(req, res) {
  res.json(await service.buscar(req.params.id));
}

export async function criar(req, res) {
  const dados = criarTipoPrestadorSchema.parse(req.body);
  res.status(201).json(await service.criar(dados));
}

export async function atualizar(req, res) {
  const dados = atualizarTipoPrestadorSchema.parse(req.body);
  res.json(await service.atualizar(req.params.id, dados));
}

export async function desativar(req, res) {
  await service.desativar(req.params.id);
  res.status(204).end();
}
