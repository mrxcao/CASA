// Formato que a API devolve para usuários (sem senha).
export type Papel = 'admin' | 'membro';

export interface Usuario {
  _id: string;
  nome: string;
  email: string;
  papel: Papel;
  ativo: boolean;
}

// Corpo enviado na criação. A senha é obrigatória.
export interface UsuarioCriacao {
  nome: string;
  email: string;
  senha: string;
  papel: Papel;
}

// Corpo enviado na edição. A senha só vai quando foi digitada.
export interface UsuarioAtualizacao {
  nome: string;
  email: string;
  papel: Papel;
  senha?: string;
}
