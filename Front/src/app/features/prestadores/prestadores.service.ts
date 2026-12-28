import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Empresa, Paginado, Prestador, PrestadorEntrada, TipoPrestador } from './prestadores.model';

export interface FiltrosPrestador {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
  empresa?: string;
}

@Injectable({ providedIn: 'root' })
export class PrestadoresService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/prestadores`;

  listar(f: FiltrosPrestador): Observable<Paginado<Prestador>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    if (f.empresa) params = params.set('empresa', f.empresa);
    return this.http.get<Paginado<Prestador>>(this.base, { params });
  }

  buscar(id: string): Observable<Prestador> {
    return this.http.get<Prestador>(`${this.base}/${id}`);
  }

  criar(dados: PrestadorEntrada): Observable<Prestador> {
    return this.http.post<Prestador>(this.base, dados);
  }

  atualizar(id: string, dados: PrestadorEntrada): Observable<Prestador> {
    return this.http.patch<Prestador>(`${this.base}/${id}`, dados);
  }

  // Volta um cadastro desativado para a lista de ativos.
  reativar(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/${id}`, { ativo: true });
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // Listas de apoio para os seletores do formulário.
  tipos(): Observable<Paginado<TipoPrestador>> {
    return this.http.get<Paginado<TipoPrestador>>(`${API_BASE}/api/v1/tipos-prestador`, {
      params: new HttpParams().set('limit', 100).set('ativo', 'true'),
    });
  }

  empresas(): Observable<Paginado<Empresa>> {
    return this.http.get<Paginado<Empresa>>(`${API_BASE}/api/v1/empresas`, {
      params: new HttpParams().set('limit', 100).set('ativo', 'true'),
    });
  }
}
