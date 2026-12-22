import {
  atualizarCalendarioSchema,
  criarCalendarioSchema,
  listarCalendarioSchema,
} from './calendario.schemas.js';
import * as service from './calendario.service.js';

export async function listar(req, res) {
  res.json(await service.listar(listarCalendarioSchema.parse(req.query)));
}

export async function buscar(req, res) {
  res.json(await service.buscar(req.params.id));
}

export async function criar(req, res) {
  const dados = criarCalendarioSchema.parse(req.body);
  res.status(201).json(await service.criar(dados));
}

export async function atualizar(req, res) {
  const dados = atualizarCalendarioSchema.parse(req.body);
  res.json(await service.atualizar(req.params.id, dados));
}

export async function remover(req, res) {
  await service.remover(req.params.id);
  res.status(204).end();
}
