import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { LojaDetalhe, LojaEntrada } from './lojas.model';

export interface FiltrosLoja {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class LojasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/lojas`;

  listar(f: FiltrosLoja): Observable<Paginado<LojaDetalhe>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    return this.http.get<Paginado<LojaDetalhe>>(this.base, { params });
  }

  buscar(id: string): Observable<LojaDetalhe> {
    return this.http.get<LojaDetalhe>(`${this.base}/${id}`);
  }

  criar(dados: LojaEntrada): Observable<LojaDetalhe> {
    return this.http.post<LojaDetalhe>(this.base, dados);
  }

  atualizar(id: string, dados: LojaEntrada): Observable<LojaDetalhe> {
    return this.http.patch<LojaDetalhe>(`${this.base}/${id}`, dados);
  }

  // Volta um cadastro desativado para a lista de ativos.
  reativar(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/${id}`, { ativo: true });
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
