// Formato que a API devolve para tipos de prestador (ver openapi.json).
export interface TipoPrestador {
  _id: string;
  nome: string;
  atendeNaCasa: boolean;
  descricao?: string;
  ativo: boolean;
}

// Corpo enviado para criar ou atualizar.
export interface TipoPrestadorEntrada {
  nome: string;
  atendeNaCasa: boolean;
  descricao?: string;
}
