import { ImagemArquivo } from '../shared/imagens/imagens.model';

// Formato que a API devolve para tipos de calendário.
// O vínculo diz qual referência o lançamento exige.
export type Vinculo = 'prestador' | 'produto' | 'nenhum';

export const ROTULO_VINCULO: Record<Vinculo, string> = {
  prestador: 'Prestador',
  produto: 'Produto',
  nenhum: 'Nenhum',
};

export interface TipoCalendario {
  _id: string;
  nome: string;
  vinculo: Vinculo;
  descricao?: string;
  ativo: boolean;
  imagens?: ImagemArquivo[];
}

// Corpo enviado para criar. O vínculo não muda depois de criado.
export interface TipoCalendarioCriacao {
  nome: string;
  vinculo: Vinculo;
  descricao?: string;
}

export interface TipoCalendarioAtualizacao {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
}
