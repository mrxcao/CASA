import { ImagemArquivo } from '../shared/imagens/imagens.model';
import { Contato, Endereco } from '../prestadores/prestadores.model';

// Formato que a API devolve para lojas (ver openapi.json).
export interface LojaDetalhe {
  _id: string;
  nome: string;
  online: boolean;
  cnpj?: string;
  contato?: Contato;
  endereco?: Endereco;
  observacoes?: string;
  ativo: boolean;
  imagens?: ImagemArquivo[];
}

// Corpo enviado. cnpj null remove o CNPJ na atualização.
export interface LojaEntrada {
  nome: string;
  online: boolean;
  cnpj?: string | null;
  contato?: Contato;
  endereco?: Endereco;
  observacoes?: string;
}
