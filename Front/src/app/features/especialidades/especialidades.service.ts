import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { Especialidade, EspecialidadeEntrada } from './especialidades.model';

export interface FiltrosEspecialidade {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
  tipo?: string;
}

@Injectable({ providedIn: 'root' })
export class EspecialidadesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/especialidades`;

  listar(f: FiltrosEspecialidade): Observable<Paginado<Especialidade>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    if (f.tipo) params = params.set('tipo', f.tipo);
    return this.http.get<Paginado<Especialidade>>(this.base, { params });
  }

  buscar(id: string): Observable<Especialidade> {
    return this.http.get<Especialidade>(`${this.base}/${id}`);
  }

  criar(dados: EspecialidadeEntrada): Observable<Especialidade> {
    return this.http.post<Especialidade>(this.base, dados);
  }

  atualizar(id: string, dados: Omit<EspecialidadeEntrada, 'tipo'>): Observable<Especialidade> {
    return this.http.patch<Especialidade>(`${this.base}/${id}`, dados);
  }

  // Volta um cadastro desativado para a lista de ativos.
  reativar(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/${id}`, { ativo: true });
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
