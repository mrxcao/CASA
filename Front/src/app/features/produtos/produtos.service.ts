import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from '../../core/api.config';
import { Paginado } from '../prestadores/prestadores.model';
import { ProdutoDetalhe, ProdutoEntrada } from './produtos.model';

export interface FiltrosProduto {
  page: number;
  limit: number;
  q: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProdutosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/api/v1/produtos`;

  listar(f: FiltrosProduto): Observable<Paginado<ProdutoDetalhe>> {
    let params = new HttpParams()
      .set('page', f.page)
      .set('limit', f.limit)
      .set('ativo', String(f.ativo));
    if (f.q.trim()) params = params.set('q', f.q.trim());
    return this.http.get<Paginado<ProdutoDetalhe>>(this.base, { params });
  }

  buscar(id: string): Observable<ProdutoDetalhe> {
    return this.http.get<ProdutoDetalhe>(`${this.base}/${id}`);
  }

  criar(dados: ProdutoEntrada): Observable<ProdutoDetalhe> {
    return this.http.post<ProdutoDetalhe>(this.base, dados);
  }

  atualizar(id: string, dados: ProdutoEntrada): Observable<ProdutoDetalhe> {
    return this.http.patch<ProdutoDetalhe>(`${this.base}/${id}`, dados);
  }

  // Volta um cadastro desativado para a lista de ativos.
  reativar(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/${id}`, { ativo: true });
  }

  // Envia a nota fiscal (pdf ou imagem). Substitui a anterior.
  enviarNotaFiscal(id: string, arquivo: File): Observable<unknown> {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo, arquivo.name);
    return this.http.post(`${this.base}/${id}/nota-fiscal`, corpo);
  }

  removerNotaFiscal(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/nota-fiscal`);
  }

  desativar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
