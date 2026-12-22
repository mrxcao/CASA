import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileTypeFromFile } from 'file-type';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors.js';
import { storage } from '../../shared/storage/index.js';

const MB = 1024 * 1024;

// Grupos de tipos aceitos, conferidos pelo conteúdo real (file-type), não pela extensão.
export const GRUPOS = {
  imagem: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  pdf: ['application/pdf'],
  video: ['video/mp4', 'video/webm'],
};

const EXTENSAO_PARA_MIME = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

async function descartarTemporario(temporario) {
  await fs.promises.rm(temporario.path, { force: true });
}

// Confere tipo e tamanho, aplica a mudança no documento e só então grava o binário.
// Se algo falhar antes de gravar, nada fica no disco nem no banco.
export async function anexarArquivo({ Model, id, temporario, grupos, aplicar }) {
  try {
    const detectado = await fileTypeFromFile(temporario.path);
    const aceitos = grupos.flatMap((g) => GRUPOS[g]);
    if (!detectado || !aceitos.includes(detectado.mime)) {
      throw new AppError(
        415,
        'TIPO_NAO_ACEITO',
        `Tipo de arquivo não aceito. Aceitos: ${grupos.join(', ')}`,
      );
    }

    const limiteMb = detectado.mime.startsWith('video/')
      ? env.UPLOAD_VIDEO_MAX_MB
      : env.UPLOAD_MAX_MB;
    if (temporario.size > limiteMb * MB) {
      throw new AppError(413, 'ARQUIVO_GRANDE_DEMAIS', `Arquivo acima de ${limiteMb} MB`);
    }

    const doc = await Model.findById(id);
    if (!doc) throw new AppError(404, 'NOT_FOUND', 'Registro não encontrado');

    const chave = `${randomUUID()}.${detectado.ext}`;
    const meta = {
      chave,
      nomeOriginal: temporario.originalname,
      mime: detectado.mime,
      tamanho: temporario.size,
      enviadoEm: new Date(),
    };

    aplicar(doc, meta);
    await storage.salvar(temporario.path, chave);

    try {
      await doc.save();
    } catch (err) {
      await storage.remover(chave);
      throw err;
    }
    return meta;
  } catch (err) {
    await descartarTemporario(temporario);
    throw err;
  }
}

export function anexarImagem(Model, id, temporario) {
  return anexarArquivo({
    Model,
    id,
    temporario,
    grupos: ['imagem'],
    aplicar(doc, meta) {
      if (doc.imagens.length >= 10) {
        throw new AppError(400, 'LIMITE_IMAGENS', 'No máximo 10 imagens por registro');
      }
      doc.imagens.push(meta);
    },
  });
}

export async function removerImagem(Model, id, chave) {
  const doc = await Model.findById(id);
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Registro não encontrado');

  const indice = doc.imagens.findIndex((i) => i.chave === chave);
  if (indice < 0) throw new AppError(404, 'NOT_FOUND', 'Imagem não encontrada');

  doc.imagens.splice(indice, 1);
  await doc.save();
  await storage.remover(chave);
}

// Usado em exclusões físicas: apaga o binário de cada chave.
export async function removerChaves(chaves) {
  await Promise.all(chaves.map((chave) => storage.remover(chave)));
}

// Devolve o stream do arquivo com o mime deduzido da extensão gerada pela API.
export function baixar(chave) {
  const stream = storage.ler(chave);
  if (!stream) return null;
  const extensao = chave.split('.').pop();
  return { stream, mime: EXTENSAO_PARA_MIME[extensao] ?? 'application/octet-stream' };
}
