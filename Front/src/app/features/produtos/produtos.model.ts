import { ImagemArquivo } from '../shared/imagens/imagens.model';
// Formato que a API devolve para produtos (ver openapi.json).
export interface ProdutoDetalhe {
  _id: string;
  nome: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  fabricante?: string;
  loja?: string;
  dataCompra?: string;
  valorCentavos?: number;
  garantiaAte?: string;
  comodo?: string;
  observacoes?: string;
  ativo: boolean;
  imagens?: ImagemArquivo[];
  notaFiscal?: ImagemArquivo;
}

// Corpo enviado. null remove o vínculo ou o valor na atualização.
export interface ProdutoEntrada {
  nome: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  fabricante?: string | null;
  loja?: string | null;
  dataCompra?: string | null;
  valorCentavos?: number | null;
  garantiaAte?: string | null;
  comodo?: string;
  observacoes?: string;
}
