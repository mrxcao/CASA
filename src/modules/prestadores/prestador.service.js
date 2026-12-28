import mongoose from 'mongoose';
import { AppError } from '../../shared/errors.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { Empresa } from '../empresas/empresa.model.js';
import { Especialidade } from '../especialidades/especialidade.model.js';
import { TipoPrestador } from '../tiposPrestador/tipoPrestador.model.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { idZod } from '../../shared/schemas/identificador.js';
import { Prestador } from './prestador.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Prestador não encontrado');
}

function mesmosIds(a, b) {
  const texto = (lista) => [...lista].map(String).sort().join(',');
  return texto(a) === texto(b);
}

// atual é o prestador salvo (undefined na criação). Confere só o que mudou.
async function validarVinculos(dados, atual) {
  if (dados.tipos) await garantirReferencias(TipoPrestador, dados.tipos, 'tipos');
  if (dados.empresa) await garantirReferencias(Empresa, [dados.empresa], 'empresa');

  const tipos = dados.tipos ?? atual?.tipos ?? [];
  const especialidades = dados.especialidades ?? atual?.especialidades ?? [];
  if (especialidades.length === 0) return;

  const mudouTipos = dados.tipos !== undefined && !mesmosIds(dados.tipos, atual?.tipos ?? []);
  const mudouEspecialidades =
    dados.especialidades !== undefined &&
    !mesmosIds(dados.especialidades, atual?.especialidades ?? []);
  if (atual && !mudouTipos && !mudouEspecialidades) return;

  const ids = [...new Set(especialidades.map(String))];
  const encontradas = await Especialidade.find({
    _id: mongoose.trusted({ $in: ids }),
    ativo: true,
  }).lean();
  const todasValidas =
    encontradas.length === ids.length &&
    encontradas.every((e) => tipos.some((t) => String(t) === String(e.tipo)));
  if (!todasValidas) {
    throw new AppError(
      400,
      'ESPECIALIDADE_INVALIDA',
      'Especialidade inexistente, inativa ou que não pertence aos tipos do prestador',
    );
  }
}

// Além da paginação padrão, aceita ?empresa=<id> para listar as pessoas de uma empresa.
export async function listar(query) {
  const { empresa, ...resto } = query;
  const { page, limit, q, ativo } = listaSchema.parse(resto);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  if (empresa !== undefined) filtro.empresa = idZod.parse(empresa);
  return listarPaginado(Prestador, filtro, { page, limit });
}

export async function buscar(id) {
  const prestador = await Prestador.findById(id).lean();
  if (!prestador) throw naoEncontrado();
  return prestador;
}

export async function criar(dados) {
  await validarVinculos(dados, undefined);
  const prestador = aplicarAlteracoes(new Prestador(), dados);
  await prestador.save();
  return prestador.toObject();
}

export async function atualizar(id, dados) {
  const prestador = await Prestador.findById(id);
  if (!prestador) throw naoEncontrado();
  await validarVinculos(dados, prestador);
  aplicarAlteracoes(prestador, dados);
  await prestador.save();
  return prestador.toObject();
}

export async function desativar(id) {
  const prestador = await Prestador.findByIdAndUpdate(id, { ativo: false });
  if (!prestador) throw naoEncontrado();
}
