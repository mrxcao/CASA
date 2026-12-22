import mongoose from 'mongoose';
import { AppError } from '../../shared/errors.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { Empresa } from '../empresas/empresa.model.js';
import { Loja } from '../lojas/loja.model.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { Produto } from './produto.model.js';
import { anexarArquivo } from '../arquivos/arquivo.service.js';
import { storage } from '../../shared/storage/index.js';

const DIAS_PADRAO_GARANTIA = 30;

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Produto não encontrado');
}

async function validarVinculos(dados) {
  if (dados.fabricante) await garantirReferencias(Empresa, [dados.fabricante], 'fabricante');
  if (dados.loja) await garantirReferencias(Loja, [dados.loja], 'loja');
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(Produto, filtro, { page, limit });
}

export async function buscar(id) {
  const produto = await Produto.findById(id).lean();
  if (!produto) throw naoEncontrado();
  return produto;
}

export async function criar(dados) {
  await validarVinculos(dados);
  const produto = aplicarAlteracoes(new Produto(), dados);
  await produto.save();
  return produto.toObject();
}

export async function atualizar(id, dados) {
  await validarVinculos(dados);
  const produto = await Produto.findById(id);
  if (!produto) throw naoEncontrado();
  aplicarAlteracoes(produto, dados);
  await produto.save();
  return produto.toObject();
}

export async function desativar(id) {
  const produto = await Produto.findByIdAndUpdate(id, { ativo: false });
  if (!produto) throw naoEncontrado();
}

// Garantias que ainda estão válidas e vencem até a data limite. Ordenadas pelo vencimento.
export async function garantiasVencendo({ ate, limit }) {
  const agora = new Date();
  const limite = ate ?? new Date(agora.getTime() + DIAS_PADRAO_GARANTIA * 24 * 60 * 60 * 1000);

  return Produto.find({ ativo: true, garantiaAte: mongoose.trusted({ $gte: agora, $lte: limite }) })
    .sort({ garantiaAte: 1 })
    .limit(limit)
    .lean();
}

// Nota fiscal: um arquivo só (pdf ou imagem). Uma nova substitui a anterior.
export async function anexarNotaFiscal(id, temporario) {
  const anterior = (await Produto.findById(id).lean())?.notaFiscal?.chave;
  const meta = await anexarArquivo({
    Model: Produto,
    id,
    temporario,
    grupos: ['imagem', 'pdf'],
    aplicar(doc, arquivo) {
      doc.notaFiscal = arquivo;
    },
  });
  if (anterior) await storage.remover(anterior);
  return meta;
}

export async function removerNotaFiscal(id) {
  const produto = await Produto.findById(id);
  if (!produto) throw naoEncontrado();
  const chave = produto.notaFiscal?.chave;
  if (!chave) throw new AppError(404, 'NOT_FOUND', 'Produto sem nota fiscal');

  produto.set('notaFiscal', undefined);
  await produto.save();
  await storage.remover(chave);
}
