import { ImagemArquivo } from '../shared/imagens/imagens.model';
// Formatos que a API devolve (ver openapi.json). Ids chegam como texto.
export type TipoTelefone = 'celular' | 'fixo' | 'whatsapp' | 'comercial';

export interface Telefone {
  tipo: TipoTelefone;
  numero: string;
}

export interface Contato {
  telefones?: Telefone[];
  email?: string;
  site?: string;
  instagram?: string;
}

export interface Endereco {
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
}

export interface RegistroProfissional {
  conselho?: string;
  numero?: string;
  uf?: string;
}

export interface Prestador {
  _id: string;
  nome: string;
  tipos: string[];
  empresa?: string;
  registroProfissional?: RegistroProfissional;
  contato?: Contato;
  endereco?: Endereco;
  especialidades?: string[];
  nota?: number;
  observacoes?: string;
  ativo: boolean;
  imagens?: ImagemArquivo[];
}

export interface TipoPrestador {
  _id: string;
  nome: string;
}

export interface Empresa {
  _id: string;
  nome: string;
}

export interface Paginado<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

// Corpo enviado para criar ou atualizar. null em empresa e nota remove o vínculo (a API aceita).
export type PrestadorEntrada = Partial<Omit<Prestador, '_id' | 'ativo' | 'empresa' | 'nota'>> & {
  empresa?: string | null;
  nota?: number | null;
};
