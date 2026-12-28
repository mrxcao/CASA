import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { EmpresaDetalhe, EmpresaEntrada } from './empresas.model';

export interface FiltrosEmpresa {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class EmpresasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/empresas`;

  listar(f: FiltrosEmpresa): Observable<Paginado<EmpresaDetalhe>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    return this.http.get<Paginado<EmpresaDetalhe>>(this.base, { params });
  }

  buscar(id: string): Observable<EmpresaDetalhe> {
    return this.http.get<EmpresaDetalhe>(`${this.base}/${id}`);
  }

  criar(dados: EmpresaEntrada): Observable<EmpresaDetalhe> {
    return this.http.post<EmpresaDetalhe>(this.base, dados);
  }

  atualizar(id: string, dados: EmpresaEntrada): Observable<EmpresaDetalhe> {
    return this.http.patch<EmpresaDetalhe>(`${this.base}/${id}`, dados);
  }

  // Volta um cadastro desativado para a lista de ativos.
  reativar(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/${id}`, { ativo: true });
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
