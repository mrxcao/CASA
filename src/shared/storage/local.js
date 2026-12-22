import fs from 'node:fs';
import path from 'node:path';

// Chave gerada pela API: uuid + extensão. Nunca o nome original do arquivo.
const CHAVE_VALIDA = /^[a-f0-9-]{36}\.[a-z0-9]{2,5}$/;

// Driver local (disco). Para S3/R2 depois, basta outro driver com a mesma interface.
export function criarStorageLocal(diretorio) {
  const raiz = path.resolve(diretorio);
  const tmp = path.join(raiz, '.tmp');
  fs.mkdirSync(tmp, { recursive: true });

  function caminhoDe(chave) {
    if (!CHAVE_VALIDA.test(chave)) throw new Error('chave de arquivo inválida');
    return path.join(raiz, chave);
  }

  return {
    pastaTemporaria: tmp,

    // Move o arquivo temporário para o armazenamento definitivo.
    async salvar(caminhoTemporario, chave) {
      const destino = caminhoDe(chave);
      await fs.promises.rename(caminhoTemporario, destino);
    },

    // Devolve um stream de leitura, ou null se o arquivo não existir.
    ler(chave) {
      if (!CHAVE_VALIDA.test(chave)) return null;
      const caminho = caminhoDe(chave);
      if (!fs.existsSync(caminho)) return null;
      return fs.createReadStream(caminho);
    },

    async remover(chave) {
      await fs.promises.rm(caminhoDe(chave), { force: true });
    },
  };
}
