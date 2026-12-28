import { ImagemArquivo } from '../shared/imagens/imagens.model';
// Formato que a API devolve para especialidades (ver openapi.json).
export interface Especialidade {
  _id: string;
  nome: string;
  tipo: string;
  descricao?: string;
  ativo: boolean;
  imagens?: ImagemArquivo[];
}

// Criação. Na edição o tipo não muda, então o corpo do PATCH não leva tipo.
export interface EspecialidadeEntrada {
  nome: string;
  tipo: string;
  descricao?: string;
}
