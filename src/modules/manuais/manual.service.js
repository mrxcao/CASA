import { AppError } from '../../shared/errors.js';
import { COLACAO_PT } from '../../utils/listagem.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { storage } from '../../shared/storage/index.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { anexarArquivo, removerChaves } from '../arquivos/arquivo.service.js';
import { Produto } from '../produtos/produto.model.js';
import { Manual } from './manual.model.js';

function naoEncontrado(mensagem = 'Manual não encontrado') {
  return new AppError(404, 'NOT_FOUND', mensagem);
}

export async function listar({ page, limit, produto }) {
  const filtro = produto ? { produto } : {};
  const [data, total] = await Promise.all([
    Manual.find(filtro)
      .sort({ titulo: 1 })
      .collation(COLACAO_PT)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Manual.countDocuments(filtro),
  ]);
  return { data, page, limit, total };
}

export async function buscar(id) {
  const manual = await Manual.findById(id).lean();
  if (!manual) throw naoEncontrado();
  return manual;
}

export async function criar(dados) {
  await garantirReferencias(Produto, [dados.produto], 'produto');
  const manual = aplicarAlteracoes(new Manual(), dados);
  await manual.save();
  return manual.toObject();
}

export async function atualizar(id, dados) {
  if (dados.produto) await garantirReferencias(Produto, [dados.produto], 'produto');
  const manual = await Manual.findById(id);
  if (!manual) throw naoEncontrado();
  aplicarAlteracoes(manual, dados);
  await manual.save();
  return manual.toObject();
}

export async function adicionarItem(id, item) {
  const manual = await Manual.findById(id);
  if (!manual) throw naoEncontrado();
  manual.conteudo.push(item);
  await manual.save();
  return manual.toObject();
}

// Item com arquivo: o tipo declarado (pdf, imagem ou video) é conferido pelo conteúdo.
export function adicionarArquivo(id, tipo, temporario) {
  return anexarArquivo({
    Model: Manual,
    id,
    temporario,
    grupos: [tipo],
    aplicar(doc, meta) {
      doc.conteudo.push({ tipo, arquivo: meta });
    },
  });
}

export async function removerItem(id, itemId) {
  const manual = await Manual.findById(id);
  if (!manual) throw naoEncontrado();

  const item = manual.conteudo.id(itemId);
  if (!item) throw naoEncontrado('Item não encontrado');

  const chave = item.arquivo?.chave;
  item.deleteOne();
  await manual.save();
  if (chave) await storage.remover(chave);
}

// Exclusão física (ver CLAUDE.md): apaga o manual, o conteúdo e todos os arquivos.
export async function remover(id) {
  const manual = await Manual.findById(id);
  if (!manual) throw naoEncontrado();

  const chaves = [
    ...manual.imagens.map((i) => i.chave),
    ...manual.conteudo.map((c) => c.arquivo?.chave).filter(Boolean),
  ];
  await manual.deleteOne();
  await removerChaves(chaves);
}
