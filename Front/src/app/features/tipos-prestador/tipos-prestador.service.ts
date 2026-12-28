import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { TipoPrestador, TipoPrestadorEntrada } from './tipos-prestador.model';

export interface FiltrosTipoPrestador {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class TiposPrestadorService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/tipos-prestador`;

  listar(f: FiltrosTipoPrestador): Observable<Paginado<TipoPrestador>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    return this.http.get<Paginado<TipoPrestador>>(this.base, { params });
  }

  buscar(id: string): Observable<TipoPrestador> {
    return this.http.get<TipoPrestador>(`${this.base}/${id}`);
  }

  criar(dados: TipoPrestadorEntrada): Observable<TipoPrestador> {
    return this.http.post<TipoPrestador>(this.base, dados);
  }

  atualizar(id: string, dados: TipoPrestadorEntrada): Observable<TipoPrestador> {
    return this.http.patch<TipoPrestador>(`${this.base}/${id}`, dados);
  }

  // Volta um cadastro desativado para a lista de ativos.
  reativar(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/${id}`, { ativo: true });
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
