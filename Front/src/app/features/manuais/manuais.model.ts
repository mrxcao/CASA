import { ImagemArquivo } from '../shared/imagens/imagens.model';
// Formato que a API devolve para manuais (ver openapi.json).
export type TipoItemManual = 'texto' | 'pdf' | 'imagem' | 'video' | 'link';

export interface ArquivoItem {
  chave: string;
  nomeOriginal: string;
  mime: string;
  tamanho: number;
}

export interface ItemManual {
  _id: string;
  tipo: TipoItemManual;
  texto?: string;
  url?: string;
  arquivo?: ArquivoItem;
}

export interface ManualDetalhe {
  _id: string;
  produto: string;
  titulo: string;
  conteudo: ItemManual[];
  imagens?: ImagemArquivo[];
}

export interface ManualEntrada {
  produto: string;
  titulo: string;
}
