// Metadados de uma imagem, como a API devolve em `imagens` (o binário fica no disco da API).
export interface ImagemArquivo {
  chave: string;
  nomeOriginal: string;
  mime: string;
  tamanho: number;
}

// Limite do backend: 10 imagens por registro.
export const LIMITE_IMAGENS = 10;
