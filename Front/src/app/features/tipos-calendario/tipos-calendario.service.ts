import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import {
  TipoCalendario,
  TipoCalendarioAtualizacao,
  TipoCalendarioCriacao,
} from './tipos-calendario.model';

export interface FiltrosTipoCalendario {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class TiposCalendarioService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/tipos-calendario`;

  listar(f: FiltrosTipoCalendario): Observable<Paginado<TipoCalendario>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    return this.http.get<Paginado<TipoCalendario>>(this.base, { params });
  }

  buscar(id: string): Observable<TipoCalendario> {
    return this.http.get<TipoCalendario>(`${this.base}/${id}`);
  }

  criar(dados: TipoCalendarioCriacao): Observable<TipoCalendario> {
    return this.http.post<TipoCalendario>(this.base, dados);
  }

  atualizar(id: string, dados: TipoCalendarioAtualizacao): Observable<TipoCalendario> {
    return this.http.patch<TipoCalendario>(`${this.base}/${id}`, dados);
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  reativar(id: string): Observable<TipoCalendario> {
    return this.atualizar(id, { ativo: true });
  }
}
