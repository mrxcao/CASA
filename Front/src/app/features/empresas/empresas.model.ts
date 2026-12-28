import { ImagemArquivo } from '../shared/imagens/imagens.model';
import { Contato, Endereco } from '../prestadores/prestadores.model';

// Formato que a API devolve para empresas (ver openapi.json).
export type PapelEmpresa = 'prestadora' | 'fabricante' | 'assistencia';

export const ROTULO_PAPEL: Record<PapelEmpresa, string> = {
  prestadora: 'Prestadora de serviço',
  fabricante: 'Fabricante',
  assistencia: 'Assistência técnica',
};

export interface EmpresaDetalhe {
  _id: string;
  nome: string;
  razaoSocial?: string;
  cnpj?: string;
  papeis?: PapelEmpresa[];
  contato?: Contato;
  endereco?: Endereco;
  observacoes?: string;
  ativo: boolean;
  imagens?: ImagemArquivo[];
}

// Corpo enviado. cnpj null remove o CNPJ na atualização.
export interface EmpresaEntrada {
  nome: string;
  razaoSocial?: string;
  cnpj?: string | null;
  papeis?: PapelEmpresa[];
  contato?: Contato;
  endereco?: Endereco;
  observacoes?: string;
}
