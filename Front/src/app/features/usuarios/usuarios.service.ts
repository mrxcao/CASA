import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { Usuario, UsuarioAtualizacao, UsuarioCriacao } from './usuarios.model';

export interface FiltrosUsuario {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/usuarios`;

  listar(f: FiltrosUsuario): Observable<Paginado<Usuario>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    return this.http.get<Paginado<Usuario>>(this.base, { params });
  }

  buscar(id: string): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.base}/${id}`);
  }

  criar(dados: UsuarioCriacao): Observable<Usuario> {
    return this.http.post<Usuario>(this.base, dados);
  }

  atualizar(id: string, dados: UsuarioAtualizacao | { ativo: boolean }): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.base}/${id}`, dados);
  }
}
