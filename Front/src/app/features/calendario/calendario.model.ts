// Formato que a API devolve para o calendário (ver openapi.json). Sem imagens.
// `tipo` é o id de um tipo de calendário (ver features/tipos-calendario).
export type TipoAgenda = string;
export type StatusAgenda = 'agendado' | 'realizado' | 'cancelado';

export const ROTULO_STATUS: Record<StatusAgenda, string> = {
  agendado: 'Agendado',
  realizado: 'Realizado',
  cancelado: 'Cancelado',
};

export interface Agenda {
  _id: string;
  tipo: TipoAgenda;
  entrada: string;
  saida?: string;
  prestador?: string;
  produto?: string;
  loja?: string;
  titulo?: string;
  descricao?: string;
  valorCentavos?: number;
  status: StatusAgenda;
}

// Corpo enviado. Refs vazias vão como null; o service só mantém as do vínculo do tipo.
// Na edição o tipo não vai: a API não aceita trocá-lo.
export interface AgendaEntrada {
  tipo?: TipoAgenda;
  entrada: string;
  saida?: string | null;
  prestador?: string | null;
  produto?: string | null;
  loja?: string | null;
  titulo?: string;
  descricao?: string;
  valorCentavos?: number | null;
  status?: StatusAgenda;
}
