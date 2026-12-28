import { atualizarUsuarioSchema, criarUsuarioSchema } from './usuario.schemas.js';
import * as service from './usuario.service.js';

export async function listar(req, res) {
  res.json(await service.listar(req.query));
}

export async function buscar(req, res) {
  res.json(await service.buscar(req.params.id));
}

export async function criar(req, res) {
  const dados = criarUsuarioSchema.parse(req.body);
  res.status(201).json(await service.criar(dados));
}

export async function atualizar(req, res) {
  const dados = atualizarUsuarioSchema.parse(req.body);
  res.json(
    await service.atualizar(req.params.id, dados, {
      solicitante: req.usuario,
      jtiAtual: req.token.jti,
    }),
  );
}
